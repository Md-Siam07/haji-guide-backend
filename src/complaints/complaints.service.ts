import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AgencyStatus, ComplaintStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateComplaintDto, UpdateComplaintDto } from './dto/complaint.dto';

const ACTIVE: ComplaintStatus[] = [ComplaintStatus.OPEN, ComplaintStatus.UNDER_REVIEW];

@Injectable()
export class ComplaintsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(authorId: string, agencyId: string, dto: CreateComplaintDto) {
    const agency = await this.prisma.agency.findFirst({
      where: { id: agencyId, status: { in: [AgencyStatus.VERIFIED, AgencyStatus.SUSPENDED] } },
      select: { id: true },
    });
    if (!agency) throw new NotFoundException('Agency not found');

    // Abuse guard: one active complaint per person per agency.
    const active = await this.prisma.complaint.count({ where: { agencyId, authorId, status: { in: ACTIVE } } });
    if (active > 0) throw new ConflictException('You already have an open complaint against this agency');

    return this.prisma.complaint.create({
      data: { ...dto, evidencePaths: dto.evidencePaths ?? [], agencyId, authorId },
      select: { id: true, status: true, createdAt: true },
    });
  }

  listMine(authorId: string) {
    return this.prisma.complaint.findMany({
      where: { authorId },
      orderBy: { createdAt: 'desc' },
      include: { agency: { select: { id: true, name: true } } },
    });
  }

  // ---- admin ----
  adminList(status?: ComplaintStatus) {
    return this.prisma.complaint.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'asc' },
      include: { agency: { select: { id: true, name: true } }, author: { select: { email: true, name: true } } },
    });
  }

  async update(id: string, dto: UpdateComplaintDto) {
    const exists = await this.prisma.complaint.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException('Complaint not found');
    return this.prisma.complaint.update({ where: { id }, data: { status: dto.status, resolutionNote: dto.resolutionNote ?? null } });
  }
}
