import { Body, ConflictException, Controller, Get, NotFoundException, Param, Patch, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import * as argon2 from 'argon2';
import { RoleName } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { SessionGuard } from '../common/session.guard';
import { Roles, RolesGuard } from '../common/roles.guard';
import { AuditInterceptor } from '../common/audit.interceptor';

class CreateUserDto {
  @IsEmail() email: string;
  @IsString() @MinLength(2) name: string;
  @IsEnum(RoleName) role: RoleName;
  @IsString() @MinLength(12) password: string;
}
class UpdateUserDto {
  @IsOptional() @IsBoolean() active?: boolean;
  @IsOptional() @IsEnum(RoleName) role?: RoleName;
  @IsOptional() @IsBoolean() reset2fa?: boolean;
}

@Controller('admin/users')
@UseGuards(SessionGuard, RolesGuard)
@Roles('SUPER_ADMIN')
@UseInterceptors(AuditInterceptor)
export class UsersController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.user.findMany({ select: { id: true, email: true, name: true, active: true, totpEnabled: true, lastLoginAt: true, role: { select: { name: true } } }, orderBy: { createdAt: 'asc' } });
  }

  @Post()
  async create(@Body() dto: CreateUserDto) {
    if (await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } })) throw new ConflictException('E-mail déjà utilisé');
    const role = await this.prisma.role.findUniqueOrThrow({ where: { name: dto.role } });
    const u = await this.prisma.user.create({ data: { email: dto.email.toLowerCase(), name: dto.name, roleId: role.id, passwordHash: await argon2.hash(dto.password) } });
    return { id: u.id };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    if (!(await this.prisma.user.findUnique({ where: { id }, select: { id: true } }))) throw new NotFoundException();
    const data: any = { active: dto.active };
    if (dto.role) data.roleId = (await this.prisma.role.findUniqueOrThrow({ where: { name: dto.role } })).id;
    if (dto.reset2fa) Object.assign(data, { totpEnabled: false, totpSecret: null });
    if (dto.active === false) await this.prisma.session.deleteMany({ where: { userId: id } });
    await this.prisma.user.update({ where: { id }, data });
    return { ok: true };
  }
}
