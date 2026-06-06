import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { PlanService } from './plan.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { Public } from '../../common/decorators/roles.decorator';

@Controller('plans')
export class PlanController {
  constructor(private readonly planService: PlanService) {}

  // Public endpoint for About Page
  @Public()
  @Get('public')
  async getPublicPlans() {
    return this.planService.findActive();
  }

  // Admin endpoints
  @Roles(Role.SYSTEM_OWNER)
  @Get()
  async getAllPlans() {
    return this.planService.findAll();
  }

  @Roles(Role.SYSTEM_OWNER)
  @Post()
  async createPlan(@Body() data: any) {
    return this.planService.create(data);
  }

  @Roles(Role.SYSTEM_OWNER)
  @Put(':id')
  async updatePlan(@Param('id') id: string, @Body() data: any) {
    return this.planService.update(id, data);
  }

  @Roles(Role.SYSTEM_OWNER)
  @Delete(':id')
  async deletePlan(@Param('id') id: string) {
    return this.planService.delete(id);
  }
}
