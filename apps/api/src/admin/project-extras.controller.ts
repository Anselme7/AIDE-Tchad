import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Put, UseGuards, UseInterceptors } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsDateString, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.module';
import { SessionGuard } from '../common/session.guard';
import { Roles, RolesGuard } from '../common/roles.guard';
import { AuditInterceptor } from '../common/audit.interceptor';

class IndicatorDto {
  @IsString() @MaxLength(200) label: string;
  @IsOptional() @IsString() @MaxLength(40) unit?: string;
  @IsOptional() @Type(() => Number) @IsNumber() target?: number;
  @IsOptional() @Type(() => Number) @IsNumber() value?: number;
  @IsOptional() @IsBoolean() validated?: boolean; // seuls les indicateurs validés sont publics
}
class ActivityDto {
  @IsString() @MaxLength(250) title: string;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() endDate?: string;
  @IsOptional() @IsBoolean() done?: boolean;
}
class PartnerIdsDto { @IsArray() @IsString({ each: true }) partnerIds: string[] }

@Controller('admin')
@UseGuards(SessionGuard, RolesGuard)
@Roles('CONTENT_ADMIN')
@UseInterceptors(AuditInterceptor)
export class ProjectExtrasController {
  constructor(private prisma: PrismaService) {}

  @Post('projects/:id/indicators')
  addIndicator(@Param('id') projectId: string, @Body() dto: IndicatorDto) {
    return this.prisma.projectIndicator.create({ data: { projectId, ...dto, validatedAt: dto.validated ? new Date() : null } });
  }

  @Patch('indicators/:id')
  async updateIndicator(@Param('id') id: string, @Body() dto: Partial<IndicatorDto>) {
    if (!(await this.prisma.projectIndicator.findUnique({ where: { id }, select: { id: true } }))) throw new NotFoundException();
    return this.prisma.projectIndicator.update({ where: { id }, data: { ...dto, validatedAt: dto.validated === undefined ? undefined : dto.validated ? new Date() : null } });
  }

  @Delete('indicators/:id')
  async removeIndicator(@Param('id') id: string) {
    await this.prisma.projectIndicator.delete({ where: { id } });
    return { ok: true };
  }

  @Post('projects/:id/activities')
  addActivity(@Param('id') projectId: string, @Body() dto: ActivityDto) {
    return this.prisma.projectActivity.create({
      data: { projectId, title: dto.title, done: dto.done ?? false, startDate: dto.startDate ? new Date(dto.startDate) : null, endDate: dto.endDate ? new Date(dto.endDate) : null },
    });
  }

  @Delete('activities/:id')
  async removeActivity(@Param('id') id: string) {
    await this.prisma.projectActivity.delete({ where: { id } });
    return { ok: true };
  }

  @Put('projects/:id/partners')
  async setPartners(@Param('id') projectId: string, @Body() dto: PartnerIdsDto) {
    await this.prisma.$transaction([
      this.prisma.projectPartner.deleteMany({ where: { projectId } }),
      this.prisma.projectPartner.createMany({ data: dto.partnerIds.map((partnerId) => ({ projectId, partnerId })) }),
    ]);
    return { ok: true };
  }

  @Get('categories')
  categories() {
    return this.prisma.newsCategory.findMany({ orderBy: { key: 'asc' } });
  }
}
