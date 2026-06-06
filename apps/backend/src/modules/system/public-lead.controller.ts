import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SystemService } from './system.service';
import { Public } from '../../common/decorators/roles.decorator';

@ApiTags('leads')
@Controller('leads')
export class PublicLeadController {
  constructor(private readonly systemService: SystemService) {}

  @Public()
  @Post()
  @ApiOperation({ summary: 'Submit a new lead from landing page (Public)' })
  createLead(@Body() body: {
    fullName: string;
    phone: string;
    email: string;
    businessName: string;
    industry: string;
    notes?: string;
  }) {
    return this.systemService.createLead(body);
  }
}
