import {
  Injectable, ExecutionContext, CanActivate,
  ForbiddenException, UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY, IS_QR_PUBLIC_KEY, ROLES_KEY } from '../decorators/roles.decorator';
import { Role } from '@prisma/client';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(), context.getClass(),
    ]);
    if (isPublic) return true;

    const isQrPublic = this.reflector.getAllAndOverride<boolean>(IS_QR_PUBLIC_KEY, [
      context.getHandler(), context.getClass(),
    ]);
    if (isQrPublic) return true;

    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      console.error('JwtAuthGuard failed:', { err, info: info?.message || info, user });
      throw err || new UnauthorizedException('Authentication required');
    }

    if (!user.isActive || user.isLocked) {
      throw new ForbiddenException('Account is inactive or locked');
    }

    return user;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(), context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) throw new UnauthorizedException('Authentication required');

    const roleHierarchy: Record<Role, number> = {
      SYSTEM_OWNER: 6,
      ADMIN: 5,
      MANAGER: 4,
      STAFF: 3,
      KITCHEN: 2,
      OTHER: 1,
    };

    const userLevel = roleHierarchy[user.role as Role] || 0;
    const hasRole = requiredRoles.some(role => {
      if (role === 'SYSTEM_OWNER') return user.role === 'SYSTEM_OWNER';
      return userLevel >= roleHierarchy[role];
    });

    if (!hasRole) {
      throw new ForbiddenException(`Insufficient permissions. Required: ${requiredRoles.join(' or ')}`);
    }

    return true;
  }
}

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) return true; // let JwtAuthGuard handle this

    // System owner has access to all tenants
    if (user.role === Role.SYSTEM_OWNER) return true;

    // Extract tenantId from request
    const requestedTenantId =
      request.params?.tenantId ||
      request.query?.tenantId ||
      request.body?.tenantId ||
      request.headers?.['x-tenant-id'];

    if (requestedTenantId && requestedTenantId !== user.tenantId) {
      throw new ForbiddenException('Cross-tenant access denied');
    }

    return true;
  }
}
