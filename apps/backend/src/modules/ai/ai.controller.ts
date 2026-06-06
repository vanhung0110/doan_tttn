import { Controller, Post, Body, HttpCode, HttpStatus, Param } from '@nestjs/common';
import { AiService } from './ai.service';
import { Public } from '../../common/decorators/roles.decorator';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Public() // The QR page is public, so this endpoint must be public too
  @Post('chat/:tenantId')
  @HttpCode(HttpStatus.OK)
  async chat(
    @Param('tenantId') tenantId: string,
    @Body('message') message: string
  ) {
    if (!message) {
      return { reply: "Vui lòng nhập tin nhắn của bạn." };
    }
    return this.aiService.chat(tenantId, message);
  }
}
