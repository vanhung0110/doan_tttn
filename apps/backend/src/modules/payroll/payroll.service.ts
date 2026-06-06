import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PayrollStatus, PayrollMethod } from '@prisma/client';
import * as dayjs from 'dayjs';

@Injectable()
export class PayrollService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  /**
   * Calculate & upsert draft payroll records for all staff in a given month/year.
   * Schema Payroll fields: period(string "2024-01"), method, totalHours, totalShifts,
   * baseSalary, overtimePay, weekendPay, holidayPay, allowances, deductions, violations,
   * manualAdj, manualNote, netSalary, status
   */
  async calculatePayroll(tenantId: string, month: number, year: number, userId?: string) {
    const period = `${year}-${String(month).padStart(2, '0')}`;
    const startDate = dayjs(`${period}-01`).startOf('month').toDate();
    const endDate = dayjs(`${period}-01`).endOf('month').toDate();

    const userWhere: any = { tenantId, deletedAt: null, isActive: true, role: { not: 'ADMIN' } };
    if (userId) userWhere.id = userId;

    const users = await this.prisma.user.findMany({
      where: userWhere,
      select: { id: true, fullName: true, hourlyRate: true, baseSalary: true, payrollMethod: true, role: true },
    });

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { attendanceExemptRoles: true, attendanceExemptUserIds: true },
    });

    const exemptRoles = (tenant?.attendanceExemptRoles as string[]) || [];
    const exemptUserIds = (tenant?.attendanceExemptUserIds as string[]) || [];

    const results = [];

    for (const user of users) {
      const isExempt = exemptRoles.includes(user.role) || exemptUserIds.includes(user.id);

      let totalHours = 0;
      let totalShifts = 0;
      let lateMinutesTotal = 0;

      if (isExempt) {
        // Assume full work: 26 shifts, 8 hours each
        totalShifts = 26;
        totalHours = 26 * 8;
        lateMinutesTotal = 0;
      } else {
        // Attendance for the period
        const attendances = await this.prisma.attendance.findMany({
          where: {
            userId: user.id, tenantId,
            date: { gte: startDate, lte: endDate }, // Use date instead of checkInAt for reliability
            checkOutAt: { not: null },
          },
        });

        for (const att of attendances) {
          totalHours += (att.totalMinutes || 0) / 60;
          totalShifts++;
          lateMinutesTotal += att.lateMinutes || 0;
        }
      }

      const method = user.payrollMethod || (user.hourlyRate > 0 ? PayrollMethod.HOURLY : PayrollMethod.SHIFT);

      // Base salary calculation
      let baseSalary = 0;
      if (method === PayrollMethod.HOURLY) {
        baseSalary = totalHours * (user.hourlyRate || 0);
      } else {
        baseSalary = totalShifts * ((user.baseSalary || 0) / 26);
      }

      // Allowances from policies
      const allowancePolicies = await this.prisma.allowancePolicy.findMany({ where: { tenantId, isActive: true } });
      let allowances = 0;
      for (const p of allowancePolicies) {
        const condition = p.condition as any;
        if (p.type === 'DILIGENCE' && totalShifts >= (condition?.requiredDays || 26)) {
          allowances += p.amount;
        } else if (['ATTENDANCE', 'MEAL', 'PHONE', 'TRANSPORT'].includes(p.type)) {
          allowances += p.amount;
        }
      }

      // Deductions
      const deductionPolicies = await this.prisma.deductionPolicy.findMany({ where: { tenantId, isActive: true } });
      let deductions = 0;
      
      // For exempt users, we assume 0 late occurrences. For others, we check the list.
      const lateAtts = isExempt ? [] : await this.prisma.attendance.findMany({
        where: {
          userId: user.id, tenantId,
          date: { gte: startDate, lte: endDate },
          lateMinutes: { gt: 0 }
        }
      });

      for (const p of deductionPolicies) {
        if (p.type === 'LATE') {
          // Deduct per occurrence exceeding threshold
          const lateOccurrences = lateAtts.filter(a => a.lateMinutes > p.thresholdMinutes).length;
          deductions += lateOccurrences * p.amount;
        }
      }

      const netSalary = Math.round(baseSalary + allowances - deductions);

      // Upsert draft payroll
      const payroll = await this.prisma.payroll.upsert({
        where: { userId_period: { userId: user.id, period } },
        create: {
          tenantId, userId: user.id, period, method,
          totalHours: Math.round(totalHours * 100) / 100,
          totalShifts,
          baseSalary: Math.round(baseSalary),
          allowances: Math.round(allowances),
          deductions: Math.round(deductions),
          netSalary,
          status: PayrollStatus.DRAFT,
        },
        update: {
          method,
          totalHours: Math.round(totalHours * 100) / 100,
          totalShifts,
          baseSalary: Math.round(baseSalary),
          allowances: Math.round(allowances),
          deductions: Math.round(deductions),
          netSalary,
          status: PayrollStatus.DRAFT,
        },
      });

      results.push({ ...payroll, user: { fullName: user.fullName, role: user.role } });
    }

    return { period, month, year, payrolls: results };
  }

  async getPayrollList(tenantId: string, month: number, year: number) {
    const period = `${year}-${String(month).padStart(2, '0')}`;
    return this.prisma.payroll.findMany({
      where: { tenantId, period },
      include: {
        user: { select: { fullName: true, role: true, avatarUrl: true, baseSalary: true, hourlyRate: true, payrollMethod: true } },
        confirmedBy: { select: { fullName: true } },
      },
      orderBy: { user: { fullName: 'asc' } },
    });
  }

  async adjustPayroll(tenantId: string, payrollId: string, data: { manualAdj?: number; manualNote?: string }) {
    const payroll = await this.prisma.payroll.findFirst({ where: { id: payrollId, tenantId } });
    if (!payroll) throw new NotFoundException('Payroll not found');
    if (payroll.status === PayrollStatus.CONFIRMED) throw new BadRequestException('Cannot modify confirmed payroll');

    return this.prisma.payroll.update({
      where: { id: payrollId },
      data: {
        manualAdj: data.manualAdj,
        manualNote: data.manualNote,
        netSalary: Math.round(payroll.netSalary + (data.manualAdj || 0) - (payroll.manualAdj || 0)),
      },
    });
  }

  async confirmPayroll(tenantId: string, month: number, year: number, byUserId: string) {
    const period = `${year}-${String(month).padStart(2, '0')}`;
    const payrolls = await this.prisma.payroll.findMany({
      where: { tenantId, period, status: PayrollStatus.DRAFT },
    });

    if (payrolls.length === 0) throw new BadRequestException('No draft payrolls to confirm. Run calculate first.');

    await this.prisma.payroll.updateMany({
      where: { tenantId, period, status: PayrollStatus.DRAFT },
      data: { status: PayrollStatus.CONFIRMED, confirmedById: byUserId, confirmedAt: new Date() },
    });

    await this.audit.log({
      tenantId, userId: byUserId,
      action: 'PAYROLL_CONFIRM', entity: 'Payroll',
      newData: { period, count: payrolls.length } as any,
    });

    return { message: `Confirmed ${payrolls.length} payroll records for ${month}/${year}` };
  }

  async getPayrollHistory(tenantId: string, userId: string) {
    return this.prisma.payroll.findMany({
      where: { tenantId, userId, status: PayrollStatus.CONFIRMED },
      orderBy: { period: 'desc' },
    });
  }
}
