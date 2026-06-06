import { Controller, Get, Post, Put, Delete, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UserController {
  constructor(private userService: UserService) {}

  @Roles(Role.MANAGER)
  @Get()
  findAll(@TenantId() tenantId: string, @Query() filters: any) {
    return this.userService.findAll(tenantId, filters);
  }

  @Roles(Role.MANAGER)
  @Get(':id')
  findOne(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.userService.findOne(tenantId, id);
  }

  @Roles(Role.ADMIN)
  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreateUserDto, @CurrentUser() user: any) {
    return this.userService.create(tenantId, dto, user);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Put(':id')
  update(@TenantId() tenantId: string, @Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() user: any) {
    return this.userService.update(tenantId, id, dto, user);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Post(':id/reset-password')
  resetPassword(@TenantId() tenantId: string, @Param('id') id: string, @CurrentUser() user: any) {
    return this.userService.resetPassword(tenantId, id, user);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/lock')
  lock(@TenantId() tenantId: string, @Param('id') id: string, @CurrentUser() user: any) {
    return this.userService.toggleLock(tenantId, id, true, user);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/unlock')
  unlock(@TenantId() tenantId: string, @Param('id') id: string, @CurrentUser() user: any) {
    return this.userService.toggleLock(tenantId, id, false, user);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  softDelete(@TenantId() tenantId: string, @Param('id') id: string, @CurrentUser() user: any) {
    return this.userService.softDelete(tenantId, id, user);
  }

  // OTP Local
  @Roles(Role.ADMIN)
  @Post('otp/generate')
  @ApiOperation({ summary: 'Generate local OTP code for new device/account' })
  generateOtp(@TenantId() tenantId: string, @Body() dto: { targetRole: Role; purpose: string; note?: string }, @CurrentUser() user: any) {
    return this.userService.generateOtp(tenantId, dto, user);
  }

  @Roles(Role.ADMIN)
  @Get('otp/list')
  getOtpList(@TenantId() tenantId: string) {
    return this.userService.getOtpList(tenantId);
  }

  @Roles(Role.ADMIN)
  @Delete('otp/:id')
  revokeOtp(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.userService.revokeOtp(tenantId, id);
  }

  // Devices
  @Roles(Role.ADMIN)
  @Get(':id/devices')
  getDevices(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.userService.getDevices(tenantId, id);
  }

  @Roles(Role.ADMIN)
  @Delete(':id/devices/:deviceId')
  revokeDevice(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Param('deviceId') deviceId: string,
    @CurrentUser() user: any,
  ) {
    return this.userService.revokeDevice(tenantId, id, deviceId, user);
  }
}
