import { HttpException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { AuthService } from './auth.service';

const SECRET = 'x'.repeat(32);
const EMAIL = 'haji@example.com';
const hash = (email: string, code: string) => createHmac('sha256', SECRET).update(`${email}:${code}`).digest('hex');

function setup(opts: { recent?: number; otp?: unknown; mailError?: Error } = {}) {
  const prisma = {
    otpCode: {
      count: jest.fn().mockResolvedValue(opts.recent ?? 0),
      create: jest.fn().mockResolvedValue({}),
      findFirst: jest.fn().mockResolvedValue(opts.otp ?? null),
      update: jest.fn().mockResolvedValue({}),
    },
    user: { upsert: jest.fn().mockResolvedValue({ id: 'u1', email: EMAIL, name: null, role: 'HAJI' }) },
  };
  const jwt = { signAsync: jest.fn().mockResolvedValue('token') };
  const mail = { send: opts.mailError ? jest.fn().mockRejectedValue(opts.mailError) : jest.fn().mockResolvedValue(undefined) };
  const config = { getOrThrow: () => SECRET };
  return { prisma, mail, service: new AuthService(prisma as never, jwt as never, mail as never, config as never) };
}

describe('AuthService.requestOtp', () => {
  it('stores only a hash of the code and emails the code', async () => {
    const { prisma, mail, service } = setup();
    await service.requestOtp('  Haji@Example.com ');
    const stored = prisma.otpCode.create.mock.calls[0][0].data;
    const message = mail.send.mock.calls[0][0];
    const code = /(\d{6})/.exec(message.text)![1];
    expect(message.to).toBe(EMAIL); // trimmed and lower-cased
    expect(stored.codeHash).toBe(hash(EMAIL, code));
    expect(stored.codeHash).not.toContain(code);
  });

  it('rate limits repeated requests', async () => {
    await expect(setup({ recent: 3 }).service.requestOtp(EMAIL)).rejects.toBeInstanceOf(HttpException);
  });

  it('reports a clear error when the email cannot be sent', async () => {
    const { service } = setup({ mailError: new Error('SMTP blocked') });
    await expect(service.requestOtp(EMAIL)).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

describe('AuthService.verifyOtp', () => {
  const otp = (attempts = 0) => ({ id: 'o1', codeHash: hash(EMAIL, '123456'), attempts });

  it('issues a token for the right code and consumes it', async () => {
    const { prisma, service } = setup({ otp: otp() });
    const res = await service.verifyOtp(EMAIL, '123456');
    expect(res.accessToken).toBe('token');
    expect(prisma.otpCode.update).toHaveBeenCalledWith({ where: { id: 'o1' }, data: { consumedAt: expect.any(Date) } });
  });

  it('counts a wrong attempt', async () => {
    const { prisma, service } = setup({ otp: otp() });
    await expect(service.verifyOtp(EMAIL, '000000')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.otpCode.update).toHaveBeenCalledWith({ where: { id: 'o1' }, data: { attempts: { increment: 1 } } });
  });

  it('locks a code after too many attempts, even if the code is right', async () => {
    const { service } = setup({ otp: otp(5) });
    await expect(service.verifyOtp(EMAIL, '123456')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects when no active code exists', async () => {
    await expect(setup().service.verifyOtp(EMAIL, '123456')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
