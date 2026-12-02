import { BadGatewayException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.module';
import { AuditService } from '../common/audit.service';
import { OnlineDonationDto } from '../public/dto';

/**
 * Adaptateur de paiement en ligne (PRD §11.2 / §11.3).
 *
 * Le prestataire n'est pas encore choisi : ce service implémente le contrat de sécurité exigé par le PRD
 * (page de paiement hébergée, aucune donnée de carte chez nous, signature de webhook vérifiée côté serveur,
 * montant et devise recoupés, idempotence) avec un protocole générique JSON/HMAC-SHA256.
 * Une fois le prestataire retenu (Mobile Money, cartes...), seuls `createCheckout` et `parseWebhook` sont à adapter.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger('Payments');
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  enabled() {
    return !!(process.env.PAYMENT_PROVIDER && process.env.PAYMENT_API_URL && process.env.PAYMENT_API_KEY && process.env.PAYMENT_WEBHOOK_SECRET);
  }

  private async createCheckout(donationId: string, dto: OnlineDonationDto) {
    const web = process.env.WEB_ORIGIN?.split(',')[0] ?? '';
    const res = await fetch(`${process.env.PAYMENT_API_URL}/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.PAYMENT_API_KEY}` },
      body: JSON.stringify({
        reference: donationId, amount: dto.amount, currency: dto.currency,
        returnUrl: `${web}/${dto.locale}`, webhookUrl: `${process.env.API_PUBLIC_URL ?? ''}/api/payments/webhook`,
      }),
    });
    if (!res.ok) throw new BadGatewayException('Le prestataire de paiement est indisponible');
    const j = (await res.json()) as { checkoutUrl: string; providerRef: string };
    return j;
  }

  async startOnlineDonation(dto: OnlineDonationDto) {
    const donation = await this.prisma.donation.create({
      data: {
        mode: 'ONLINE', donorName: dto.anonymous ? null : dto.donorName, anonymous: dto.anonymous, contact: dto.contact, consentContact: !!dto.contact,
        amount: dto.amount, currency: dto.currency, method: process.env.PAYMENT_PROVIDER!, donatedAt: new Date(),
        projectId: dto.projectId, domain: dto.domain, status: 'PENDING_VERIFICATION',
      },
    });
    try {
      const c = await this.createCheckout(donation.id, dto);
      await this.prisma.donation.update({ where: { id: donation.id }, data: { reference: c.providerRef } });
      return { redirectUrl: c.checkoutUrl };
    } catch (e) {
      await this.prisma.donation.update({ where: { id: donation.id }, data: { status: 'FAILED' } });
      throw e;
    }
  }

  private verifySignature(raw: Buffer, signature: string) {
    const expected = createHmac('sha256', process.env.PAYMENT_WEBHOOK_SECRET!).update(raw).digest('hex');
    const a = Buffer.from(signature ?? '', 'utf8');
    const b = Buffer.from(expected, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  /** Reçoit la notification du prestataire. Seule une signature valide peut confirmer un don. */
  async handleWebhook(raw: Buffer | undefined, signature: string) {
    if (!this.enabled() || !raw) throw new UnauthorizedException();
    if (!this.verifySignature(raw, signature)) {
      await this.audit.log({ action: 'WEBHOOK_BAD_SIGNATURE' });
      throw new UnauthorizedException();
    }
    // Format attendu (à adapter) : { providerRef, reference, status: 'success'|'failed', amount, currency }
    const p = JSON.parse(raw.toString('utf8')) as { providerRef: string; reference: string; status: string; amount: number; currency: string };
    const donation = await this.prisma.donation.findUnique({ where: { id: p.reference } });
    if (!donation) return { ok: true };

    try {
      await this.prisma.donationTransaction.create({
        data: { donationId: donation.id, provider: process.env.PAYMENT_PROVIDER!, providerRef: p.providerRef, status: p.status, amount: p.amount, currency: p.currency, signatureValid: true, rawPayload: p as any },
      });
    } catch (e: any) {
      if (e.code === 'P2002') return { ok: true, duplicate: true }; // déjà traité : idempotence
      throw e;
    }

    const matches = Number(donation.amount) === Number(p.amount) && donation.currency === p.currency;
    if (p.status === 'success' && matches && donation.status !== 'CONFIRMED') {
      await this.prisma.$transaction([
        this.prisma.donation.update({ where: { id: donation.id }, data: { status: 'CONFIRMED', verifiedAt: new Date() } }),
        this.prisma.donationReceipt.upsert({ where: { donationId: donation.id }, update: {}, create: { donationId: donation.id } }),
      ]);
    } else if (p.status !== 'success') {
      await this.prisma.donation.update({ where: { id: donation.id }, data: { status: 'FAILED' } });
    } else if (!matches) {
      this.logger.warn(`Montant/devise incohérents pour le don ${donation.id} : à vérifier manuellement`);
      await this.audit.log({ action: 'WEBHOOK_AMOUNT_MISMATCH', entityType: 'DONATION', entityId: donation.id });
    }
    return { ok: true };
  }
}
