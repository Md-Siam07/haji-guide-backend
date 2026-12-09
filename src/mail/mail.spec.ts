import { BrevoMailProvider } from './brevo-mail.provider';
import { validateEnv } from '../config/env';

describe('BrevoMailProvider', () => {
  afterEach(() => jest.restoreAllMocks());

  it('posts to the Brevo HTTPS API with the API key', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(new Response('{}', { status: 201 }));
    await new BrevoMailProvider('key-123', { name: 'Haji Guide', email: 'noreply@example.com' }).send({ to: 'a@b.com', subject: 'S', text: 'T' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect((init.headers as Record<string, string>)['api-key']).toBe('key-123');
    expect(JSON.parse(init.body as string)).toMatchObject({ to: [{ email: 'a@b.com' }], textContent: 'T' });
  });

  it('throws when Brevo rejects the request', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response('{}', { status: 401 }));
    await expect(new BrevoMailProvider('bad', { name: 'x', email: 'x@y.com' }).send({ to: 'a@b.com', subject: 'S', text: 'T' })).rejects.toThrow(/401/);
  });
});

describe('validateEnv mail rules', () => {
  const base = { DATABASE_URL: 'postgresql://x', JWT_SECRET: 'z'.repeat(32) };
  it('defaults to the console driver in development', () => {
    expect(validateEnv(base).MAIL_DRIVER).toBe('console');
  });
  it('smtp needs credentials', () => {
    expect(() => validateEnv({ ...base, MAIL_DRIVER: 'smtp', SMTP_USER: 'me@gmail.com' })).toThrow(/SMTP_PASS/);
    expect(validateEnv({ ...base, MAIL_DRIVER: 'smtp', SMTP_USER: 'me@gmail.com', SMTP_PASS: 'app-password' }).SMTP_HOST).toBe('smtp.gmail.com');
  });
  it('brevo needs an API key and a sender', () => {
    expect(() => validateEnv({ ...base, MAIL_DRIVER: 'brevo' })).toThrow(/BREVO_API_KEY/);
  });
  it('rejects unknown drivers', () => {
    expect(() => validateEnv({ ...base, MAIL_DRIVER: 'pigeon' })).toThrow(/MAIL_DRIVER/);
  });
  it('does not allow the console driver in production', () => {
    expect(() => validateEnv({ ...base, NODE_ENV: 'production', CLOUDINARY_URL: 'cloudinary://a:b@c', MAIL_DRIVER: 'console' })).toThrow(/production/);
  });
});
