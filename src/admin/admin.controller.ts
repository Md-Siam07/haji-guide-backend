import { Body, Controller, Get, Param, ParseEnumPipe, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AgencyStatus, ComplaintStatus, ReviewStatus, Role } from '@prisma/client';
import { AgenciesService } from '../agencies/agencies.service';
import { SetAgencyStatusDto } from '../agencies/dto/agency.dto';
import { Auth } from '../common/decorators/auth.decorator';
import { ComplaintsService } from '../complaints/complaints.service';
import { UpdateComplaintDto } from '../complaints/dto/complaint.dto';
import { ModerateReviewDto } from '../reviews/dto/review.dto';
import { ReviewsService } from '../reviews/reviews.service';
import { StorageService } from '../uploads/storage.service';

/** Thin controller: all rules live in the domain services. */
@ApiTags('admin')
@Controller('admin')
@Auth(Role.ADMIN)
export class AdminController {
  constructor(
    private readonly agencies: AgenciesService,
    private readonly reviews: ReviewsService,
    private readonly complaints: ComplaintsService,
    private readonly storage: StorageService,
  ) {}

  @Get('agencies')
  listAgencies(@Query('status', new ParseEnumPipe(AgencyStatus, { optional: true })) status?: AgencyStatus) {
    return this.agencies.adminList(status);
  }

  @Patch('agencies/:id/status')
  setAgencyStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SetAgencyStatusDto) {
    return this.agencies.setStatus(id, dto);
  }

  @Get('reviews')
  async listReviews(@Query('status', new ParseEnumPipe(ReviewStatus, { optional: true })) status?: ReviewStatus) {
    const rows = await this.reviews.adminList(status);
    return rows.map((r) => ({ ...r, proofUrl: this.storage.urlFor(r.proofPath) }));
  }

  @Patch('reviews/:id')
  moderateReview(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ModerateReviewDto) {
    return this.reviews.moderate(id, dto);
  }

  @Get('complaints')
  async listComplaints(@Query('status', new ParseEnumPipe(ComplaintStatus, { optional: true })) status?: ComplaintStatus) {
    const rows = await this.complaints.adminList(status);
    return rows.map((c) => ({ ...c, evidenceUrls: c.evidencePaths.map((k) => this.storage.urlFor(k)) }));
  }

  @Patch('complaints/:id')
  updateComplaint(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateComplaintDto) {
    return this.complaints.update(id, dto);
  }
}
