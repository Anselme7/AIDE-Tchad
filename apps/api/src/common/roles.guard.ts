import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleName } from '@prisma/client';
import { RequestUser } from './session.guard';

export const Roles = (...roles: RoleName[]) => SetMetadata('roles', roles);

/** Contrôle des droits côté serveur. SUPER_ADMIN passe partout. Sans @Roles : tout compte connecté. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<RoleName[]>('roles', [ctx.getHandler(), ctx.getClass()]);
    if (!roles?.length) return true;
    const user: RequestUser = ctx.switchToHttp().getRequest().user;
    if (user.role === 'SUPER_ADMIN' || roles.includes(user.role)) return true;
    throw new ForbiddenException();
  }
}
