import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { AuditService } from './audit.service';

/** Journalise toute opération d'écriture réussie du panneau d'administration. */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private audit: AuditService) {}
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next.handle();
    return next.handle().pipe(
      tap(() =>
        this.audit.log({
          userId: req.user?.id,
          action: `${req.method} ${String(req.route?.path ?? req.path)}`,
          entityType: req.params?.type,
          entityId: req.params?.id,
          ip: req.ip,
        }),
      ),
    );
  }
}
