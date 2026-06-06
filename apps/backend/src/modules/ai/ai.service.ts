import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import axios from 'axios';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
  ) {}

  async chat(tenantId: string, message: string) {
    // Check if tenant has ENTERPRISE plan
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new HttpException('Tenant not found', HttpStatus.NOT_FOUND);
    }
    if (tenant.plan !== 'ENTERPRISE') {
      throw new HttpException('Tính năng AI Chatbot chỉ dành cho gói dịch vụ ENTERPRISE', HttpStatus.FORBIDDEN);
    }

    let apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      try {
        const fs = require('fs');
        const path = require('path');
        const envPath = path.join(process.cwd(), '.env');
        if (fs.existsSync(envPath)) {
          const envContent = fs.readFileSync(envPath, 'utf8');
          const match = envContent.match(/GEMINI_API_KEY\s*=\s*["']?([^"'\r\n]+)/);
          if (match && match[1]) {
            apiKey = match[1];
          }
        }
      } catch (err) {
        this.logger.error('Failed to read fallback API key from .env file', err.message);
      }
    }

    if (!apiKey) {
      // Return a placeholder response if API key is not configured yet
      return {
        reply: "Xin chào! Hiện tại tính năng Trợ lý AI đang được bảo trì hoặc chưa được cấu hình API Key. Vui lòng liên hệ Quản trị viên.",
      };
    }

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
      
      const payload = {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Bạn là trợ lý ảo AI thông minh phục vụ cho nhà hàng/quán cafe ${tenant.name}. Trả lời ngắn gọn, thân thiện, lịch sự và giúp khách hàng chọn món ngon. Câu hỏi của khách: "${message}"`
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 256,
        }
      };

      const response = await axios.post(url, payload, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const reply = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "Xin lỗi, tôi không thể trả lời lúc này.";
      return { reply };
      
    } catch (error: any) {
      this.logger.error(`AI API Error: ${error.message}`);
      throw new HttpException('Lỗi khi kết nối với máy chủ AI', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
