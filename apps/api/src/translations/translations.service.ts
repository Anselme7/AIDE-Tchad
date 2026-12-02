import { ConflictException, Injectable } from '@nestjs/common';
import { EntityType, Locale, Translation, TranslationStatus } from '@prisma/client';
import { IsEnum, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import sanitizeHtml from 'sanitize-html';
import { PrismaService } from '../prisma/prisma.module';
import { slugify } from '../common/slug';

export class TranslationDto {
  @IsEnum(Locale) locale: Locale;
  @IsString() @MaxLength(250) title: string;
  @IsOptional() @IsString() @MaxLength(120) slug?: string;
  @IsOptional() @IsString() @MaxLength(600) summary?: string;
  @IsOptional() @IsString() @MaxLength(200_000) body?: string;
  @IsOptional() @IsString() @MaxLength(70) seoTitle?: string;
  @IsOptional() @IsString() @MaxLength(170) seoDescription?: string;
  @IsOptional() @IsObject() data?: Record<string, unknown>;
  @IsOptional() @IsEnum(TranslationStatus) status?: TranslationStatus;
}

export type Resolved = Translation & { fallback: boolean };

const clean = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'figure', 'figcaption']),
    allowedAttributes: { a: ['href', 'name', 'target', 'rel'], img: ['src', 'alt', 'width', 'height'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
  });

@Injectable()
export class TranslationsService {
  constructor(private prisma: PrismaService) {}

  async upsert(entityType: EntityType, entityId: string, dto: TranslationDto) {
    let slug = dto.slug ? slugify(dto.slug) : slugify(dto.title);
    // Unicité du slug par type et par langue (les slugs arabes sont autorisés).
    for (let i = 2; ; i++) {
      const clash = await this.prisma.translation.findFirst({ where: { entityType, locale: dto.locale, slug, NOT: { entityId } }, select: { id: true } });
      if (!clash) break;
      slug = `${slugify(dto.slug ?? dto.title)}-${i}`;
    }
    const existing = await this.prisma.translation.findUnique({ where: { entityType_entityId_locale: { entityType, entityId, locale: dto.locale } } });
    const status = dto.status ?? existing?.status ?? 'DRAFT';
    const data = {
      slug,
      title: dto.title,
      summary: dto.summary,
      body: dto.body ? clean(dto.body) : dto.body,
      seoTitle: dto.seoTitle,
      seoDescription: dto.seoDescription,
      data: (dto.data ?? undefined) as any,
      status,
      publishedAt: status === 'PUBLISHED' ? existing?.publishedAt ?? new Date() : null,
    };
    try {
      return await this.prisma.translation.upsert({
        where: { entityType_entityId_locale: { entityType, entityId, locale: dto.locale } },
        update: data,
        create: { entityType, entityId, locale: dto.locale, ...data },
      });
    } catch (e: any) {
      if (e.code === 'P2002') throw new ConflictException('Ce lien (slug) est déjà utilisé');
      throw e;
    }
  }

  /** Traduction publiée dans la langue demandée, sinon la version française (marquée fallback). */
  async resolveMany(entityType: EntityType, ids: string[], locale: Locale): Promise<Map<string, Resolved>> {
    const rows = await this.prisma.translation.findMany({
      where: { entityType, entityId: { in: ids }, locale: { in: [locale, 'fr'] }, status: 'PUBLISHED' },
    });
    const out = new Map<string, Resolved>();
    for (const id of ids) {
      const mine = rows.find((r) => r.entityId === id && r.locale === locale);
      const fr = rows.find((r) => r.entityId === id && r.locale === 'fr');
      const pick = mine ?? fr;
      if (pick) out.set(id, { ...pick, fallback: !mine });
    }
    return out;
  }

  async findBySlug(entityType: EntityType, slug: string, locale: Locale) {
    // Le slug peut appartenir à n'importe quelle langue (changement de langue sur la même page).
    const t = await this.prisma.translation.findFirst({ where: { entityType, slug, status: 'PUBLISHED' } });
    if (!t) return null;
    const map = await this.resolveMany(entityType, [t.entityId], locale);
    return map.get(t.entityId) ? { entityId: t.entityId, translation: map.get(t.entityId)! } : null;
  }

  /** Slugs par langue d'une entité : sert aux balises hreflang et au sélecteur de langue. */
  async alternates(entityType: EntityType, entityId: string) {
    const rows = await this.prisma.translation.findMany({ where: { entityType, entityId, status: 'PUBLISHED' }, select: { locale: true, slug: true } });
    return Object.fromEntries(rows.map((r) => [r.locale, r.slug]));
  }

  list(entityType: EntityType, entityId: string) {
    return this.prisma.translation.findMany({ where: { entityType, entityId } });
  }

  deleteFor(entityType: EntityType, entityId: string) {
    return this.prisma.translation.deleteMany({ where: { entityType, entityId } });
  }
}
