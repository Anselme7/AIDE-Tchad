import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { DonationStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { SessionGuard } from '../common/session.guard';
import { Roles, RolesGuard } from '../common/roles.guard';
import { AuditInterceptor } from '../common/audit.interceptor';
import { StorageService } from '../storage/storage.module';

class RejectDto { @IsOptional() @IsString() @MaxLength(500) reason?: string }

/** Données financières : réservées au responsable financier et au super administrateur. */
@Controller('admin/donations')
@UseGuards(SessionGuard, RolesGuard)
@Roles('FINANCE')
@UseInterceptors(AuditInterceptor)
export class DonationsAdminController {
  constructor(private prisma: PrismaService, private storage: StorageService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('from') from?: string, @Query('to') to?: string, @Query('projectId') projectId?: string) {
    const where: Prisma.DonationWhereInput = {
      status: status && status in DonationStatus ? (status as DonationStatus) : undefined,
      projectId: projectId || undefined,
      donatedAt: from || to ? { gte: from ? new Date(from) : undefined, lte: to ? new Date(to) : undefined } : undefined,
    };
    const rows = await this.prisma.donation.findMany({ where, orderBy: { createdAt: 'desc' }, take: 500, include: { receipt: true, proofMedia: true, project: { select: { reference: true } } } });
    return rows.map((d) => ({ ...d, proofUrl: d.proofMedia ? this.storage.publicUrl(d.proofMedia.key) : null, receiptNumber: d.receipt ? `RC-${d.receipt.issuedAt.getFullYear()}-${String(d.receipt.seq).padStart(6, '0')}` : null }));
  }

  /** Tableau de suivi (PRD §11.4) : totaux par statut, devise, projet et mois. */
  @Get('summary')
  async summary() {
    const [byStatus, byProject, rows] = await Promise.all([
      this.prisma.donation.groupBy({ by: ['status', 'currency'], _sum: { amount: true }, _count: true }),
      this.prisma.donation.groupBy({ by: ['projectId', 'currency'], where: { status: 'CONFIRMED' }, _sum: { amount: true } }),
      this.prisma.donation.findMany({ where: { status: 'CONFIRMED' }, select: { amount: true, currency: true, donatedAt: true } }),
    ]);
    const byMonth: Record<string, number> = {};
    for (const r of rows) {
      const k = `${r.donatedAt.toISOString().slice(0, 7)} ${r.currency}`;
      byMonth[k] = (byMonth[k] ?? 0) + Number(r.amount);
    }
    return { byStatus, byProject, byMonth };
  }

  @Post(':id/confirm')
  async confirm(@Param('id') id: string, @Req() req: any) {
    const d = await this.prisma.donation.findUnique({ where: { id } });
    if (!d) throw new NotFoundException();
    if (d.status !== 'PENDING_VERIFICATION') throw new BadRequestException('Ce don a déjà été traité');
    const [updated] = await this.prisma.$transaction([
      this.prisma.donation.update({ where: { id }, data: { status: 'CONFIRMED', verifiedById: req.user.id, verifiedAt: new Date() } }),
      this.prisma.donationReceipt.create({ data: { donationId: id, issuedById: req.user.id } }),
    ]);
    return updated;
  }

  @Post(':id/reject')
  async reject(@Param('id') id: string, @Body() dto: RejectDto, @Req() req: any) {
    const d = await this.prisma.donation.findUnique({ where: { id } });
    if (!d) throw new NotFoundException();
    if (d.status !== 'PENDING_VERIFICATION') throw new BadRequestException('Ce don a déjà été traité');
    return this.prisma.donation.update({ where: { id }, data: { status: 'REJECTED', rejectionReason: dto.reason, verifiedById: req.user.id, verifiedAt: new Date() } });
  }
}
