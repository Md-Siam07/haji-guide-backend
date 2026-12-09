import { Test } from '@nestjs/testing';
import { PrismaService } from './prisma/prisma.service';

describe('AppModule wiring', () => {
  it('resolves the whole dependency graph', async () => {
    process.env.DATABASE_URL = 'postgresql://x:x@localhost:5432/x';
    process.env.JWT_SECRET = 'y'.repeat(32);
    const { AppModule } = await import('./app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService).useValue({})
      .compile();
    const app = moduleRef.createNestApplication();
    await app.init();
    await app.close();
  });
});
