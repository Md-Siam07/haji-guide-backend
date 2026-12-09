import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AgencyStatus, Prisma } from '@prisma/client';
import { isUniqueViolation } from '../common/prisma-errors';
import { Page, skipTake } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { AgencyQueryDto, CreateAgencyDto, SetAgencyStatusDto, UpdateAgencyDto } from './dto/agency.dto';

/**
 * Fields shown to the public. Phase 2 will remove `phone` and route contact through the inquiry system.
 */
export const PUBLIC_AGENCY_SELECT = {
  id: true, name: true, licenseNumber: true, haabMember: true, address: true, city: true, phone: true,
  description: true, foundedYear: true, totalKafilaCount: true, totalHajisServed: true,
  ratingAvg: true, reviewCount: true, verifiedAt: true,
} satisfies Prisma.AgencySelect;

@Injectable()
export class AgenciesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: AgencyQueryDto): Promise<Page<unknown>> {
    const where: Prisma.AgencyWhereInput = {
      status: AgencyStatus.VERIFIED,
      ...(q.q && { name: { contains: q.q, mode: 'insensitive' } }),
      ...(q.city && { city: { equals: q.city, mode: 'insensitive' } }),
      ...(q.minRating !== undefined && { ratingAvg: { gte: q.minRating } }),
      ...(q.haabMember !== undefined && { haabMember: q.haabMember }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.agency.findMany({
        where, select: PUBLIC_AGENCY_SELECT, ...skipTake(q),
        orderBy: [{ ratingAvg: 'desc' }, { reviewCount: 'desc' }],
      }),
      this.prisma.agency.count({ where }),
    ]);
    return { items, total, page: q.page, pageSize: q.pageSize };
  }

  async getPublic(id: string) {
    const agency = await this.prisma.agency.findFirst({
      where: { id, status: AgencyStatus.VERIFIED },
      select: PUBLIC_AGENCY_SELECT,
    });
    if (!agency) throw new NotFoundException('Agency not found');
    return agency;
  }

  async create(userId: string, dto: CreateAgencyDto) {
    if (await this.prisma.agency.findUnique({ where: { ownerId: userId } })) {
      throw new ConflictException('You already have an agency profile');
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const agency = await tx.agency.create({ data: { ...dto, ownerId: userId } });
        await tx.user.update({ where: { id: userId }, data: { role: 'AGENCY' } });
        return agency;
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('This license number is already registered');
      throw e;
    }
  }

  async findMine(userId: string) {
    const agency = await this.prisma.agency.findUnique({ where: { ownerId: userId } });
    if (!agency) throw new NotFoundException('No agency profile yet');
    return agency;
  }

  async updateMine(userId: string, dto: UpdateAgencyDto) {
    const agency = await this.findMine(userId);
    if (agency.status === AgencyStatus.SUSPENDED) throw new ForbiddenException('Agency is suspended');
    // Changing identity details requires a fresh verification.
    const identityChanged = ['licenseNumber', 'name', 'address'].some(
      (k) => dto[k as keyof UpdateAgencyDto] !== undefined && dto[k as keyof UpdateAgencyDto] !== agency[k as keyof typeof agency],
    );
    try {
      return await this.prisma.agency.update({
        where: { id: agency.id },
        data: { ...dto, ...(identityChanged && { status: AgencyStatus.PENDING, verifiedAt: null }) },
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('This license number is already registered');
      throw e;
    }
  }

  // ---- admin ----
  adminList(status?: AgencyStatus) {
    return this.prisma.agency.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'asc' },
      include: { owner: { select: { email: true, name: true } } },
    });
  }

  async setStatus(id: string, dto: SetAgencyStatusDto) {
    const exists = await this.prisma.agency.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException('Agency not found');
    return this.prisma.agency.update({
      where: { id },
      data: {
        status: dto.status,
        statusReason: dto.reason ?? null,
        verifiedAt: dto.status === AgencyStatus.VERIFIED ? new Date() : null,
      },
    });
  }
}
