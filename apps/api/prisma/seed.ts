import { PrismaClient, RoleName } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  for (const name of Object.values(RoleName)) {
    await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
  }

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const role = await prisma.role.findUniqueOrThrow({ where: { name: 'SUPER_ADMIN' } });
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name: 'Administrateur principal', passwordHash: await argon2.hash(password), roleId: role.id },
    });
  }

  for (const key of ['activites', 'evenements', 'communiques', 'partenariats']) {
    await prisma.newsCategory.upsert({ where: { key }, update: {}, create: { key } });
  }
  for (const key of ['home', 'about', 'mission', 'privacy']) {
    await prisma.page.upsert({ where: { key }, update: {}, create: { key } });
  }

  const settings: [string, unknown, boolean][] = [
    ['contact_email', 'contact@aide-tchad.org', true],
    ['whatsapp', '+235 66 81 94 91', true],
    ['address', 'Sarh, quartier Tatala I, Tchad', true],
    ['notify_email', process.env.NOTIFY_EMAIL ?? 'contact@aide-tchad.org', false],
    ['publish_donation_totals', false, false],
  ];
  for (const [key, value, isPublic] of settings) {
    await prisma.setting.upsert({ where: { key }, update: {}, create: { key, value: value as any, isPublic } });
  }
  console.log('Seed terminé.');
}

main().finally(() => prisma.$disconnect());
