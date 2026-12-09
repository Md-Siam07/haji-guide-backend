import { PrismaClient } from '@prisma/client';

/** Usage: npm run admin:create -- you@example.com   (run once against the production database) */
const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Give a valid email address, e.g. you@example.com');
  await prisma.user.upsert({ where: { email }, update: { role: 'ADMIN' }, create: { email, role: 'ADMIN', name: 'Admin' } });
  console.log(`${email} is now an admin`);
}

main().finally(() => prisma.$disconnect());
