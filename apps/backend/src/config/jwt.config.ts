import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET || 'default_secret_change_me',
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'default_refresh_secret_change_me',
  accessExpires: process.env.JWT_ACCESS_EXPIRES || '24h',
  refreshExpires: process.env.JWT_REFRESH_EXPIRES || '30d',
}));
