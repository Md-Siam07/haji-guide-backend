import { buildPackageOrderBy, buildPackageWhere, durationDays } from './package-query';

const NOW = new Date('2026-12-08T00:00:00Z');

describe('buildPackageWhere', () => {
  it('always limits to published, future packages of verified agencies', () => {
    const where = buildPackageWhere({}, NOW);
    expect(where.status).toBe('PUBLISHED');
    expect(where.departureDate).toEqual({ gte: NOW });
    expect(where.agency).toEqual({ status: 'VERIFIED' });
  });

  it('maps numeric and boolean filters', () => {
    const where = buildPackageWhere(
      { maxMakkahDistance: 500, maxRoomSharing: 4, mealsIncluded: true, womenOnly: false, minRating: 4 }, NOW,
    );
    expect(where.makkahDistanceM).toEqual({ lte: 500 });
    expect(where.roomSharing).toEqual({ lte: 4 });
    expect(where.mealsIncluded).toBe(true);
    expect(where.womenOnly).toBe(false); // an explicit "false" is a real filter, not "unset"
    expect(where.agency).toEqual({ status: 'VERIFIED', ratingAvg: { gte: 4 } });
  });

  it('builds a price range with only the bounds given', () => {
    expect(buildPackageWhere({ maxPrice: 400000 }, NOW).AND).toEqual([{ priceBdt: { lte: 400000 } }]);
  });

  it('uses the next occurrence of a month that already passed this year', () => {
    const where = buildPackageWhere({ month: 3 }, NOW);
    expect(where.AND).toEqual([{ departureDate: { gte: new Date('2027-03-01T00:00:00Z'), lt: new Date('2027-04-01T00:00:00Z') } }]);
  });

  it('respects an explicit year', () => {
    const where = buildPackageWhere({ month: 12, year: 2026 }, NOW);
    expect(where.AND).toEqual([{ departureDate: { gte: new Date('2026-12-01T00:00:00Z'), lt: new Date('2027-01-01T00:00:00Z') } }]);
  });
});

describe('buildPackageOrderBy', () => {
  it('defaults to earliest departure', () => expect(buildPackageOrderBy()).toEqual([{ departureDate: 'asc' }]));
  it('sorts by hotel distance then price', () =>
    expect(buildPackageOrderBy('makkah_distance_asc')).toEqual([{ makkahDistanceM: 'asc' }, { priceBdt: 'asc' }]));
});

describe('durationDays', () => {
  it('counts both the first and last day', () =>
    expect(durationDays(new Date('2027-03-01T00:00:00Z'), new Date('2027-03-15T00:00:00Z'))).toBe(15));
});
