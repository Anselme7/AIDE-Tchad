import { Body, Controller, Get, NotFoundException, Param, Patch, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { MessageStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { SessionGuard } from '../common/session.guard';
import { Roles, RolesGuard } from '../common/roles.guard';
import { AuditInterceptor } from '../common/audit.interceptor';

class UpdateInboxDto {
  @IsOptional() @IsEnum(MessageStatus) status?: MessageStatus; // nouveau, en cours, répondu, archivé
  @IsOptional() @IsString() assignedToId?: string;
  @IsOptional() @IsString() @MaxLength(5000) notes?: string;
}

@Controller('admin/inbox')
@UseGuards(SessionGuard, RolesGuard)
@Roles('CONTENT_ADMIN')
@UseInterceptors(AuditInterceptor)
export class InboxController {
  constructor(private prisma: PrismaService) {}

  @Get('messages')
  messages(@Query('status') status?: string) {
    return this.prisma.contactMessage.findMany({
      where: status && status in MessageStatus ? { status: status as MessageStatus } : undefined,
      orderBy: { createdAt: 'desc' }, take: 300, include: { assignedTo: { select: { id: true, name: true } } },
    });
  }

  @Patch('messages/:id')
  async updateMessage(@Param('id') id: string, @Body() dto: UpdateInboxDto) {
    if (!(await this.prisma.contactMessage.findUnique({ where: { id }, select: { id: true } }))) throw new NotFoundException();
    return this.prisma.contactMessage.update({ where: { id }, data: { status: dto.status, assignedToId: dto.assignedToId || undefined, notes: dto.notes } });
  }

  @Get('partnerships')
  partnerships() {
    return this.prisma.partnershipRequest.findMany({ orderBy: { createdAt: 'desc' }, take: 300 });
  }

  @Patch('partnerships/:id')
  async updatePartnership(@Param('id') id: string, @Body() dto: UpdateInboxDto) {
    if (!(await this.prisma.partnershipRequest.findUnique({ where: { id }, select: { id: true } }))) throw new NotFoundException();
    return this.prisma.partnershipRequest.update({ where: { id }, data: { status: dto.status, notes: dto.notes } });
  }
}
