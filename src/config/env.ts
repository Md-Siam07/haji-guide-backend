export interface Env {
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  PORT: number;
  CORS_ORIGIN?: string;
  UPLOAD_DIR: string;
  CLOUDINARY_URL?: string;
  MAIL_DRIVER: 'console' | 'smtp' | 'brevo';
  MAIL_FROM_NAME: string;
  MAIL_FROM_EMAIL?: string;
  SMTP_HOST: string;
  SMTP_PORT: number;
  SMTP_USER?: string;
  SMTP_PASS?: string;
  BREVO_API_KEY?: string;
}

/** Fails fast at boot if required configuration is missing or weak. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const missing = ['DATABASE_URL', 'JWT_SECRET'].filter((k) => !raw[k]);
  if (missing.length) throw new Error(`Missing env vars: ${missing.join(', ')}`);
  if (String(raw.JWT_SECRET).length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters');
  }
  if (raw.NODE_ENV === 'production' && !raw.CLOUDINARY_URL) {
    throw new Error('CLOUDINARY_URL is required in production (uploads must not use local disk)');
  }
  const driver = String(raw.MAIL_DRIVER ?? 'console');
  if (!['console', 'smtp', 'brevo'].includes(driver)) throw new Error('MAIL_DRIVER must be console, smtp or brevo');
  if (driver === 'smtp' && (!raw.SMTP_USER || !raw.SMTP_PASS)) {
    throw new Error('MAIL_DRIVER=smtp needs SMTP_USER and SMTP_PASS (for Gmail, use an App Password)');
  }
  if (driver === 'brevo' && (!raw.BREVO_API_KEY || !raw.MAIL_FROM_EMAIL)) {
    throw new Error('MAIL_DRIVER=brevo needs BREVO_API_KEY and MAIL_FROM_EMAIL');
  }
  if (raw.NODE_ENV === 'production' && driver === 'console') {
    throw new Error('MAIL_DRIVER=console is not allowed in production: users would never receive their code');
  }
  return {
    DATABASE_URL: String(raw.DATABASE_URL),
    JWT_SECRET: String(raw.JWT_SECRET),
    JWT_EXPIRES_IN: String(raw.JWT_EXPIRES_IN ?? '7d'),
    PORT: Number(raw.PORT ?? 3001),
    CORS_ORIGIN: raw.CORS_ORIGIN ? String(raw.CORS_ORIGIN) : undefined,
    UPLOAD_DIR: String(raw.UPLOAD_DIR ?? './uploads'),
    CLOUDINARY_URL: raw.CLOUDINARY_URL ? String(raw.CLOUDINARY_URL) : undefined,
    MAIL_DRIVER: driver as Env['MAIL_DRIVER'],
    MAIL_FROM_NAME: String(raw.MAIL_FROM_NAME ?? 'Haji Guide'),
    MAIL_FROM_EMAIL: raw.MAIL_FROM_EMAIL ? String(raw.MAIL_FROM_EMAIL) : undefined,
    SMTP_HOST: String(raw.SMTP_HOST ?? 'smtp.gmail.com'),
    SMTP_PORT: Number(raw.SMTP_PORT ?? 465),
    SMTP_USER: raw.SMTP_USER ? String(raw.SMTP_USER) : undefined,
    SMTP_PASS: raw.SMTP_PASS ? String(raw.SMTP_PASS) : undefined,
    BREVO_API_KEY: raw.BREVO_API_KEY ? String(raw.BREVO_API_KEY) : undefined,
  };
}
