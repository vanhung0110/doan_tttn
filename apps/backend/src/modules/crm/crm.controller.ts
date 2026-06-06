import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CrmService } from './crm.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('crm')
@ApiBearerAuth()
@Roles(Role.MANAGER)
@Controller('crm')
export class CrmController {
  constructor(private crmService: CrmService) {}

  @Get('customers')
  searchCustomers(@TenantId() tenantId: string, @Query('q') q: string) {
    return this.crmService.searchCustomers(tenantId, q || '');
  }

  @Get('customers/top')
  getTopCustomers(@TenantId() tenantId: string, @Query('limit') limit: number) {
    return this.crmService.getTopCustomers(tenantId, +limit || 20);
  }

  @Get('customers/:phone')
  getByPhone(@TenantId() tenantId: string, @Param('phone') phone: string) {
    return this.crmService.getCustomerByPhone(tenantId, phone);
  }
}
