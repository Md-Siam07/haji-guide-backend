import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Auth, AuthUser, CurrentUser } from '../common/decorators/auth.decorator';
import { PaginationDto } from '../common/pagination';
import { CreateReviewDto } from './dto/review.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('reviews')
@Controller('agencies/:agencyId/reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  list(@Param('agencyId', ParseUUIDPipe) agencyId: string, @Query() page: PaginationDto) {
    return this.reviews.listApproved(agencyId, page);
  }

  @Post() @Auth()
  create(@CurrentUser() user: AuthUser, @Param('agencyId', ParseUUIDPipe) agencyId: string, @Body() dto: CreateReviewDto) {
    return this.reviews.create(user.id, agencyId, dto);
  }
}
