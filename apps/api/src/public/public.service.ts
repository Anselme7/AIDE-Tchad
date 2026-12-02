import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import { Domain, Locale, Prisma, ProjectStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { TranslationsService } from '../translations/translations.service';
import { StorageService } from '../storage/storage.module';
import { MailService } from '../mail/mail.module';
import { ContactDto, DonationDeclareDto, PartnershipDto } from './dto';

const ACK: Record<Locale, { subject: string; body: (n: string) => string }> = {
  fr: { subject: 'AIDE-Tchad : message bien reçu', body: (n) => `Bonjour ${n},\n\nNous avons bien reçu votre message. Notre équipe vous répondra dès que possible.\n\nAIDE-Tchad, Action Intégrée pour le Développement et l'Espérance\nSarh, quartier Tatala I, Tchad` },
  en: { subject: 'AIDE-Tchad: message received', body: (n) => `Hello ${n},\n\nWe have received your message. Our team will reply as soon as possible.\n\nAIDE-Tchad, Integrated Action for Development and Hope\nSarh, Tatala I district, Chad` },
  ar: { subject: 'AIDE-Tchad: تم استلام رسالتك', body: (n) => `مرحباً ${n}،\n\nتم استلام رسالتك، وسيرد عليك فريقنا في أقرب وقت ممكن.\n\nAIDE-Tchad، العمل المتكامل من أجل التنمية والأمل\nسار، حي تاتالا 1، تشاد` },
};

@Injectable()
export class PublicService {
  private readonly logger = new Logger('Public');
  constructor(private prisma: PrismaService, private tr: TranslationsService, private storage: StorageService, private mail: MailService) {}

  private visibleNews(): Prisma.NewsWhereInput {
    const now = new Date();
    return { OR: [{ status: 'PUBLISHED', publishedAt: { lte: now } }, { status: 'SCHEDULED', scheduledAt: { lte: now } }] };
  }

  // ---------- Actualités ----------
  async news(locale: Locale, page = 1, take = 12) {
    const where = this.visibleNews();
    const [total, rows] = await Promise.all([
      this.prisma.news.count({ where }),
      this.prisma.news.findMany({ where, orderBy: [{ publishedAt: 'desc' }, { scheduledAt: 'desc' }], skip: (page - 1) * take, take, include: { mainImage: true, category: true } }),
    ]);
    const tr = await this.tr.resolveMany('NEWS', rows.map((r) => r.id), locale);
    const items = rows.flatMap((n) => {
      const t = tr.get(n.id);
      if (!t) return [];
      return [{ id: n.id, slug: t.slug, title: t.title, summary: t.summary, fallback: t.fallback, publishedAt: n.publishedAt ?? n.scheduledAt, category: n.category?.key ?? null, tags: n.tags, image: n.mainImage ? this.storage.publicUrl(n.mainImage.key) : null }];
    });
    return { total, page, items };
  }

  async newsBySlug(slug: string, locale: Locale) {
    const found = await this.tr.findBySlug('NEWS', slug, locale);
    if (!found) return null;
    const n = await this.prisma.news.findFirst({ where: { id: found.entityId, ...this.visibleNews() }, include: { mainImage: true, category: true } });
    if (!n) return null;
    const gallery = Array.isArray(n.gallery) ? await this.prisma.media.findMany({ where: { id: { in: n.gallery as string[] } } }) : [];
    const t = found.translation;
    return {
      id: n.id, slug: t.slug, title: t.title, summary: t.summary, body: t.body, fallback: t.fallback,
      seoTitle: t.seoTitle, seoDescription: t.seoDescription, publishedAt: n.publishedAt ?? n.scheduledAt, tags: n.tags,
      category: n.category?.key ?? null, image: n.mainImage ? this.storage.publicUrl(n.mainImage.key) : null,
      gallery: gallery.map((m) => this.storage.publicUrl(m.key)), alternates: await this.tr.alternates('NEWS', n.id),
    };
  }

  // ---------- Projets ----------
  async projects(locale: Locale, status?: ProjectStatus, domain?: Domain) {
    const rows = await this.prisma.project.findMany({ where: { visible: true, status, domain }, orderBy: { createdAt: 'desc' } });
    const tr = await this.tr.resolveMany('PROJECT', rows.map((r) => r.id), locale);
    return {
      items: rows.flatMap((p) => {
        const t = tr.get(p.id);
        return t ? [{ id: p.id, reference: p.reference, slug: t.slug, title: t.title, summary: t.summary, fallback: t.fallback, domain: p.domain, status: p.status, location: p.location, startDate: p.startDate, endDate: p.endDate }] : [];
      }),
    };
  }

  async projectBySlug(slug: string, locale: Locale) {
    const found = await this.tr.findBySlug('PROJECT', slug, locale);
    if (!found) return null;
    const p = await this.prisma.project.findFirst({
      where: { id: found.entityId, visible: true },
      include: { activities: true, indicators: { where: { validated: true } }, partners: { include: { partner: { include: { logo: true } } } } },
    });
    if (!p) return null;
    const t = found.translation;
    return {
      id: p.id, reference: p.reference, slug: t.slug, title: t.title, summary: t.summary, body: t.body, data: t.data, fallback: t.fallback,
      seoTitle: t.seoTitle, seoDescription: t.seoDescription, domain: p.domain, status: p.status, location: p.location, startDate: p.startDate, endDate: p.endDate,
      budget: p.budget, budgetCurrency: p.budgetCurrency, beneficiaries: p.beneficiaries,
      activities: p.activities, // titres libres
      indicators: p.indicators.map((i) => ({ label: i.label, unit: i.unit, target: i.target, value: i.value })), // validés uniquement
      partners: p.partners.filter((x) => x.partner.visible).map((x) => ({ name: x.partner.name, url: x.partner.websiteUrl, logo: x.partner.logo ? this.storage.publicUrl(x.partner.logo.key) : null })),
      alternates: await this.tr.alternates('PROJECT', p.id),
    };
  }

  // ---------- Partenaires, documents, pages ----------
  async partners(locale: Locale) {
    const rows = await this.prisma.partner.findMany({ where: { visible: true }, orderBy: { sortOrder: 'asc' }, include: { logo: true } });
    const tr = await this.tr.resolveMany('PARTNER', rows.map((r) => r.id), locale);
    return { items: rows.map((p) => ({ id: p.id, name: p.name, url: p.websiteUrl, logo: p.logo ? this.storage.publicUrl(p.logo.key) : null, description: tr.get(p.id)?.summary ?? null })) };
  }

  async documents(locale: Locale) {
    const rows = await this.prisma.document.findMany({ where: { status: 'PUBLISHED' }, orderBy: [{ year: 'desc' }, { createdAt: 'desc' }], include: { media: true } });
    const tr = await this.tr.resolveMany('DOCUMENT', rows.map((r) => r.id), locale);
    return { items: rows.flatMap((d) => { const t = tr.get(d.id); return t ? [{ id: d.id, title: t.title, summary: t.summary, kind: d.kind, year: d.year, url: this.storage.publicUrl(d.media.key), size: d.media.size, fallback: t.fallback }] : []; }) };
  }

  async page(key: string, locale: Locale) {
    const p = await this.prisma.page.findUnique({ where: { key } });
    if (!p || p.status !== 'PUBLISHED') return null;
    const t = (await this.tr.resolveMany('PAGE', [p.id], locale)).get(p.id);
    return t ? { key, title: t.title, summary: t.summary, body: t.body, seoTitle: t.seoTitle, seoDescription: t.seoDescription, fallback: t.fallback } : null;
  }

  async settings() {
    const rows = await this.prisma.setting.findMany({ where: { isPublic: true } });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  /** Chiffres agrégés. Les montants des dons ne sont publiés que si la direction l'a décidé (paramètre). */
  async stats() {
    const [projects, news, flag] = await Promise.all([
      this.prisma.project.count({ where: { visible: true } }),
      this.prisma.news.count({ where: this.visibleNews() }),
      this.prisma.setting.findUnique({ where: { key: 'publish_donation_totals' } }),
    ]);
    let donations: unknown = null;
    if (flag?.value === true) {
      const g = await this.prisma.donation.groupBy({ by: ['currency'], where: { status: 'CONFIRMED' }, _sum: { amount: true } });
      donations = g.map((x) => ({ currency: x.currency, total: x._sum.amount }));
    }
    return { projects, news, donations };
  }

  // ---------- Formulaires ----------
  private spam(dto: { website?: string; startedAt?: number }) {
    return !!dto.website || (dto.startedAt !== undefined && Date.now() - dto.startedAt < 3000);
  }

  async contact(dto: ContactDto, ip?: string) {
    if (this.spam(dto)) return { ok: true };
    const msg = await this.prisma.contactMessage.create({
      data: { fullName: dto.fullName, email: dto.email.toLowerCase(), phone: dto.phone, organization: dto.organization, subject: dto.subject, message: dto.message, locale: dto.locale, consent: true },
    });
    // L'enregistrement est acquis ; les courriels sont envoyés ensuite, sans bloquer ni annuler.
    void this.notifyContact(msg.id, dto);
    return { ok: true, id: msg.id };
  }

  private async notifyContact(id: string, dto: ContactDto) {
    const to = ((await this.prisma.setting.findUnique({ where: { key: 'notify_email' } }))?.value as string) || process.env.NOTIFY_EMAIL;
    const a = to ? await this.mail.send(to, `[Site] ${dto.subject}`, `De : ${dto.fullName} <${dto.email}>\nTéléphone : ${dto.phone ?? '-'}\nOrganisation : ${dto.organization ?? '-'}\nLangue : ${dto.locale}\n\n${dto.message}`, dto.email) : false;
    const ack = ACK[dto.locale];
    const b = await this.mail.send(dto.email, ack.subject, ack.body(dto.fullName));
    await this.prisma.contactMessage.update({ where: { id }, data: { mailSent: a && b } });
  }

  async partnership(dto: PartnershipDto) {
    if (this.spam(dto)) return { ok: true };
    const r = await this.prisma.partnershipRequest.create({
      data: { organization: dto.organization, contactName: dto.contactName, email: dto.email.toLowerCase(), phone: dto.phone, orgType: dto.orgType, interest: dto.interest, message: dto.message, locale: dto.locale, consent: true },
    });
    const to = process.env.NOTIFY_EMAIL;
    if (to) void this.mail.send(to, `[Partenariat] ${dto.organization}`, `${dto.contactName} <${dto.email}>\n${dto.orgType} · ${dto.interest}\n\n${dto.message}`, dto.email);
    void this.mail.send(dto.email, ACK[dto.locale].subject, ACK[dto.locale].body(dto.contactName));
    return { ok: true, id: r.id };
  }

  async declareDonation(dto: DonationDeclareDto) {
    if (this.spam(dto)) return { ok: true };
    const donatedAt = new Date(dto.donatedAt);
    if (isNaN(+donatedAt) || donatedAt > new Date()) throw new BadRequestException('Date invalide');
    if (dto.reference) {
      const dup = await this.prisma.donation.findFirst({ where: { method: dto.method, reference: dto.reference } });
      if (dup) throw new ConflictException('Cette référence de transaction est déjà enregistrée');
    }
    const d = await this.prisma.donation.create({
      data: {
        mode: 'MANUAL', donorName: dto.anonymous ? null : dto.donorName, anonymous: dto.anonymous, contact: dto.contact, consentContact: !!dto.contact,
        amount: dto.amount, currency: dto.currency, method: dto.method, donatedAt, reference: dto.reference,
        projectId: dto.projectId, domain: dto.domain, proofMediaId: dto.proofMediaId, status: 'PENDING_VERIFICATION',
      },
    });
    const to = process.env.NOTIFY_EMAIL;
    if (to) void this.mail.send(to, '[Don] Nouvelle déclaration', `${dto.amount} ${dto.currency} · ${dto.method} · réf. ${dto.reference ?? '-'}\nÀ vérifier dans le panneau d'administration.`);
    return { ok: true, id: d.id, status: d.status };
  }

  uploadProof(file: Express.Multer.File) {
    return this.storage.upload(file, 5 * 1024 * 1024, undefined, 'proofs').then((m) => ({ id: m.id }));
  }
}
