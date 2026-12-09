import { Injectable, Logger } from '@nestjs/common';
import { MailMessage, MailProvider } from './mail.provider';

/** Development: prints the email in the API log instead of sending it. */
@Injectable()
export class ConsoleMailProvider extends MailProvider {
  private readonly logger = new Logger('Mail');
  async send(m: MailMessage): Promise<void> {
    this.logger.log(`To ${m.to} | ${m.subject}\n${m.text}`);
  }
}
