import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.module';

@Injectable()
export class AuditService {
  private readonly logger = new Logger('Audit');
  constructor(private prisma: PrismaService) {}

  /** Journal des opérations (PRD §8.2). Ne doit jamais faire échouer l'opération principale. */
  async log(p: { userId?: string | null; action: string; entityType?: string; entityId?: string; meta?: unknown; ip?: string }) {
    try {
      await this.prisma.auditLog.create({
        data: { userId: p.userId ?? null, action: p.action, entityType: p.entityType, entityId: p.entityId, meta: (p.meta ?? undefined) as any, ip: p.ip },
      });
    } catch (e) {
      this.logger.error(`Échec d'écriture du journal : ${(e as Error).message}`);
    }
  }
}
