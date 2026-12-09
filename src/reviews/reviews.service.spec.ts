import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateReviewDto } from './dto/review.dto';
import { computeOverall } from './review-score';
import { ReviewsService } from './reviews.service';

const dto: CreateReviewDto = {
  ratingTicket: 5, ratingHotel: 4, ratingFood: 3, ratingGuide: 5, ratingBehavior: 5,
  comment: 'Good guide, hotel was a bit far from the Haram.', proofPath: 'haji-guide/abc.jpg',
};

function setup(overrides: { agency?: unknown; pkg?: unknown; createError?: unknown } = {}) {
  const prisma = {
    agency: { findFirst: jest.fn().mockResolvedValue('agency' in overrides ? overrides.agency : { id: 'a1', ownerId: 'owner' }) },
    package: { findFirst: jest.fn().mockResolvedValue('pkg' in overrides ? overrides.pkg : { id: 'p1' }) },
    review: {
      create: overrides.createError ? jest.fn().mockRejectedValue(overrides.createError) : jest.fn().mockResolvedValue({ id: 'r1', status: 'PENDING' }),
    },
  };
  return { prisma, service: new ReviewsService(prisma as never) };
}

describe('ReviewsService.create', () => {
  it('creates a PENDING review with the computed overall score', async () => {
    const { prisma, service } = setup();
    await service.create('user', 'a1', dto);
    expect(prisma.review.create.mock.calls[0][0].data).toMatchObject({ agencyId: 'a1', authorId: 'user', overall: 4.4 });
  });

  it('rejects reviews for unknown or unverified agencies', async () => {
    const { service } = setup({ agency: null });
    await expect(service.create('user', 'a1', dto)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('blocks agency owners from reviewing themselves', async () => {
    const { service } = setup();
    await expect(service.create('owner', 'a1', dto)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects a package from another agency', async () => {
    const { service } = setup({ pkg: null });
    await expect(service.create('user', 'a1', { ...dto, packageId: 'p9' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('turns a duplicate review into a 409', async () => {
    const error = new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'test' });
    const { service } = setup({ createError: error });
    await expect(service.create('user', 'a1', dto)).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('computeOverall', () => {
  it('ignores a missing refund rating', () => expect(computeOverall(dto)).toBe(4.4));
  it('includes the refund rating when given', () => expect(computeOverall({ ...dto, ratingRefund: 1 })).toBe(3.8));
});
