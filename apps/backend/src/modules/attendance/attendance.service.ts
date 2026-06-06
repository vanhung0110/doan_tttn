import { Injectable, BadRequestException, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AuditService } from '../audit/audit.service';
import { NotificationService } from '../notification/notification.service';
import { Prisma } from '@prisma/client';
import * as dayjs from 'dayjs';

@Injectable()
export class AttendanceService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private notification: NotificationService,
  ) {}

  async checkIn(tenantId: string, userId: string, clientIp: string, deviceInfo?: string) {
    const today = dayjs().startOf('day').toDate();

    // Check already checked in today
    const existing = await this.prisma.attendance.findUnique({
      where: { userId_date: { userId, date: today } },
    });
    if (existing) {
      if (existing.checkInAt) throw new BadRequestException('Bạn đã chấm công vào ca hôm nay rồi');
      return existing;
    }

    // Determine shift and late status
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { defaultShift: true },
    });

    const shift = user?.defaultShift;
    let lateMinutes = 0;
    let status: any = 'ON_TIME';

    if (shift) {
      const now = dayjs();
      const shiftStart = dayjs(`${now.format('YYYY-MM-DD')} ${shift.startTime}`);
      if (now.isAfter(shiftStart)) {
        lateMinutes = now.diff(shiftStart, 'minute');
        status = lateMinutes > 5 ? 'LATE' : 'ON_TIME';
      }
    }

    try {
      const attendance = await this.prisma.attendance.create({
        data: {
          tenantId,
          userId,
          shiftId: shift?.id,
          date: today,
          checkInAt: new Date(),
          checkInIp: clientIp,
          checkInDevice: deviceInfo,
          status,
        },
      });

      await this.audit.log({
        tenantId, userId, action: 'CREATE', entity: 'Attendance', entityId: attendance.id,
      });

      return attendance;
    } catch (error) {
      // Handle race condition / double-click
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new BadRequestException('Bạn đã chấm công vào ca hôm nay rồi');
      }
      throw error;
    }
  }

  async checkOut(tenantId: string, userId: string) {
    const today = dayjs().startOf('day').toDate();

    const attendance = await this.prisma.attendance.findUnique({
      where: { userId_date: { userId, date: today } },
    });

    if (!attendance) throw new NotFoundException('Chưa chấm công vào hôm nay');
    if (attendance.checkOutAt) throw new BadRequestException('Đã chấm công ra rồi');

    const now = new Date();
    const totalMinutes = dayjs(now).diff(dayjs(attendance.checkInAt), 'minute');

    // Early checkout calculation
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { defaultShift: true } });
    const shift = user?.defaultShift;
    let earlyMinutes = 0;
    if (shift) {
      const shiftEnd = dayjs(`${dayjs().format('YYYY-MM-DD')} ${shift.endTime}`);
      if (dayjs(now).isBefore(shiftEnd)) {
        earlyMinutes = shiftEnd.diff(dayjs(now), 'minute');
      }
    }

    return this.prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        checkOutAt: now,
        totalMinutes,
        status: (attendance.status === 'LATE' || earlyMinutes > 0) ? 'LATE' : 'ON_TIME',
      },
    });
  }

  async getTodayAttendance(tenantId: string) {
    const today = dayjs().startOf('day').toDate();
    const [attendances, users, tenant] = await Promise.all([
      this.prisma.attendance.findMany({
        where: { tenantId, date: today },
        include: {
          user: { select: { fullName: true, role: true, avatarUrl: true } },
          shift: { select: { name: true, startTime: true, endTime: true } },
        },
      }),
      this.prisma.user.findMany({
        where: { tenantId, deletedAt: null, isActive: true },
        select: { id: true, fullName: true, role: true, avatarUrl: true },
      }),
      this.prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { attendanceExemptRoles: true, attendanceExemptUserIds: true },
      }),
    ]);

    const exemptRoles = (tenant?.attendanceExemptRoles as string[]) || [];
    const exemptUserIds = (tenant?.attendanceExemptUserIds as string[]) || [];

    // Map attendances by userId
    const attMap = new Map(attendances.map(a => [a.userId, a]));

    return users.map(u => {
      const att = attMap.get(u.id);
      const isExempt = exemptRoles.includes(u.role) || exemptUserIds.includes(u.id);

      if (att) return { ...att, isExempt };

      return {
        id: `virtual-${u.id}`,
        userId: u.id,
        user: u,
        date: today,
        status: isExempt ? 'EXEMPT' : 'ABSENT',
        isExempt,
      };
    });
  }

  async getAttendanceHistory(tenantId: string, month: number, year: number, userId?: string) {
    const start = dayjs(`${year}-${month}-01`).startOf('month').toDate();
    const end = dayjs(`${year}-${month}-01`).endOf('month').toDate();

    return this.prisma.attendance.findMany({
      where: { tenantId, date: { gte: start, lte: end }, ...(userId && { userId }) },
      include: {
        user: { select: { fullName: true, role: true } },
        shift: { select: { name: true } },
      },
      orderBy: [{ date: 'desc' }, { checkInAt: 'desc' }],
    });
  }

  async requestLeave(tenantId: string, userId: string, dto: { date: string; session: string; reason: string }) {
    // Prevent duplicate leave request for same date+session
    const existing = await this.prisma.leaveRequest.findFirst({
      where: { tenantId, userId, date: new Date(dto.date), session: dto.session, status: 'PENDING' },
    });
    if (existing) throw new BadRequestException('Bạn đã có đơn xin nghỉ đang chờ duyệt cho ngày và buổi này');

    return this.prisma.leaveRequest.create({
      data: {
        tenantId,
        userId,
        date: new Date(dto.date),
        session: dto.session,
        reason: dto.reason,
      },
    });
  }

  async getPendingLeaves(tenantId: string) {
    return this.prisma.leaveRequest.findMany({
      where: { tenantId, status: 'PENDING' },
      include: { user: { select: { fullName: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approveLeave(tenantId: string, managerId: string, leaveId: string, approved: boolean, note?: string) {
    const leave = await this.prisma.leaveRequest.findFirst({ where: { id: leaveId, tenantId } });
    if (!leave) throw new NotFoundException('Không tìm thấy đơn xin nghỉ');
    if (leave.status !== 'PENDING') throw new BadRequestException('Đơn đã được xử lý');

    return this.prisma.leaveRequest.update({
      where: { id: leaveId },
      data: {
        status: approved ? 'APPROVED' : 'REJECTED',
        approvedById: managerId,
        approvedNote: note,
        approvedAt: new Date(),
      },
    });
  }

  async getShifts(tenantId: string) {
    return this.prisma.shift.findMany({
      where: { tenantId, isActive: true },
      orderBy: { startTime: 'asc' },
    });
  }

  async createShift(tenantId: string, dto: any) {
    return this.prisma.shift.create({ data: { tenantId, ...dto } });
  }

  async updateShift(tenantId: string, id: string, dto: any) {
    return this.prisma.shift.update({
      where: { id, tenantId },
      data: dto,
    });
  }

  async deleteShift(tenantId: string, id: string) {
    return this.prisma.shift.update({
      where: { id, tenantId },
      data: { isActive: false },
    });
  }

  // Cron: Auto checkout all staff who forgot to check out at shift end + 30 min
  @Cron(CronExpression.EVERY_HOUR)
  async autoCheckoutOverdue() {
    const now = dayjs();
    const today = now.startOf('day').toDate();

    const open = await this.prisma.attendance.findMany({
      where: { date: today, checkOutAt: null },
      include: { shift: true },
    });

    for (const att of open) {
      if (!att.shift) continue;
      const shiftEnd = dayjs(`${now.format('YYYY-MM-DD')} ${att.shift.endTime}`);
      if (now.isAfter(shiftEnd.add(30, 'minute'))) {
        const totalMinutes = shiftEnd.diff(dayjs(att.checkInAt), 'minute');
        await this.prisma.attendance.update({
          where: { id: att.id },
          data: { checkOutAt: shiftEnd.toDate(), totalMinutes, isAutoCheckout: true },
        });
      }
    }
  }

  // Attendance Correction Proposals
  async createCorrectionProposal(dto: { attendanceId?: string; userId: string; date: string; checkInAt: string; checkOutAt: string; reason: string }, requestedBy: any) {
    const proposal = await this.prisma.inventoryProposal.create({
      data: {
        tenantId: requestedBy.tenantId,
        type: 'ATTENDANCE_CORRECTION',
        data: dto as any,
        reason: dto.reason,
        status: 'PENDING',
        createdById: requestedBy.id,
      },
    });
    return proposal;
  }

  async getCorrectionProposals(tenantId: string, status?: string) {
    return this.prisma.inventoryProposal.findMany({
      where: { tenantId, type: 'ATTENDANCE_CORRECTION', ...(status ? { status: status as any } : {}) },
      include: { createdBy: { select: { fullName: true, role: true } }, approvedBy: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approveCorrectionProposal(id: string, approved: boolean, note: string, approvedBy: any) {
    const proposal = await this.prisma.inventoryProposal.findFirst({ where: { id, tenantId: approvedBy.tenantId } });
    if (!proposal) throw new Error('Proposal not found');
    const data = proposal.data as any;

    if (approved && data.attendanceId) {
      await this.prisma.attendance.update({
        where: { id: data.attendanceId },
        data: {
          checkInAt: data.checkInAt ? new Date(data.checkInAt) : undefined,
          checkOutAt: data.checkOutAt ? new Date(data.checkOutAt) : undefined,
          editedAt: new Date(),
          editedById: approvedBy.id,
          editReason: note || data.reason,
        },
      });
    }

    return this.prisma.inventoryProposal.update({
      where: { id },
      data: { status: approved ? 'APPROVED' : 'REJECTED', approvedById: approvedBy.id, approvedAt: new Date(), approvedNote: note },
    });
  }

  async checkInWithGps(tenantId: string, userId: string, clientIp: string, deviceInfo?: string, gps?: string) {
    const attendance = await this.checkIn(tenantId, userId, clientIp, deviceInfo);
    if (gps && attendance) {
      return this.prisma.attendance.update({
        where: { id: attendance.id },
        data: { checkInGps: gps },
      });
    }
    return attendance;
  }

  async getMyLeaves(tenantId: string, userId: string) {
    return this.prisma.leaveRequest.findMany({
      where: { tenantId, userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
