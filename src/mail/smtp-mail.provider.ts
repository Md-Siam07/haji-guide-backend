import { Injectable } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';
import { MailMessage, MailProvider, MailSender } from './mail.provider';

export interface SmtpOptions {
  host: string;
  port: number;
  user: string;
  pass: string;
}

/**
 * Sends through any SMTP server with nodemailer (Gmail by default).
 * Does NOT work on Render's free plan, which blocks outbound SMTP. Use BrevoMailProvider there.
 */
@Injectable()
export class SmtpMailProvider extends MailProvider {
  private readonly transport: Transporter;

  constructor(opts: SmtpOptions, private readonly from: MailSender) {
    super();
    this.transport = createTransport({
      host: opts.host,
      port: opts.port,
      secure: opts.port === 465,
      auth: { user: opts.user, pass: opts.pass },
      // Fail fast instead of hanging if the network blocks SMTP.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }

  async send(m: MailMessage): Promise<void> {
    await this.transport.sendMail({ from: { name: this.from.name, address: this.from.email }, to: m.to, subject: m.subject, text: m.text });
  }
}
