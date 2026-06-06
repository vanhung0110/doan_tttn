import {
  Injectable, BadRequestException, ConflictException, Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { MailService } from './mail.service';
import { RegisterDto, VerifyOtpDto } from './dto/register.dto';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

const OTP_TTL_SECONDS = 300; // 5 minutes
const OTP_RESEND_COOLDOWN = 60; // 1 minute cooldown

@Injectable()
export class RegisterService {
  private readonly logger = new Logger(RegisterService.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private mail: MailService,
  ) {}

  private generateOtp(): string {
    return crypto.randomInt(100000, 999999).toString();
  }

  private getOtpRedisKey(email: string) {
    return `otp:register:${email.toLowerCase()}`;
  }

  private getCooldownRedisKey(email: string) {
    return `otp:cooldown:${email.toLowerCase()}`;
  }

  private getPendingRegisterKey(email: string) {
    return `register:pending:${email.toLowerCase()}`;
  }

  async sendOtp(dto: RegisterDto): Promise<{ message: string; expiresIn: number }> {
    const email = dto.email.toLowerCase();

    // Check if email already exists in DB
    const existing = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
    });
    if (existing) {
      throw new ConflictException('Email đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.');
    }

    // Check resend cooldown
    const cooldownExists = await this.redis.get(this.getCooldownRedisKey(email));
    if (cooldownExists) {
      throw new BadRequestException('Vui lòng chờ 60 giây trước khi gửi lại mã OTP.');
    }

    // Generate OTP
    const otp = this.generateOtp();
    this.logger.log(`Generated OTP for ${email}: ${otp}`);

    // Store OTP in Redis with TTL
    await this.redis.set(this.getOtpRedisKey(email), otp, OTP_TTL_SECONDS);

    // Store pending registration data
    await this.redis.set(
      this.getPendingRegisterKey(email),
      JSON.stringify({ fullName: dto.fullName, phone: dto.phone, email, password: dto.password }),
      OTP_TTL_SECONDS,
    );

    // Set resend cooldown (1 minute)
    await this.redis.set(this.getCooldownRedisKey(email), '1', OTP_RESEND_COOLDOWN);

    // Send OTP email (non-blocking — log error but don't fail)
    try {
      await this.mail.sendOtpEmail(email, dto.fullName, otp);
    } catch (err: any) {
      this.logger.error(`Email send failed for ${email}: ${err.message}`);
      this.logger.warn(`[OTP FALLBACK] Generated OTP for ${email}: ${otp} (Email send failed)`);
    }

    return {
      message: `Mã OTP đã được gửi đến ${email}. Vui lòng kiểm tra hộp thư (kể cả Spam).`,
      expiresIn: OTP_TTL_SECONDS,
    };
  }

  async resendOtp(email: string): Promise<{ message: string; expiresIn: number }> {
    email = email.toLowerCase();

    // Ensure there's a pending registration
    const pendingRaw = await this.redis.get(this.getPendingRegisterKey(email));
    if (!pendingRaw) {
      throw new BadRequestException('Phiên đăng ký đã hết hạn. Vui lòng điền lại thông tin.');
    }

    // Check cooldown
    const cooldownExists = await this.redis.get(this.getCooldownRedisKey(email));
    if (cooldownExists) {
      throw new BadRequestException('Vui lòng chờ 60 giây trước khi gửi lại mã OTP.');
    }

    const pending = JSON.parse(pendingRaw);

    // Generate new OTP
    const otp = this.generateOtp();
    this.logger.log(`Generated resend OTP for ${email}: ${otp}`);
    await this.redis.set(this.getOtpRedisKey(email), otp, OTP_TTL_SECONDS);
    await this.redis.set(this.getCooldownRedisKey(email), '1', OTP_RESEND_COOLDOWN);

    // Extend pending data TTL
    await this.redis.set(this.getPendingRegisterKey(email), pendingRaw, OTP_TTL_SECONDS);

    try {
      await this.mail.sendOtpEmail(email, pending.fullName, otp);
    } catch (err: any) {
      this.logger.error(`Resend email failed for ${email}: ${err.message}`);
      this.logger.warn(`[OTP FALLBACK] Resend OTP for ${email}: ${otp} (Email send failed)`);
    }

    return {
      message: `Mã OTP mới đã được gửi đến ${email}.`,
      expiresIn: OTP_TTL_SECONDS,
    };
  }

  async verifyOtpAndCreateAccount(dto: VerifyOtpDto): Promise<{ message: string; redirectTo: string }> {
    const email = dto.email.toLowerCase();

    // Get stored OTP
    const storedOtp = await this.redis.get(this.getOtpRedisKey(email));
    if (!storedOtp) {
      throw new BadRequestException('Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.');
    }

    if (storedOtp !== dto.otp) {
      throw new BadRequestException('Mã OTP không đúng. Vui lòng kiểm tra lại.');
    }

    // Get pending registration data
    const pendingRaw = await this.redis.get(this.getPendingRegisterKey(email));
    if (!pendingRaw) {
      throw new BadRequestException('Phiên đăng ký đã hết hạn. Vui lòng đăng ký lại.');
    }

    const pending = JSON.parse(pendingRaw);

    // Double-check email uniqueness (race condition protection)
    const existing = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
    });
    if (existing) {
      throw new ConflictException('Email đã tồn tại trong hệ thống.');
    }

    const passwordHash = await bcrypt.hash(pending.password, 12);
    const slug = pending.fullName.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + crypto.randomBytes(2).toString('hex');

    // Create a new Tenant with FREE plan and User as ADMIN
    const tenant = await this.prisma.tenant.create({
      data: {
        name: pending.fullName,
        slug,
        brandName: pending.fullName,
        status: 'ACTIVE',
        plan: 'FREE',
        serviceStartAt: new Date(),
        serviceEndAt: new Date(new Date().setFullYear(new Date().getFullYear() + 1)), // 1 year free access
        users: {
          create: {
            email,
            phone: pending.phone,
            fullName: pending.fullName,
            passwordHash,
            passwordText: null, // Custom password shouldn't be saved in plaintext
            role: 'ADMIN',
            isActive: true,
            mustChangePass: false,
          }
        }
      },
      include: { users: true }
    });

    const user = tenant.users[0];

    // Clean up Redis
    await Promise.all([
      this.redis.del(this.getOtpRedisKey(email)),
      this.redis.del(this.getPendingRegisterKey(email)),
      this.redis.del(this.getCooldownRedisKey(email)),
    ]);

    this.logger.log(`New user registered: ${email} (id: ${user.id})`);

    return {
      message: `Đăng ký thành công! Bạn có thể đăng nhập ngay bằng mật khẩu vừa tạo.`,
      redirectTo: '/login',
    };
  }
}
