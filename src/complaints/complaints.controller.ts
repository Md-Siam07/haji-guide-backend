import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Auth, AuthUser, CurrentUser } from '../common/decorators/auth.decorator';
import { ComplaintsService } from './complaints.service';
import { CreateComplaintDto } from './dto/complaint.dto';

@ApiTags('complaints')
@Controller()
@Auth()
export class ComplaintsController {
  constructor(private readonly complaints: ComplaintsService) {}

  @Post('agencies/:agencyId/complaints')
  create(@CurrentUser() user: AuthUser, @Param('agencyId', ParseUUIDPipe) agencyId: string, @Body() dto: CreateComplaintDto) {
    return this.complaints.create(user.id, agencyId, dto);
  }

  @Get('complaints/mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.complaints.listMine(user.id);
  }
}
