import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { NotificationService } from '../notification/notification.service';
import { AuditService } from '../audit/audit.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuditAction, Role } from '@prisma/client';
import { v4 as uuid } from 'uuid';
import { customAlphabet } from 'nanoid';

const generateCode = customAlphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 8);

@Injectable()
export class UserService {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
    private notification: NotificationService,
    private audit: AuditService,
  ) {}

  async findAll(tenantId: string, filters: any) {
    const { role, isActive, search, page = 1, limit = 20 } = filters;
    const where: any = { tenantId, deletedAt: null };
    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (search) {
      where.OR = [
        { fullName: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: {
          id: true, fullName: true, email: true, phone: true, role: true,
          avatarUrl: true, isActive: true, isLocked: true, startDate: true,
          hourlyRate: true, baseSalary: true, createdAt: true, lastLoginAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: Number(limit),
      }),
    ]);
    return { total, page, limit, users };
  }

  async findOne(tenantId: string, id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: {
        id: true, fullName: true, email: true, phone: true, role: true,
        avatarUrl: true, isActive: true, isLocked: true, startDate: true,
        hourlyRate: true, baseSalary: true, createdAt: true, lastLoginAt: true,
        deviceSessions: { select: { id: true, deviceName: true, ip: true, lastSeenAt: true, status: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(tenantId: string, dto: CreateUserDto, createdBy: any) {
    // Check duplicate email/phone in tenant
    const existing = await this.prisma.user.findFirst({
      where: {
        tenantId,
        OR: [
          ...(dto.email ? [{ email: dto.email.toLowerCase() }] : []),
          ...(dto.phone ? [{ phone: dto.phone }] : []),
        ],
        deletedAt: null,
      },
    });
    if (existing) throw new ConflictException('Email or phone đã tồn tại trong hệ thống');

    // Role Hierarchy check
    const creatorRole = createdBy.role;
    const targetRole = dto.role;

    const canCreate = (creator: Role, target: Role) => {
      // SYSTEM_OWNER can create ADMIN (highest authority)
      if (creator === Role.SYSTEM_OWNER) return target === Role.ADMIN;
      
      // ADMIN can create MANAGER, KITCHEN, STAFF, OTHER
      if (creator === Role.ADMIN) return ([Role.MANAGER, Role.KITCHEN, Role.STAFF, Role.OTHER] as Role[]).includes(target);
      
      // MANAGER can create KITCHEN, STAFF, OTHER
      if (creator === Role.MANAGER) return ([Role.KITCHEN, Role.STAFF, Role.OTHER] as Role[]).includes(target);
      
      return false;
    };

    if (!canCreate(creatorRole, targetRole)) {
      throw new BadRequestException(`Bạn (${creatorRole}) không có quyền tạo tài khoản với vai trò ${targetRole}`);
    }

    const tempPassword = dto.tempPassword || this.generateTempPassword();
    const hash = await this.authService.hashPassword(tempPassword);

    const user = await this.prisma.user.create({
      data: {
        tenantId,
        email: dto.email?.toLowerCase() || null,
        phone: dto.phone || null,
        passwordHash: hash,
        fullName: dto.fullName,
        role: dto.role,
        avatarUrl: dto.avatarUrl,
        mustChangePass: true,
        isActive: true,
        startDate: dto.startDate ? new Date(dto.startDate) : new Date(),
        hourlyRate: dto.hourlyRate,
        baseSalary: dto.baseSalary,
      },
      select: {
        id: true, fullName: true, email: true, phone: true, role: true,
        isActive: true, mustChangePass: true, startDate: true,
      },
    });

    await this.audit.log({
      tenantId, userId: createdBy.id, userRole: createdBy.role,
      action: AuditAction.CREATE, entity: 'User', entityId: user.id,
      newData: { fullName: dto.fullName, role: dto.role },
    });

    return { ...user, tempPassword }; // return temp password to show to admin
  }

  async update(tenantId: string, id: string, dto: UpdateUserDto, updatedBy: any) {
    await this.findOne(tenantId, id);
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        fullName: dto.fullName,
        email: dto.email?.toLowerCase(),
        phone: dto.phone,
        role: dto.role,
        avatarUrl: dto.avatarUrl,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        hourlyRate: dto.hourlyRate,
        baseSalary: dto.baseSalary,
      },
      select: { id: true, fullName: true, email: true, phone: true, role: true },
    });
    await this.audit.log({ tenantId, userId: updatedBy.id, userRole: updatedBy.role, action: AuditAction.UPDATE, entity: 'User', entityId: id });
    return updated;
  }

  async resetPassword(tenantId: string, id: string, resetBy: any) {
    await this.findOne(tenantId, id);
    const tempPassword = this.generateTempPassword();
    const hash = await this.authService.hashPassword(tempPassword);
    await this.prisma.user.update({ where: { id }, data: { passwordHash: hash, mustChangePass: true } });
    await this.audit.log({ tenantId, userId: resetBy.id, userRole: resetBy.role, action: AuditAction.RESET_PASSWORD, entity: 'User', entityId: id });
    return { tempPassword };
  }

  async toggleLock(tenantId: string, id: string, lock: boolean, by: any) {
    await this.findOne(tenantId, id);
    const updated = await this.prisma.user.update({
      where: { id },
      data: { isLocked: lock, isActive: !lock },
    });
    if (lock) {
      // Revoke all refresh tokens
      await this.prisma.refreshToken.updateMany({ where: { userId: id }, data: { revokedAt: new Date() } });
    }
    await this.audit.log({ tenantId, userId: by.id, userRole: by.role, action: lock ? AuditAction.LOCK : AuditAction.UNLOCK, entity: 'User', entityId: id });
    return { isLocked: updated.isLocked, isActive: updated.isActive };
  }

  async softDelete(tenantId: string, id: string, deletedBy: any) {
    await this.findOne(tenantId, id);
    await this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, isLocked: true },
    });
    await this.prisma.refreshToken.updateMany({ where: { userId: id }, data: { revokedAt: new Date() } });
    await this.audit.log({ tenantId, userId: deletedBy.id, userRole: deletedBy.role, action: AuditAction.DELETE, entity: 'User', entityId: id });
    return { message: 'User account deactivated. History preserved.' };
  }

  // =================== OTP LOCAL ===================

  async generateOtp(tenantId: string, dto: { targetRole: Role; purpose: string; note?: string }, createdBy: any) {
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min

    const otp = await this.prisma.oneTimeCode.create({
      data: {
        tenantId,
        code,
        targetRole: dto.targetRole,
        purpose: dto.purpose || 'login',
        expiresAt,
        createdById: createdBy.id,
      },
    });
    return { code: otp.code, expiresAt: otp.expiresAt };
  }

  async getOtpList(tenantId: string) {
    const now = new Date();
    const otps = await this.prisma.oneTimeCode.findMany({
      where: { tenantId, isRevoked: false },
      include: { createdBy: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return otps.map(o => ({
      ...o,
      status: o.usedAt ? 'USED' : o.expiresAt < now ? 'EXPIRED' : 'VALID',
    }));
  }

  async revokeOtp(tenantId: string, id: string) {
    const otp = await this.prisma.oneTimeCode.findFirst({ where: { id, tenantId } });
    if (!otp) throw new NotFoundException('OTP not found');
    await this.prisma.oneTimeCode.update({ where: { id }, data: { isRevoked: true } });
    return { message: 'OTP revoked' };
  }

  // =================== DEVICES ===================

  async getDevices(tenantId: string, userId: string) {
    await this.findOne(tenantId, userId);
    return this.prisma.deviceSession.findMany({
      where: { userId },
      orderBy: { lastSeenAt: 'desc' },
    });
  }

  async revokeDevice(tenantId: string, userId: string, deviceId: string, by: any) {
    await this.prisma.deviceSession.update({
      where: { userId_deviceId: { userId, deviceId } },
      data: { status: 'REVOKED' },
    });
    await this.prisma.refreshToken.updateMany({
      where: { userId, deviceId },
      data: { revokedAt: new Date() },
    });
    await this.audit.log({ tenantId, userId: by.id, userRole: by.role, action: AuditAction.REVOKE_DEVICE, entity: 'User', entityId: userId });
    return { message: 'Device revoked' };
  }

  private generateTempPassword(): string {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  }
}
