import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Auth, AuthUser, CurrentUser } from '../common/decorators/auth.decorator';
import { CreatePackageDto, PackageQueryDto, UpdatePackageDto } from './dto/package.dto';
import { PackagesService } from './packages.service';

@ApiTags('packages')
@Controller('packages')
export class PackagesController {
  constructor(private readonly packages: PackagesService) {}

  @Get()
  search(@Query() query: PackageQueryDto) {
    return this.packages.search(query);
  }

  @Get('mine') @Auth(Role.AGENCY)
  mine(@CurrentUser() user: AuthUser) {
    return this.packages.listMine(user.id);
  }

  @Post() @Auth(Role.AGENCY)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePackageDto) {
    return this.packages.create(user.id, dto);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.packages.getPublic(id);
  }

  @Patch(':id') @Auth(Role.AGENCY)
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePackageDto) {
    return this.packages.update(user.id, id, dto);
  }
}
