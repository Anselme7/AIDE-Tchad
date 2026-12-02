import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import { RoleName } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.module';

export const SESSION_COOKIE = 'aide_session';
export const CSRF_COOKIE = 'aide_csrf';
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export interface RequestUser {
  id: string;
  email: string;
  name: string;
  role: RoleName;
  totpEnabled: boolean;
}

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const token: string | undefined = req.cookies?.[SESSION_COOKIE];
    if (!token) throw new UnauthorizedException();

    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: { include: { role: true } } },
    });
    if (!session || session.expiresAt < new Date() || !session.user.active) throw new UnauthorizedException();

    // Protection CSRF (double soumission) pour toute opération qui modifie des données.
    if (!SAFE.has(req.method)) {
      const header = String(req.headers['x-csrf-token'] ?? '');
      const a = Buffer.from(header);
      const b = Buffer.from(session.csrfToken);
      if (a.length !== b.length || !timingSafeEqual(a, b)) throw new ForbiddenException('CSRF');
    }

    const u = session.user;
    // Les comptes privilégiés doivent activer l'A2F avant tout autre usage.
    if (process.env.REQUIRE_2FA !== 'false' && !u.totpEnabled && !String(req.originalUrl).startsWith('/api/auth')) {
      throw new ForbiddenException('2FA_SETUP_REQUIRED');
    }
    req.user = { id: u.id, email: u.email, name: u.name, role: u.role.name, totpEnabled: u.totpEnabled } as RequestUser;
    return true;
  }
}
