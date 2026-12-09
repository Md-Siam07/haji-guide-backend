export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface MailSender {
  name: string;
  email: string;
}

/** Port for sending email. Pick the implementation with the MAIL_DRIVER env var. */
export abstract class MailProvider {
  abstract send(message: MailMessage): Promise<void>;
}
