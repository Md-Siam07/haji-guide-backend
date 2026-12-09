import { PartialType } from '@nestjs/swagger';
import { AgencyStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { PaginationDto } from '../../common/pagination';
import { ToBoolean } from '../../common/to-boolean';

export class CreateAgencyDto {
  @IsString() @MinLength(3) @MaxLength(120) name: string;
  @IsString() @MinLength(3) @MaxLength(60) licenseNumber: string;
  @IsOptional() @IsBoolean() haabMember?: boolean;
  @IsString() @MinLength(5) @MaxLength(300) address: string;
  @IsString() @MinLength(2) @MaxLength(60) city: string;
  @IsString() @MinLength(6) @MaxLength(20) phone: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsInt() @Min(1900) @Max(2100) foundedYear?: number;
  @IsOptional() @IsInt() @Min(0) totalKafilaCount?: number;
  @IsOptional() @IsInt() @Min(0) totalHajisServed?: number;
}

export class UpdateAgencyDto extends PartialType(CreateAgencyDto) {}

export class AgencyQueryDto extends PaginationDto {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsString() @MaxLength(60) city?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(5) minRating?: number;
  @IsOptional() @ToBoolean() @IsBoolean() haabMember?: boolean;
}

export class SetAgencyStatusDto {
  @IsEnum(AgencyStatus) status: AgencyStatus;

  /** Required when rejecting or suspending, so the agency knows what to fix. */
  @ValidateIf((o: SetAgencyStatusDto) => o.status === 'REJECTED' || o.status === 'SUSPENDED')
  @IsString() @MinLength(5) @MaxLength(500)
  reason?: string;
}
