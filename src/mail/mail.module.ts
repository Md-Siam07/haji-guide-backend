import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BrevoMailProvider } from './brevo-mail.provider';
import { ConsoleMailProvider } from './console-mail.provider';
import { MailProvider } from './mail.provider';
import { SmtpMailProvider } from './smtp-mail.provider';

@Module({
  providers: [
    {
      provide: MailProvider,
      inject: [ConfigService],
      useFactory: (c: ConfigService): MailProvider => {
        const from = {
          name: c.get<string>('MAIL_FROM_NAME', 'Haji Guide'),
          email: c.get<string>('MAIL_FROM_EMAIL') ?? c.get<string>('SMTP_USER', ''),
        };
        switch (c.get<string>('MAIL_DRIVER', 'console')) {
          case 'smtp':
            return new SmtpMailProvider(
              { host: c.get<string>('SMTP_HOST', 'smtp.gmail.com'), port: Number(c.get('SMTP_PORT', 465)), user: c.getOrThrow('SMTP_USER'), pass: c.getOrThrow('SMTP_PASS') },
              from,
            );
          case 'brevo':
            return new BrevoMailProvider(c.getOrThrow<string>('BREVO_API_KEY'), from);
          default:
            return new ConsoleMailProvider();
        }
      },
    },
  ],
  exports: [MailProvider],
})
export class MailModule {}
