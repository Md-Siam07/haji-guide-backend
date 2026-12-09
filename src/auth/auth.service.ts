import { HttpException, HttpStatus, Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { MailProvider } from '../mail/mail.provider';
import { PrismaService } from '../prisma/prisma.service';

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 3;
const MAX_VERIFY_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailProvider,
    private readonly config: ConfigService,
  ) {}

  async requestOtp(rawEmail: string) {
    const email = this.normalize(rawEmail);
    const recent = await this.prisma.otpCode.count({
      where: { email, createdAt: { gte: new Date(Date.now() - OTP_WINDOW_MS) } },
    });
    if (recent >= MAX_REQUESTS_PER_WINDOW) {
      throw new HttpException('Too many code requests. Try again in a few minutes.', HttpStatus.TOO_MANY_REQUESTS);
    }
    const code = randomInt(100000, 1000000).toString();
    await this.prisma.otpCode.create({
      data: { email, codeHash: this.hash(email, code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
    });
    try {
      await this.mail.send({
        to: email,
        subject: 'Haji Guide verification code | হাজী গাইড ভেরিফিকেশন কোড',
        text:
          `Your verification code is ${code}. It expires in 5 minutes.\n` +
          `আপনার ভেরিফিকেশন কোড: ${code}। কোডটি ৫ মিনিট পর্যন্ত কার্যকর।\n\n` +
          `If you did not request this, you can ignore this email.`,
      });
    } catch (e) {
      this.logger.error(`Could not send OTP email: ${(e as Error).message}`);
      throw new ServiceUnavailableException('We could not send the email. Please try again in a moment.');
    }
    return { sent: true };
  }

  async verifyOtp(rawEmail: string, code: string) {
    const email = this.normalize(rawEmail);
    const otp = await this.prisma.otpCode.findFirst({
      where: { email, consumedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp || otp.attempts >= MAX_VERIFY_ATTEMPTS) {
      throw new UnauthorizedException('Invalid or expired code');
    }
    if (!this.matches(otp.codeHash, this.hash(email, code))) {
      await this.prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      throw new UnauthorizedException('Invalid or expired code');
    }
    await this.prisma.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });
    const user = await this.prisma.user.upsert({ where: { email }, update: {}, create: { email } });
    const accessToken = await this.jwt.signAsync({ sub: user.id });
    return { accessToken, user: { id: user.id, email: user.email, name: user.name, role: user.role } };
  }

  private normalize(email: string): string {
    return email.trim().toLowerCase();
  }

  private hash(email: string, code: string): string {
    return createHmac('sha256', this.config.getOrThrow<string>('JWT_SECRET')).update(`${email}:${code}`).digest('hex');
  }

  private matches(a: string, b: string): boolean {
    const [x, y] = [Buffer.from(a), Buffer.from(b)];
    return x.length === y.length && timingSafeEqual(x, y);
  }
}
