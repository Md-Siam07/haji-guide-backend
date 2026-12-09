import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AgencyStatus, ReviewStatus } from '@prisma/client';
import { isUniqueViolation } from '../common/prisma-errors';
import { Page, PaginationDto, skipTake } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto, ModerateReviewDto } from './dto/review.dto';
import { computeOverall } from './review-score';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Reviews start as PENDING; an admin checks the proof of travel before they count. */
  async create(authorId: string, agencyId: string, dto: CreateReviewDto) {
    const agency = await this.prisma.agency.findFirst({ where: { id: agencyId, status: AgencyStatus.VERIFIED } });
    if (!agency) throw new NotFoundException('Agency not found');
    if (agency.ownerId === authorId) throw new ForbiddenException('You cannot review your own agency');

    if (dto.packageId) {
      const pkg = await this.prisma.package.findFirst({ where: { id: dto.packageId, agencyId }, select: { id: true } });
      if (!pkg) throw new BadRequestException('Package does not belong to this agency');
    }
    try {
      return await this.prisma.review.create({
        data: { ...dto, agencyId, authorId, overall: computeOverall(dto) },
        select: { id: true, status: true, overall: true, createdAt: true },
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('You have already reviewed this agency');
      throw e;
    }
  }

  async listApproved(agencyId: string, p: PaginationDto): Promise<Page<unknown>> {
    const where = { agencyId, status: ReviewStatus.APPROVED };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where, orderBy: { createdAt: 'desc' }, ...skipTake(p),
        select: {
          id: true, overall: true, ratingTicket: true, ratingHotel: true, ratingFood: true, ratingGuide: true,
          ratingBehavior: true, ratingRefund: true, comment: true, createdAt: true, author: { select: { name: true } },
        },
      }),
      this.prisma.review.count({ where }),
    ]);
    const items = rows.map(({ author, ...r }) => ({ ...r, authorName: author.name }));
    return { items, total, page: p.page, pageSize: p.pageSize };
  }

  // ---- admin ----
  adminList(status?: ReviewStatus) {
    return this.prisma.review.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'asc' },
      include: { agency: { select: { id: true, name: true } }, author: { select: { email: true, name: true } } },
    });
  }

  async moderate(id: string, dto: ModerateReviewDto) {
    const review = await this.prisma.review.findUnique({ where: { id }, select: { agencyId: true } });
    if (!review) throw new NotFoundException('Review not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.review.update({ where: { id }, data: { status: dto.status, moderationNote: dto.note ?? null } });
      // Keep the denormalised agency rating in sync with approved reviews only.
      const agg = await tx.review.aggregate({
        where: { agencyId: review.agencyId, status: ReviewStatus.APPROVED },
        _avg: { overall: true },
        _count: true,
      });
      await tx.agency.update({
        where: { id: review.agencyId },
        data: { ratingAvg: Math.round((agg._avg.overall ?? 0) * 100) / 100, reviewCount: agg._count },
      });
      return updated;
    });
  }
}
