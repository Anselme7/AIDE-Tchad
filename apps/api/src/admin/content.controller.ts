import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Post, Put, Req, UseGuards, UseInterceptors } from '@nestjs/common';
import { EntityType, Locale } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { TranslationDto, TranslationsService } from '../translations/translations.service';
import { SessionGuard } from '../common/session.guard';
import { Roles, RolesGuard } from '../common/roles.guard';
import { AuditInterceptor } from '../common/audit.interceptor';

/** Types de contenu administrables. Seuls les champs listés sont acceptés (pas de mass assignment). */
const CONFIG: Record<string, { model: string; entity: EntityType; fields: string[]; dates: string[]; include?: object }> = {
  news: { model: 'news', entity: 'NEWS', fields: ['categoryId', 'mainImageId', 'gallery', 'tags', 'status', 'scheduledAt', 'publishedAt'], dates: ['scheduledAt', 'publishedAt'], include: { category: true } },
  projects: { model: 'project', entity: 'PROJECT', fields: ['reference', 'domain', 'location', 'startDate', 'endDate', 'budget', 'budgetCurrency', 'beneficiaries', 'status', 'visible'], dates: ['startDate', 'endDate'], include: { activities: true, indicators: true } },
  pages: { model: 'page', entity: 'PAGE', fields: ['key', 'status'], dates: [] },
  partners: { model: 'partner', entity: 'PARTNER', fields: ['name', 'websiteUrl', 'logoId', 'visible', 'sortOrder'], dates: [] },
  documents: { model: 'document', entity: 'DOCUMENT', fields: ['mediaId', 'kind', 'year', 'status', 'publishedAt'], dates: ['publishedAt'] },
};

@Controller('admin/content/:type')
@UseGuards(SessionGuard, RolesGuard)
@Roles('CONTENT_ADMIN')
@UseInterceptors(AuditInterceptor)
export class ContentController {
  constructor(private prisma: PrismaService, private tr: TranslationsService) {}

  private cfg(type: string) {
    const c = CONFIG[type];
    if (!c) throw new NotFoundException();
    return { ...c, db: (this.prisma as any)[c.model] };
  }

  private pick(c: ReturnType<ContentController['cfg']>, base: Record<string, any> = {}) {
    const out: Record<string, any> = {};
    for (const f of c.fields) {
      if (!(f in base)) continue;
      out[f] = c.dates.includes(f) && base[f] ? new Date(base[f]) : base[f] === '' ? null : base[f];
    }
    if (out.status === 'PUBLISHED' && c.fields.includes('publishedAt') && !out.publishedAt) out.publishedAt = new Date();
    return out;
  }

  /** Statut de traduction par langue, pour suivre ce qui reste à traduire (PRD §5.3). */
  private async withTranslations(entity: EntityType, rows: any[]) {
    const trs = await this.prisma.translation.findMany({ where: { entityType: entity, entityId: { in: rows.map((r) => r.id) } }, select: { entityId: true, locale: true, status: true, title: true } });
    return rows.map((r) => ({ ...r, translations: trs.filter((t) => t.entityId === r.id) }));
  }

  @Get()
  async list(@Param('type') type: string) {
    const c = this.cfg(type);
    const rows = await c.db.findMany({ orderBy: { id: 'desc' }, include: c.include, take: 500 });
    return this.withTranslations(c.entity, rows);
  }

  @Get(':id')
  async get(@Param('type') type: string, @Param('id') id: string) {
    const c = this.cfg(type);
    const row = await c.db.findUnique({ where: { id }, include: c.include });
    if (!row) throw new NotFoundException();
    return { ...row, translations: await this.tr.list(c.entity, id) };
  }

  @Post()
  async create(@Param('type') type: string, @Body() body: { base?: Record<string, any>; translations?: TranslationDto[] }, @Req() req: any) {
    const c = this.cfg(type);
    const data = this.pick(c, body.base);
    if (type === 'news') data.authorId = req.user.id;
    const row = await c.db.create({ data });
    for (const t of body.translations ?? []) await this.tr.upsert(c.entity, row.id, t);
    return this.get(type, row.id);
  }

  @Put(':id')
  async update(@Param('type') type: string, @Param('id') id: string, @Body() body: { base?: Record<string, any> }) {
    const c = this.cfg(type);
    await c.db.update({ where: { id }, data: this.pick(c, body.base) });
    return this.get(type, id);
  }

  /** Une langue à la fois : modification et publication indépendantes (PRD §5.3). */
  @Put(':id/translations/:locale')
  async saveTranslation(@Param('type') type: string, @Param('id') id: string, @Param('locale') locale: Locale, @Body() dto: TranslationDto) {
    const c = this.cfg(type);
    if (!['fr', 'en', 'ar'].includes(locale)) throw new BadRequestException();
    if (!(await c.db.findUnique({ where: { id }, select: { id: true } }))) throw new NotFoundException();
    return this.tr.upsert(c.entity, id, { ...dto, locale });
  }

  @Delete(':id')
  async remove(@Param('type') type: string, @Param('id') id: string) {
    const c = this.cfg(type);
    await c.db.delete({ where: { id } });
    await this.tr.deleteFor(c.entity, id);
    return { ok: true };
  }
}
