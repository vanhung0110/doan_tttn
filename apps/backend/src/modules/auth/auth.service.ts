import {
  Injectable, UnauthorizedException, ForbiddenException,
  BadRequestException, ConflictException, Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { AuditService } from '../audit/audit.service';
import { NotificationService } from '../notification/notification.service';
import * as bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { Role, AuditAction } from '@prisma/client';
import { Request } from 'express';
import { MailService } from './mail.service';
import * as crypto from 'crypto';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;
const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
    private redis: RedisService,
    private audit: AuditService,
    private notification: NotificationService,
    private mail: MailService,
  ) {}

  async login(dto: LoginDto, req: Request) {
    const { identifier, password, deviceId, deviceName, userAgent } = dto;
    const ip = this.getClientIp(req);

    // Find user by email or phone
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier.toLowerCase() },
          { phone: identifier },
        ],
        deletedAt: null,
      },
      include: { tenant: true },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if account is locked
    if (user.isLocked) {
      if (user.lockedUntil && user.lockedUntil > new Date()) {
        const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
        throw new ForbiddenException(`Account locked. Try again in ${minutesLeft} minutes`);
      }
      // Auto-unlock if lock expired
      await this.prisma.user.update({
        where: { id: user.id },
        data: { isLocked: false, lockedUntil: null, loginAttempts: 0 },
      });
    }

    // Check rate limit from Redis (Optional in case Redis is down)
    let attempts = 0;
    try {
      const rateLimitKey = `login_attempts:${user.id}`;
      attempts = await this.redis.incr(rateLimitKey);
      if (attempts === 1) {
        await this.redis.expire(rateLimitKey, 900); // 15 min
      }
      if (attempts > MAX_LOGIN_ATTEMPTS) {
        await this.lockAccount(user.id);
        throw new ForbiddenException('Too many failed attempts. Account locked for 15 minutes');
      }
    } catch (redisError) {
      this.logger.error('Redis error during login rate limiting', redisError);
      // Continue login if Redis is down
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { loginAttempts: { increment: 1 } },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check tenant status
    if (user.tenantId && user.tenant) {
      if (user.tenant.status === 'SUSPENDED') {
        throw new ForbiddenException('Tenant account is suspended');
      }
      if (user.tenant.status === 'EXPIRED') {
        if (user.role !== Role.ADMIN) {
          throw new ForbiddenException('Service has expired. Please contact your administrator');
        }
      }
    }

    // Check user active status
    if (!user.isActive) {
      throw new ForbiddenException('Account is inactive');
    }

    // Reset login attempts on success
    try {
      const rateLimitKey = `login_attempts:${user.id}`;
      await this.redis.del(rateLimitKey);
    } catch (e) {}
    await this.prisma.user.update({
      where: { id: user.id },
      data: { loginAttempts: 0, lastLoginAt: new Date(), lastLoginIp: ip },
    });

    // Device verification
    const isNewDevice = await this.checkDevice(user.id, deviceId, ip, userAgent, deviceName);

    // If new device, notify admin
    if (isNewDevice && user.role !== Role.SYSTEM_OWNER) {
      this.notification.notifyAdminNewDevice(user, ip, deviceId).catch(this.logger.error);
    }

    // Generate tokens
    const tokens = await this.generateTokens(user, deviceId);

    // Audit log
    await this.audit.log({
      tenantId: user.tenantId,
      userId: user.id,
      userRole: user.role,
      action: AuditAction.LOGIN,
      ip,
      userAgent: userAgent || req.headers['user-agent'],
    });

    return {
      user: this.sanitizeUser(user),
      ...tokens,
      mustChangePass: user.mustChangePass,
      isNewDevice,
    };
  }

  async refreshToken(dto: RefreshTokenDto, req: Request) {
    const { refreshToken } = dto;
    const ip = this.getClientIp(req);

    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: { include: { tenant: true } } },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const { user } = stored;

    if (!user.isActive || user.isLocked) {
      throw new ForbiddenException('Account is inactive or locked');
    }

    // Rotate refresh token (revoke old, issue new)
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.generateTokens(user, stored.deviceId);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: { userId, token: refreshToken },
        data: { revokedAt: new Date() },
      });
    }
    await this.audit.log({
      userId,
      action: AuditAction.LOGOUT,
    });
    return { message: 'Logged out successfully' };
  }

  async logoutAll(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { message: 'All sessions terminated' };
  }

  async validateUser(identifier: string, password: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: identifier.toLowerCase() }, { phone: identifier }],
        deletedAt: null,
      },
    });
    if (!user) return null;
    const isValid = await bcrypt.compare(password, user.passwordHash);
    return isValid ? user : null;
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_ROUNDS);
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const isValid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isValid) throw new BadRequestException('Current password is incorrect');

    const hash = await this.hashPassword(newPassword);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hash, mustChangePass: false },
    });
    return { message: 'Password changed successfully' };
  }

  async loginWithOtp(code: string, deviceId: string, req: Request) {
    const ip = this.getClientIp(req);
    const otpRecord = await this.prisma.oneTimeCode.findFirst({
      where: { code, isRevoked: false, usedAt: null },
    });

    if (!otpRecord) throw new BadRequestException('Invalid OTP code');
    if (otpRecord.expiresAt < new Date()) {
      throw new BadRequestException('OTP code has expired');
    }

    // Mark OTP as used
    await this.prisma.oneTimeCode.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    });

    return { tenantId: otpRecord.tenantId, role: otpRecord.targetRole, purpose: otpRecord.purpose };
  }

  private async generateTokens(user: any, deviceId?: string) {
    const payload = {
      sub: user.id,
      tenantId: user.tenantId,
      role: user.role,
      email: user.email,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get('jwt.secret'),
      expiresIn: this.config.get('jwt.accessExpires', '24h'),
    });

    const refreshTokenValue = uuid();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshTokenValue,
        deviceId: deviceId || null,
        expiresAt,
      },
    });

    return { accessToken, refreshToken: refreshTokenValue };
  }

  private async lockAccount(userId: string) {
    const lockedUntil = new Date();
    lockedUntil.setMinutes(lockedUntil.getMinutes() + LOCK_DURATION_MINUTES);
    await this.prisma.user.update({
      where: { id: userId },
      data: { isLocked: true, lockedUntil, loginAttempts: MAX_LOGIN_ATTEMPTS },
    });
  }

  private async checkDevice(
    userId: string, deviceId: string, ip: string, userAgent: string, deviceName: string,
  ): Promise<boolean> {
    if (!deviceId) return false;
    const existing = await this.prisma.deviceSession.findUnique({
      where: { userId_deviceId: { userId, deviceId } },
    });
    if (existing && existing.status === 'TRUSTED') {
      await this.prisma.deviceSession.update({
        where: { id: existing.id },
        data: { lastSeenAt: new Date(), ip },
      });
      return false;
    }
    await this.prisma.deviceSession.upsert({
      where: { userId_deviceId: { userId, deviceId } },
      create: { userId, deviceId, deviceName, userAgent, ip, status: 'TRUSTED' },
      update: { lastSeenAt: new Date(), ip, status: 'TRUSTED' },
    });
    return true; // new device
  }

  async sendForgotPasswordOtp(email: string): Promise<{ message: string; expiresIn: number }> {
    const user = await this.prisma.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
    if (!user) {
      throw new BadRequestException('Email không tồn tại trong hệ thống.');
    }

    const otpKey = `otp:forgot-password:${email.toLowerCase()}`;
    const cooldownKey = `otp:forgot-password:cooldown:${email.toLowerCase()}`;

    // Check cooldown
    const cooldownExists = await this.redis.get(cooldownKey);
    if (cooldownExists) {
      throw new BadRequestException('Vui lòng chờ 60 giây trước khi gửi lại mã OTP.');
    }

    // Generate 6-digit OTP
    const otp = crypto.randomInt(100000, 999999).toString();

    // Store in Redis (valid for 5 minutes)
    await this.redis.set(otpKey, otp, 300);

    // Set cooldown (1 minute)
    await this.redis.set(cooldownKey, '1', 60);

    // Send email
    try {
      await this.mail.sendResetPasswordOtpEmail(email.toLowerCase(), user.fullName, otp);
    } catch (err) {
      this.logger.error(`Failed to send forgot password OTP email to ${email}:`, err.message);
      if (process.env.NODE_ENV === 'development') {
        this.logger.warn(`[DEV MODE] Forgot Password OTP for ${email}: ${otp}`);
      }
    }

    return {
      message: `Mã OTP khôi phục mật khẩu đã được gửi đến email ${email}.`,
      expiresIn: 300,
    };
  }

  async resetPasswordWithOtp(dto: { email: string; otp: string; newPasswordHash: string }): Promise<{ message: string }> {
    const email = dto.email.toLowerCase();
    const otpKey = `otp:forgot-password:${email}`;

    // Get stored OTP
    const storedOtp = await this.redis.get(otpKey);
    if (!storedOtp) {
      throw new BadRequestException('Mã OTP đã hết hạn hoặc không tồn tại. Vui lòng yêu cầu mã mới.');
    }

    if (storedOtp !== dto.otp) {
      throw new BadRequestException('Mã OTP không đúng. Vui lòng kiểm tra lại.');
    }

    // Find user
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
    });
    if (!user) {
      throw new BadRequestException('Email không tồn tại trong hệ thống.');
    }

    // Update password
    const passwordHash = await bcrypt.hash(dto.newPasswordHash, BCRYPT_ROUNDS);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, isLocked: false, lockedUntil: null, loginAttempts: 0 },
    });

    // Delete OTP
    await this.redis.del(otpKey);

    // Audit log
    await this.audit.log({
      tenantId: user.tenantId,
      userId: user.id,
      userRole: user.role,
      action: AuditAction.RESET_PASSWORD,
      entity: 'User',
      entityId: user.id,
    });

    return { message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại với mật khẩu mới.' };
  }

  private sanitizeUser(user: any) {
    const { passwordHash, ...rest } = user;
    return rest;
  }

  private getClientIp(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'] as string;
    return forwarded?.split(',')[0]?.trim() || req.socket?.remoteAddress || '0.0.0.0';
  }
}
