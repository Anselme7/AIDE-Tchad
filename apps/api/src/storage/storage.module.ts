import { BadRequestException, Global, Injectable, Module } from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.module';

const ALLOWED: Record<string, { ext: string; magic: number[][] }> = {
  'image/jpeg': { ext: 'jpg', magic: [[0xff, 0xd8, 0xff]] },
  'image/png': { ext: 'png', magic: [[0x89, 0x50, 0x4e, 0x47]] },
  'image/webp': { ext: 'webp', magic: [[0x52, 0x49, 0x46, 0x46]] },
  'application/pdf': { ext: 'pdf', magic: [[0x25, 0x50, 0x44, 0x46]] },
};

@Injectable()
export class StorageService {
  private s3 = new S3Client({
    region: process.env.S3_REGION ?? 'us-east-1',
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: !!process.env.S3_ENDPOINT,
    credentials: process.env.S3_ACCESS_KEY ? { accessKeyId: process.env.S3_ACCESS_KEY, secretAccessKey: process.env.S3_SECRET_KEY! } : undefined,
  });
  constructor(private prisma: PrismaService) {}

  publicUrl(key: string) {
    return `${process.env.S3_PUBLIC_URL}/${key}`;
  }

  /** Valide le type déclaré ET la signature réelle du fichier avant stockage. */
  async upload(file: Express.Multer.File, maxBytes: number, userId?: string, folder = 'media') {
    const rule = ALLOWED[file.mimetype];
    if (!rule) throw new BadRequestException('Type de fichier non autorisé');
    if (file.size > maxBytes) throw new BadRequestException('Fichier trop volumineux');
    if (!rule.magic.some((m) => m.every((b, i) => file.buffer[i] === b))) throw new BadRequestException('Contenu du fichier invalide');
    const key = `${folder}/${new Date().getFullYear()}/${randomBytes(12).toString('hex')}.${rule.ext}`;
    await this.s3.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: file.buffer, ContentType: file.mimetype, CacheControl: 'public, max-age=31536000, immutable' }));
    const media = await this.prisma.media.create({ data: { key, mimeType: file.mimetype, size: file.size, uploadedById: userId } });
    return { ...media, url: this.publicUrl(key) };
  }
}

@Global()
@Module({ providers: [StorageService], exports: [StorageService] })
export class StorageModule {}
