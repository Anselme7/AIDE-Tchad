import { Type } from 'class-transformer';
import { Equals, IsBoolean, IsEmail, IsEnum, IsIn, IsNumber, IsOptional, IsPositive, IsString, Length, MaxLength } from 'class-validator';
import { Domain, Locale } from '@prisma/client';

/** `website` est un champ piège (honeypot) et `startedAt` mesure le temps de remplissage : protection anti-spam. */
class AntiSpam {
  @IsOptional() @IsString() @MaxLength(200) website?: string;
  @IsOptional() @IsNumber() startedAt?: number;
}

export class ContactDto extends AntiSpam {
  @IsString() @Length(2, 120) fullName: string;
  @IsEmail() @MaxLength(200) email: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @IsString() @MaxLength(160) organization?: string;
  @IsString() @Length(3, 200) subject: string;
  @IsString() @Length(10, 5000) message: string;
  @IsBoolean() @Equals(true) consent: boolean;
  @IsEnum(Locale) locale: Locale;
}

export class PartnershipDto extends AntiSpam {
  @IsString() @Length(2, 160) organization: string;
  @IsString() @Length(2, 120) contactName: string;
  @IsEmail() @MaxLength(200) email: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsString() @MaxLength(80) orgType: string;
  @IsString() @MaxLength(120) interest: string;
  @IsString() @Length(10, 5000) message: string;
  @IsBoolean() @Equals(true) consent: boolean;
  @IsEnum(Locale) locale: Locale;
}

export class DonationDeclareDto extends AntiSpam {
  @IsOptional() @IsString() @MaxLength(160) donorName?: string;
  @IsBoolean() anonymous: boolean;
  @IsOptional() @IsString() @MaxLength(200) contact?: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() amount: number;
  @IsIn(['XAF', 'EUR', 'USD']) currency: string;
  @IsString() @MaxLength(60) method: string;
  @IsString() donatedAt: string;
  @IsOptional() @IsString() @MaxLength(120) reference?: string;
  @IsOptional() @IsString() projectId?: string;
  @IsOptional() @IsEnum(Domain) domain?: Domain;
  @IsOptional() @IsString() proofMediaId?: string;
  @IsBoolean() @Equals(true) consent: boolean;
}

export class OnlineDonationDto {
  @IsOptional() @IsString() @MaxLength(160) donorName?: string;
  @IsBoolean() anonymous: boolean;
  @IsOptional() @IsEmail() contact?: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() amount: number;
  @IsIn(['XAF', 'EUR', 'USD']) currency: string;
  @IsOptional() @IsString() projectId?: string;
  @IsOptional() @IsEnum(Domain) domain?: Domain;
  @IsBoolean() @Equals(true) consent: boolean;
  @IsEnum(Locale) locale: Locale;
}
