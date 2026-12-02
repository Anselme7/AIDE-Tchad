import { Body, Controller, Get, Param, Post, Put, Query, Req, UploadedFile, UseGuards, UseInterceptors, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsBoolean, IsDefined, IsOptional } from 'class-validator';
import { PrismaService } from '../prisma/prisma.module';
import { StorageService } from '../storage/storage.module';
import { SessionGuard } from '../common/session.guard';
import { Roles, RolesGuard } from '../common/roles.guard';
import { AuditInterceptor } from '../common/audit.interceptor';

class SettingDto {
  @IsDefined() value: unknown;
  @IsOptional() @IsBoolean() isPublic?: boolean;
}

@Controller('admin')
@UseGuards(SessionGuard, RolesGuard)
@UseInterceptors(AuditInterceptor)
export class SystemController {
  constructor(private prisma: PrismaService, private storage: StorageService) {}

  /** Tableau de bord (PRD §8.1). Les montants ne sont renvoyés qu'au rôle financier. */
  @Get('dashboard')
  async dashboard(@Req() req: any) {
    const canSeeMoney = req.user.role === 'SUPER_ADMIN' || req.user.role === 'FINANCE';
    const [projects, news, messages, newMessages, partnerships, recent] = await Promise.all([
      this.prisma.project.count(),
      this.prisma.news.count(),
      this.prisma.contactMessage.count(),
      this.prisma.contactMessage.count({ where: { status: 'NEW' } }),
      this.prisma.partnershipRequest.count({ where: { status: 'NEW' } }),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { user: { select: { name: true } } } }),
    ]);
    let donations: unknown = null;
    if (canSeeMoney) {
      const g = await this.prisma.donation.groupBy({ by: ['status'], _count: true });
      donations = Object.fromEntries(g.map((x) => [x.status, x._count]));
    }
    return { projects, news, messages, newMessages, partnerships, donations, recent };
  }

  // ----- Médias -----
  @Post('media')
  @Roles('CONTENT_ADMIN')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 15 * 1024 * 1024, files: 1 } }))
  async upload(@UploadedFile() file: Express.Multer.File | undefined, @Req() req: any) {
    if (!file) throw new BadRequestException('Fichier manquant');
    return this.storage.upload(file, 15 * 1024 * 1024, req.user.id);
  }

  @Get('media')
  @Roles('CONTENT_ADMIN')
  async media() {
    const rows = await this.prisma.media.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
    return rows.map((m) => ({ ...m, url: this.storage.publicUrl(m.key) }));
  }

  // ----- Paramètres -----
  @Get('settings')
  @Roles('CONTENT_ADMIN')
  settings() {
    return this.prisma.setting.findMany({ orderBy: { key: 'asc' } });
  }

  @Put('settings/:key')
  @Roles('SUPER_ADMIN')
  setting(@Param('key') key: string, @Body() dto: SettingDto) {
    return this.prisma.setting.upsert({ where: { key }, update: { value: dto.value as any, isPublic: dto.isPublic }, create: { key, value: dto.value as any, isPublic: dto.isPublic ?? false } });
  }

  // ----- Journal des opérations -----
  @Get('audit')
  @Roles('SUPER_ADMIN')
  audit(@Query('page') p?: string) {
    const page = Math.max(1, Number(p) || 1);
    return this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, skip: (page - 1) * 100, take: 100, include: { user: { select: { name: true, email: true } } } });
  }
}
