import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditAction, Role } from '@prisma/client';

interface AuditLogParams {
  tenantId?: string | null;
  userId?: string | null;
  userRole?: Role | null;
  action: AuditAction;
  entity?: string;
  entityId?: string;
  oldData?: any;
  newData?: any;
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private prisma: PrismaService) {}

  async log(params: AuditLogParams): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          tenantId: params.tenantId || null,
          userId: params.userId || null,
          userRole: params.userRole || null,
          action: params.action,
          entity: params.entity || null,
          entityId: params.entityId || null,
          oldData: params.oldData || null,
          newData: params.newData || null,
          ip: params.ip || null,
          userAgent: params.userAgent || null,
        },
      });
    } catch (err) {
      this.logger.error('Failed to write audit log', err);
    }
  }

  async getLogs(tenantId: string | null, filters: any) {
    const { page = 1, limit = 50, action, userId, startDate, endDate } = filters;
    const where: any = {};
    if (tenantId !== null) where.tenantId = tenantId;
    if (action) where.action = action;
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [total, logs] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        include: { user: { select: { fullName: true, role: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: Number(limit),
      }),
    ]);

    return { total, page, limit, logs };
  }
}
