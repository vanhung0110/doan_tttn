import { Controller, Get, Post, Put, Delete, Patch, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { IpWhitelistGuard } from '../../common/guards/ip-whitelist.guard';

@ApiTags('attendance')
@ApiBearerAuth()
@Controller('attendance')
export class AttendanceController {
  constructor(private attendanceService: AttendanceService) {}

  @Roles(Role.MANAGER, Role.STAFF, Role.KITCHEN, Role.OTHER)
  @UseGuards(IpWhitelistGuard)
  @Post('check-in')
  @ApiOperation({ summary: 'Check-in at start of shift' })
  checkIn(@CurrentUser() user: any, @TenantId() tenantId: string, @Req() req: Request, @Body() body: { deviceInfo?: string }) {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.socket.remoteAddress || '0.0.0.0';
    return this.attendanceService.checkIn(tenantId, user.id, ip, body.deviceInfo);
  }

  @Roles(Role.MANAGER, Role.STAFF, Role.KITCHEN, Role.OTHER)
  @UseGuards(IpWhitelistGuard)
  @Post('check-out')
  @ApiOperation({ summary: 'Check-out at end of shift' })
  checkOut(@CurrentUser() user: any, @TenantId() tenantId: string) {
    return this.attendanceService.checkOut(tenantId, user.id);
  }

  @Roles(Role.MANAGER, Role.STAFF, Role.KITCHEN, Role.OTHER)
  @Get('today')
  @ApiOperation({ summary: 'Get all attendance records today' })
  getToday(@TenantId() tenantId: string) {
    return this.attendanceService.getTodayAttendance(tenantId);
  }

  @Roles(Role.MANAGER)
  @Get('history')
  @ApiOperation({ summary: 'Get attendance history by month/year' })
  getHistory(
    @TenantId() tenantId: string,
    @Query('month') month: string,
    @Query('year') year: string,
    @Query('userId') userId?: string,
  ) {
    return this.attendanceService.getAttendanceHistory(tenantId, parseInt(month) || new Date().getMonth() + 1, parseInt(year) || new Date().getFullYear(), userId);
  }

  @Roles(Role.MANAGER, Role.STAFF, Role.KITCHEN, Role.OTHER)
  @Get('my-history')
  @ApiOperation({ summary: 'Get current user attendance history' })
  getMyHistory(
    @TenantId() tenantId: string,
    @CurrentUser('id') userId: string,
    @Query('month') month: string,
    @Query('year') year: string,
  ) {
    return this.attendanceService.getAttendanceHistory(tenantId, parseInt(month) || new Date().getMonth() + 1, parseInt(year) || new Date().getFullYear(), userId);
  }

  // Leave Requests
  @Roles(Role.MANAGER, Role.STAFF, Role.KITCHEN, Role.OTHER)
  @Post('leave')
  @ApiOperation({ summary: 'Staff/Manager submits leave request' })
  createLeave(
    @CurrentUser() user: any,
    @TenantId() tenantId: string,
    @Body() dto: { date: string; session: string; reason: string },
  ) {
    return this.attendanceService.requestLeave(tenantId, user.id, dto);
  }

  @Roles(Role.MANAGER)
  @Get('leave/pending')
  @ApiOperation({ summary: 'Get pending leave requests' })
  getPendingLeaves(@TenantId() tenantId: string) {
    return this.attendanceService.getPendingLeaves(tenantId);
  }

  @Roles(Role.MANAGER)
  @Patch('leave/:id/approve')
  @ApiOperation({ summary: 'Approve or reject leave request' })
  approveLeave(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') managerId: string,
    @Body() body: { approved: boolean; note?: string },
  ) {
    return this.attendanceService.approveLeave(tenantId, managerId, id, body.approved, body.note);
  }

  @Roles(Role.MANAGER)
  @Get('shifts')
  @ApiOperation({ summary: 'Get all shifts' })
  getShifts(@TenantId() tenantId: string) {
    return this.attendanceService.getShifts(tenantId);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Post('shifts')
  @ApiOperation({ summary: 'Create shift' })
  createShift(@TenantId() tenantId: string, @Body() dto: any) {
    return this.attendanceService.createShift(tenantId, dto);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Put('shifts/:id')
  @ApiOperation({ summary: 'Update shift' })
  updateShift(@TenantId() tenantId: string, @Param('id') id: string, @Body() dto: any) {
    return this.attendanceService.updateShift(tenantId, id, dto);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Delete('shifts/:id')
  @ApiOperation({ summary: 'Delete shift' })
  deleteShift(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.attendanceService.deleteShift(tenantId, id);
  }

  // Attendance Correction Proposals
  @ApiBearerAuth()
  @Roles(Role.MANAGER, Role.STAFF, Role.KITCHEN)
  @Post('correction-proposal')
  @ApiOperation({ summary: 'Submit an attendance correction proposal' })
  createCorrection(@Body() dto: any, @CurrentUser() user: any) {
    return this.attendanceService.createCorrectionProposal(dto, user);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN)
  @Get('correction-proposals')
  @ApiOperation({ summary: 'Get all attendance correction proposals' })
  getCorrections(@TenantId() tenantId: string, @Query('status') status: string) {
    return this.attendanceService.getCorrectionProposals(tenantId, status);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN)
  @Patch('correction-proposals/:id/approve')
  @ApiOperation({ summary: 'Approve or reject an attendance correction proposal' })
  approveCorrection(@Param('id') id: string, @Body() body: { approved: boolean; note?: string }, @CurrentUser() user: any) {
    return this.attendanceService.approveCorrectionProposal(id, body.approved, body.note || '', user);
  }

  @Roles(Role.MANAGER, Role.STAFF, Role.KITCHEN, Role.OTHER)
  @UseGuards(IpWhitelistGuard)
  @Post('check-in-gps')
  @ApiOperation({ summary: 'Check-in with GPS' })
  checkInGps(
    @CurrentUser() user: any,
    @TenantId() tenantId: string,
    @Req() req: Request,
    @Body() body: { deviceInfo?: string; gps?: string },
  ) {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.socket.remoteAddress || '0.0.0.0';
    return this.attendanceService.checkInWithGps(tenantId, user.id, ip, body.deviceInfo, body.gps);
  }

  @Roles(Role.MANAGER, Role.STAFF, Role.KITCHEN, Role.OTHER)
  @Get('my-leaves')
  @ApiOperation({ summary: 'Get current user leave requests' })
  getMyLeaves(@TenantId() tenantId: string, @CurrentUser('id') userId: string) {
    return this.attendanceService.getMyLeaves(tenantId, userId);
  }
}
