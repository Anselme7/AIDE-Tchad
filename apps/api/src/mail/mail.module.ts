import { Global, Injectable, Logger, Module } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger('Mail');
  private transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? 'localhost',
    port: Number(process.env.SMTP_PORT ?? 1025),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });

  /** Retourne true si le courriel est parti. N'élève jamais d'exception : l'enregistrement en base prime. */
  async send(to: string, subject: string, text: string, replyTo?: string): Promise<boolean> {
    try {
      await this.transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, text, replyTo });
      return true;
    } catch (e) {
      this.logger.error(`Envoi à ${to} impossible : ${(e as Error).message}`);
      return false;
    }
  }
}

@Global()
@Module({ providers: [MailService], exports: [MailService] })
export class MailModule {}
