import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsOptional, IsString, Length, MinLength } from 'class-validator';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { CSRF_COOKIE, SESSION_COOKIE, SessionGuard, RequestUser } from '../common/session.guard';

class LoginDto {
  @IsEmail() email: string;
  @IsString() @MinLength(1) password: string;
  @IsOptional() @IsString() @Length(6, 8) totp?: string;
}
class CodeDto { @IsString() @Length(6, 8) code: string }
class PasswordDto {
  @IsString() current: string;
  @IsString() @MinLength(12) next: string;
}

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const r = await this.auth.login(dto.email, dto.password, dto.totp, req.ip, req.headers['user-agent']);
    const base = { sameSite: 'strict' as const, secure: process.env.COOKIE_SECURE === 'true', maxAge: r.hours * 3600_000, path: '/' };
    res.cookie(SESSION_COOKIE, r.token, { ...base, httpOnly: true });
    res.cookie(CSRF_COOKIE, r.csrf, { ...base, httpOnly: false }); // lisible par le front pour l'en-tête X-CSRF-Token
    return { user: r.user };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[SESSION_COOKIE]);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.clearCookie(CSRF_COOKIE, { path: '/' });
    return { ok: true };
  }

  @Get('me')
  @UseGuards(SessionGuard)
  me(@Req() req: Request & { user: RequestUser }) {
    return { user: req.user, require2fa: process.env.REQUIRE_2FA !== 'false' };
  }

  @Post('2fa/setup')
  @UseGuards(SessionGuard)
  setup(@Req() req: Request & { user: RequestUser }) {
    return this.auth.setup2fa(req.user.id, req.user.email);
  }

  @Post('2fa/enable')
  @UseGuards(SessionGuard)
  enable(@Req() req: Request & { user: RequestUser }, @Body() dto: CodeDto) {
    return this.auth.enable2fa(req.user.id, dto.code);
  }

  @Post('password')
  @UseGuards(SessionGuard)
  password(@Req() req: Request & { user: RequestUser }, @Body() dto: PasswordDto) {
    return this.auth.changePassword(req.user.id, dto.current, dto.next);
  }
}
