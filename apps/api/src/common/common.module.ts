import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { SessionGuard } from './session.guard';
import { RolesGuard } from './roles.guard';

@Global()
@Module({ providers: [AuditService, SessionGuard, RolesGuard], exports: [AuditService, SessionGuard, RolesGuard] })
export class CommonModule {}
