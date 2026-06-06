import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  apiUrl: process.env.API_URL || 'http://localhost:3001',
  webUrl: process.env.WEB_URL || 'http://localhost:3000',
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  systemOwnerEmail: process.env.SYSTEM_OWNER_EMAIL || 'owner@fnbsaas.com',
  systemOwnerPassword: process.env.SYSTEM_OWNER_PASSWORD || 'SystemOwner@2024!',
}));
