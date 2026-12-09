import { PackageType, PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000);

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@example.test').toLowerCase();
  await prisma.user.upsert({ where: { email: adminEmail }, update: { role: Role.ADMIN }, create: { email: adminEmail, name: 'Admin', role: Role.ADMIN } });

  const demo = [
    { email: 'owner1@example.test', phone: '01711000001', name: 'Al-Haramain Tours', license: 'HAJ-DEMO-001', city: 'Dhaka', rating: 4.4, reviews: 12 },
    { email: 'owner2@example.test', phone: '01711000002', name: 'Noor Safar Travels', license: 'HAJ-DEMO-002', city: 'Chattogram', rating: 3.8, reviews: 5 },
  ];

  for (const d of demo) {
    const owner = await prisma.user.upsert({ where: { email: d.email }, update: {}, create: { email: d.email, name: d.name, role: Role.AGENCY } });
    const agency = await prisma.agency.upsert({
      where: { ownerId: owner.id },
      update: {},
      create: {
        ownerId: owner.id, name: d.name, licenseNumber: d.license, haabMember: true, city: d.city, phone: d.phone,
        address: `Demo address, ${d.city}`, description: 'Demo agency for local development.', foundedYear: 2008,
        totalKafilaCount: 24, totalHajisServed: 1800, status: 'VERIFIED', verifiedAt: new Date(),
        ratingAvg: d.rating, reviewCount: d.reviews,
      },
    });
    if ((await prisma.package.count({ where: { agencyId: agency.id } })) > 0) continue;
    for (const [i, makkah] of [350, 1200].entries()) {
      const departure = inDays(60 + i * 30);
      await prisma.package.create({
        data: {
          agencyId: agency.id, title: `${d.name} Umrah ${i === 0 ? 'Standard' : 'Economy'}`, type: PackageType.UMRAH, status: 'PUBLISHED',
          priceBdt: i === 0 ? 235_000 : 185_000, departureDate: departure, returnDate: new Date(departure.getTime() + 14 * 86_400_000),
          durationDays: 15, departureCity: d.city === 'Dhaka' ? 'Dhaka' : 'Chattogram', airline: 'Saudia', flightType: i === 0 ? 'DIRECT' : 'TRANSIT',
          baggageKg: 30, makkahHotel: 'Demo Makkah Hotel', makkahDistanceM: makkah, madinahHotel: 'Demo Madinah Hotel',
          madinahDistanceM: makkah / 2, mealsIncluded: true, foodType: 'Bangladeshi buffet', roomSharing: i === 0 ? 4 : 6,
          groupSize: 40, guideCount: 3, womenOnly: false, familyFriendly: true, wheelchairFriendly: false, elderlyFriendly: i === 0,
          inclusions: ['Visa', 'Return air ticket', 'Hotel', 'Ziyarat in Makkah and Madinah'], exclusions: ['Personal expenses', 'Extra baggage'],
        },
      });
    }
  }
}

main().finally(() => prisma.$disconnect());
