import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomBytes } from 'crypto';
import { authenticator } from 'otplib';
import { PrismaService } from '../prisma/prisma.module';
import { AuditService } from '../common/audit.service';
import { hashToken } from '../common/session.guard';

// Hash factice calculé une fois : le temps de réponse reste proche que le compte existe ou non.
const DUMMY_HASH = argon2.hash('dummy-password-for-timing');

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async login(email: string, password: string, totp: string | undefined, ip?: string, ua?: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase().trim() }, include: { role: true } });
    let ok = false;
    try {
      ok = await argon2.verify(user?.passwordHash ?? (await DUMMY_HASH), password);
    } catch {
      ok = false;
    }
    if (!user || !user.active || !ok) {
      await this.audit.log({ action: 'LOGIN_FAILED', meta: { email }, ip });
      throw new UnauthorizedException('Identifiants invalides');
    }
    if (user.totpEnabled) {
      if (!totp) throw new UnauthorizedException('TOTP_REQUIRED');
      if (!authenticator.check(totp.replace(/\s/g, ''), user.totpSecret!)) {
        await this.audit.log({ userId: user.id, action: 'LOGIN_BAD_TOTP', ip });
        throw new UnauthorizedException('Code invalide');
      }
    }
    const token = randomBytes(32).toString('hex');
    const csrf = randomBytes(24).toString('hex');
    const hours = Number(process.env.SESSION_HOURS ?? 8);
    await this.prisma.session.create({
      data: { tokenHash: hashToken(token), csrfToken: csrf, userId: user.id, ip, userAgent: ua?.slice(0, 250), expiresAt: new Date(Date.now() + hours * 3600_000) },
    });
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.audit.log({ userId: user.id, action: 'LOGIN', ip });
    return { token, csrf, hours, user: { id: user.id, email: user.email, name: user.name, role: user.role.name, totpEnabled: user.totpEnabled } };
  }

  async logout(token?: string) {
    if (token) await this.prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  async setup2fa(userId: string, email: string) {
    const secret = authenticator.generateSecret();
    await this.prisma.user.update({ where: { id: userId }, data: { totpSecret: secret, totpEnabled: false } });
    return { secret, otpauthUrl: authenticator.keyuri(email, 'AIDE-Tchad', secret) };
  }

  async enable2fa(userId: string, code: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.totpSecret || !authenticator.check(code.replace(/\s/g, ''), user.totpSecret)) throw new BadRequestException('Code invalide');
    await this.prisma.user.update({ where: { id: userId }, data: { totpEnabled: true } });
    await this.audit.log({ userId, action: '2FA_ENABLED' });
    return { ok: true };
  }

  async changePassword(userId: string, current: string, next: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await argon2.verify(user.passwordHash, current))) throw new BadRequestException('Mot de passe actuel incorrect');
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash: await argon2.hash(next) } });
    // Révoque toutes les autres sessions.
    await this.prisma.session.deleteMany({ where: { userId } });
    await this.audit.log({ userId, action: 'PASSWORD_CHANGED' });
    return { ok: true };
  }
}
