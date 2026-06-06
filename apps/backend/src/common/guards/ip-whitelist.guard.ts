import {
  Injectable, CanActivate, ExecutionContext,
  ForbiddenException, Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { IS_PUBLIC_KEY, IS_QR_PUBLIC_KEY } from '../decorators/roles.decorator';
import { Reflector } from '@nestjs/core';
import { Netmask } from 'netmask';

@Injectable()
export class IpWhitelistGuard implements CanActivate {
  private readonly logger = new Logger(IpWhitelistGuard.name);

  constructor(
    private prisma: PrismaService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(), context.getClass(),
    ]);
    const isQrPublic = this.reflector.getAllAndOverride<boolean>(IS_QR_PUBLIC_KEY, [
      context.getHandler(), context.getClass(),
    ]);
    if (isPublic || isQrPublic) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.tenantId) return true; // System owner or unauthenticated
    if (user.role === 'SYSTEM_OWNER' || user.role === 'ADMIN') return true;

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: user.tenantId },
      select: { wifiIpWhitelist: true },
    });

    const whitelist = tenant?.wifiIpWhitelist as string[] | null;
    if (!whitelist || whitelist.length === 0) return true; // No restriction set

    const clientIp = this.getClientIp(request);

    const isAllowed = whitelist.some(cidr => {
      try {
        const block = new Netmask(cidr);
        return block.contains(clientIp);
      } catch {
        return cidr === clientIp;
      }
    });

    if (!isAllowed) {
      this.logger.warn(`IP ${clientIp} blocked for tenant ${user.tenantId}`);
      throw new ForbiddenException(
        'Access denied: You must be connected to the store network to perform this action',
      );
    }

    return true;
  }

  private getClientIp(req: any): string {
    const forwarded = req.headers['x-forwarded-for'] as string;
    return forwarded?.split(',')[0]?.trim() || req.socket?.remoteAddress || '0.0.0.0';
  }
}
