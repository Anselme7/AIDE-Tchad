import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Post, Query, Req, UploadedFile, UseInterceptors, ServiceUnavailableException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { Domain, Locale, ProjectStatus } from '@prisma/client';
import { PublicService } from './public.service';
import { ContactDto, DonationDeclareDto, OnlineDonationDto, PartnershipDto } from './dto';
import { PaymentsService } from '../payments/payments.service';

const loc = (l?: string): Locale => (l === 'en' || l === 'ar' ? l : 'fr');
const FORM_LIMIT = { default: { limit: 5, ttl: 60_000 } };

@Controller('public')
export class PublicController {
  constructor(private s: PublicService, private payments: PaymentsService) {}

  @Get('news') news(@Query('locale') l?: string, @Query('page') p?: string) { return this.s.news(loc(l), Math.max(1, Number(p) || 1)); }
  @Get('news/:slug') async newsOne(@Param('slug') slug: string, @Query('locale') l?: string) { return (await this.s.newsBySlug(slug, loc(l))) ?? this.nf(); }

  @Get('projects') projects(@Query('locale') l?: string, @Query('status') st?: string, @Query('domain') d?: string) {
    return this.s.projects(loc(l), st && st in ProjectStatus ? (st as ProjectStatus) : undefined, d && d in Domain ? (d as Domain) : undefined);
  }
  @Get('projects/:slug') async projectOne(@Param('slug') slug: string, @Query('locale') l?: string) { return (await this.s.projectBySlug(slug, loc(l))) ?? this.nf(); }

  @Get('partners') partners(@Query('locale') l?: string) { return this.s.partners(loc(l)); }
  @Get('documents') documents(@Query('locale') l?: string) { return this.s.documents(loc(l)); }
  @Get('pages/:key') async page(@Param('key') key: string, @Query('locale') l?: string) { return (await this.s.page(key, loc(l))) ?? this.nf(); }
  @Get('settings') settings() { return this.s.settings(); }
  @Get('stats') stats() { return this.s.stats(); }

  @Post('contact') @Throttle(FORM_LIMIT) contact(@Body() dto: ContactDto, @Req() req: any) { return this.s.contact(dto, req.ip); }
  @Post('partnership') @Throttle(FORM_LIMIT) partnership(@Body() dto: PartnershipDto) { return this.s.partnership(dto); }

  @Post('donations/declare') @Throttle(FORM_LIMIT) declare(@Body() dto: DonationDeclareDto) { return this.s.declareDonation(dto); }

  @Post('donations/proof')
  @Throttle(FORM_LIMIT)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  proof(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Fichier manquant');
    return this.s.uploadProof(file);
  }

  @Post('donations/online')
  @Throttle(FORM_LIMIT)
  async online(@Body() dto: OnlineDonationDto) {
    if (!this.payments.enabled()) throw new ServiceUnavailableException('PAYMENT_NOT_CONFIGURED');
    return this.payments.startOnlineDonation(dto);
  }

  private nf(): never { throw new NotFoundException(); }
}
