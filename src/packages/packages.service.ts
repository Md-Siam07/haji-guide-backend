import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Agency, AgencyStatus, PackageStatus } from '@prisma/client';
import { Page, skipTake } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePackageDto, PackageQueryDto, UpdatePackageDto } from './dto/package.dto';
import { buildPackageOrderBy, buildPackageWhere, durationDays } from './package-query';

const WITH_AGENCY = {
  agency: { select: { id: true, name: true, city: true, ratingAvg: true, reviewCount: true, haabMember: true } },
} as const;

@Injectable()
export class PackagesService {
  constructor(private readonly prisma: PrismaService) {}

  async search(q: PackageQueryDto): Promise<Page<unknown>> {
    const where = buildPackageWhere(q);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.package.findMany({ where, orderBy: buildPackageOrderBy(q.sort), include: WITH_AGENCY, ...skipTake(q) }),
      this.prisma.package.count({ where }),
    ]);
    return { items, total, page: q.page, pageSize: q.pageSize };
  }

  async getPublic(id: string) {
    const pkg = await this.prisma.package.findFirst({
      where: { id, status: { in: [PackageStatus.PUBLISHED, PackageStatus.CLOSED] }, agency: { status: AgencyStatus.VERIFIED } },
      include: WITH_AGENCY,
    });
    if (!pkg) throw new NotFoundException('Package not found');
    return pkg;
  }

  async listMine(userId: string) {
    const agency = await this.ownerAgency(userId);
    return this.prisma.package.findMany({ where: { agencyId: agency.id }, orderBy: { createdAt: 'desc' } });
  }

  async create(userId: string, dto: CreatePackageDto) {
    const agency = await this.ownerAgency(userId);
    this.assertCanPublish(agency, dto.status);
    const { departure, ret } = this.parseDates(dto.departureDate, dto.returnDate);
    return this.prisma.package.create({
      data: { ...dto, agencyId: agency.id, departureDate: departure, returnDate: ret, durationDays: durationDays(departure, ret) },
    });
  }

  async update(userId: string, id: string, dto: UpdatePackageDto) {
    const agency = await this.ownerAgency(userId);
    const existing = await this.prisma.package.findFirst({ where: { id, agencyId: agency.id } });
    if (!existing) throw new NotFoundException('Package not found');
    if (dto.status) this.assertCanPublish(agency, dto.status);

    const departure = dto.departureDate ? new Date(dto.departureDate) : existing.departureDate;
    const ret = dto.returnDate ? new Date(dto.returnDate) : existing.returnDate;
    this.parseDates(departure.toISOString(), ret.toISOString(), !!dto.departureDate);
    return this.prisma.package.update({
      where: { id },
      data: { ...dto, departureDate: departure, returnDate: ret, durationDays: durationDays(departure, ret) },
    });
  }

  private async ownerAgency(userId: string): Promise<Agency> {
    const agency = await this.prisma.agency.findUnique({ where: { ownerId: userId } });
    if (!agency) throw new ForbiddenException('Create your agency profile first');
    return agency;
  }

  private assertCanPublish(agency: Agency, status: PackageStatus) {
    if (status === PackageStatus.PUBLISHED && agency.status !== AgencyStatus.VERIFIED) {
      throw new ForbiddenException('Your agency must be verified before packages can be published');
    }
  }

  private parseDates(dep: string, ret: string, mustBeFuture = true) {
    const departure = new Date(dep);
    const returnDate = new Date(ret);
    if (returnDate <= departure) throw new BadRequestException('Return date must be after departure date');
    if (mustBeFuture && departure < new Date()) throw new BadRequestException('Departure date must be in the future');
    return { departure, ret: returnDate };
  }
}
