import { Injectable } from '@nestjs/common';
import { MailMessage, MailProvider, MailSender } from './mail.provider';

/**
 * Sends through Brevo's HTTPS API (port 443), so it works on hosts that block SMTP, such as Render's free plan.
 * The sender address must be verified in the Brevo dashboard.
 */
@Injectable()
export class BrevoMailProvider extends MailProvider {
  constructor(private readonly apiKey: string, private readonly from: MailSender) {
    super();
  }

  async send(m: MailMessage): Promise<void> {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': this.apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: this.from, to: [{ email: m.to }], subject: m.subject, textContent: m.text }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Brevo responded with HTTP ${res.status}`);
  }
}
