import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Auth, AuthUser, CurrentUser } from '../common/decorators/auth.decorator';
import { AgenciesService } from './agencies.service';
import { AgencyQueryDto, CreateAgencyDto, UpdateAgencyDto } from './dto/agency.dto';

@ApiTags('agencies')
@Controller('agencies')
export class AgenciesController {
  constructor(private readonly agencies: AgenciesService) {}

  @Get()
  list(@Query() query: AgencyQueryDto) {
    return this.agencies.list(query);
  }

  // Declared before ':id' so "me" is not parsed as an id.
  @Get('me/profile') @Auth(Role.AGENCY)
  mine(@CurrentUser() user: AuthUser) {
    return this.agencies.findMine(user.id);
  }

  @Patch('me') @Auth(Role.AGENCY)
  updateMine(@CurrentUser() user: AuthUser, @Body() dto: UpdateAgencyDto) {
    return this.agencies.updateMine(user.id, dto);
  }

  @Post() @Auth(Role.HAJI)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAgencyDto) {
    return this.agencies.create(user.id, dto);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.agencies.getPublic(id);
  }
}
