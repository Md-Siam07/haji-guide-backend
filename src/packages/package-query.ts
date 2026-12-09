import { AgencyStatus, PackageStatus, Prisma } from '@prisma/client';
import { PackageQueryDto, PackageSort } from './dto/package.dto';

/**
 * Pure functions that translate public search filters into Prisma queries.
 * Kept free of I/O so every filter rule can be unit tested.
 */
export function buildPackageWhere(q: Partial<PackageQueryDto>, now: Date = new Date()): Prisma.PackageWhereInput {
  const and: Prisma.PackageWhereInput[] = [];

  if (q.month) {
    const year = q.year ?? (q.month < now.getUTCMonth() + 1 ? now.getUTCFullYear() + 1 : now.getUTCFullYear());
    and.push({ departureDate: { gte: new Date(Date.UTC(year, q.month - 1, 1)), lt: new Date(Date.UTC(year, q.month, 1)) } });
  }
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    and.push({ priceBdt: { ...(q.minPrice !== undefined && { gte: q.minPrice }), ...(q.maxPrice !== undefined && { lte: q.maxPrice }) } });
  }

  return {
    // Only published packages of verified agencies, still in the future, are ever public.
    status: PackageStatus.PUBLISHED,
    departureDate: { gte: now },
    agency: {
      status: AgencyStatus.VERIFIED,
      ...(q.minRating !== undefined && { ratingAvg: { gte: q.minRating } }),
    },
    ...(q.type && { type: q.type }),
    ...(q.departureCity && { departureCity: { equals: q.departureCity, mode: 'insensitive' } }),
    ...(q.airline && { airline: { contains: q.airline, mode: 'insensitive' } }),
    ...(q.flightType && { flightType: q.flightType }),
    ...(q.maxMakkahDistance !== undefined && { makkahDistanceM: { lte: q.maxMakkahDistance } }),
    ...(q.maxMadinahDistance !== undefined && { madinahDistanceM: { lte: q.maxMadinahDistance } }),
    ...(q.mealsIncluded !== undefined && { mealsIncluded: q.mealsIncluded }),
    ...(q.maxRoomSharing !== undefined && { roomSharing: { lte: q.maxRoomSharing } }),
    ...(q.womenOnly !== undefined && { womenOnly: q.womenOnly }),
    ...(q.familyFriendly !== undefined && { familyFriendly: q.familyFriendly }),
    ...(q.wheelchairFriendly !== undefined && { wheelchairFriendly: q.wheelchairFriendly }),
    ...(q.elderlyFriendly !== undefined && { elderlyFriendly: q.elderlyFriendly }),
    ...(and.length && { AND: and }),
  };
}

export function buildPackageOrderBy(sort: PackageSort = 'date_asc'): Prisma.PackageOrderByWithRelationInput[] {
  switch (sort) {
    case 'price_asc': return [{ priceBdt: 'asc' }];
    case 'price_desc': return [{ priceBdt: 'desc' }];
    case 'makkah_distance_asc': return [{ makkahDistanceM: 'asc' }, { priceBdt: 'asc' }];
    case 'rating_desc': return [{ agency: { ratingAvg: 'desc' } }, { priceBdt: 'asc' }];
    default: return [{ departureDate: 'asc' }];
  }
}

/** Whole calendar days from departure to return, counting both ends. */
export function durationDays(departure: Date, ret: Date): number {
  return Math.round((ret.getTime() - departure.getTime()) / 86_400_000) + 1;
}
