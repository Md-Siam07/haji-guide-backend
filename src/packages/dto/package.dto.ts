import { PartialType } from '@nestjs/swagger';
import { FlightType, PackageStatus, PackageType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min,
} from 'class-validator';
import { PaginationDto } from '../../common/pagination';
import { ToBoolean } from '../../common/to-boolean';

export const PACKAGE_SORTS = ['date_asc', 'price_asc', 'price_desc', 'makkah_distance_asc', 'rating_desc'] as const;
export type PackageSort = (typeof PACKAGE_SORTS)[number];

export class CreatePackageDto {
  @IsString() @MaxLength(150) title: string;
  @IsEnum(PackageType) type: PackageType;
  @IsEnum(PackageStatus) status: PackageStatus;
  @IsInt() @Min(1000) @Max(10_000_000) priceBdt: number;
  @IsDateString() departureDate: string;
  @IsDateString() returnDate: string;
  @IsString() @MaxLength(60) departureCity: string;
  @IsString() @MaxLength(80) airline: string;
  @IsEnum(FlightType) flightType: FlightType;
  @IsOptional() @IsInt() @Min(0) @Max(100) baggageKg?: number;
  @IsString() @MaxLength(120) makkahHotel: string;
  @IsInt() @Min(0) @Max(30_000) makkahDistanceM: number;
  @IsString() @MaxLength(120) madinahHotel: string;
  @IsInt() @Min(0) @Max(30_000) madinahDistanceM: number;
  @IsBoolean() mealsIncluded: boolean;
  @IsOptional() @IsString() @MaxLength(120) foodType?: string;
  @IsInt() @IsIn([1, 2, 3, 4, 5, 6, 8]) roomSharing: number;
  @IsInt() @Min(1) @Max(1000) groupSize: number;
  @IsInt() @Min(1) @Max(100) guideCount: number;
  @IsBoolean() womenOnly: boolean;
  @IsBoolean() familyFriendly: boolean;
  @IsBoolean() wheelchairFriendly: boolean;
  @IsBoolean() elderlyFriendly: boolean;
  @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) @MaxLength(200, { each: true }) inclusions: string[];
  @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) @MaxLength(200, { each: true }) exclusions: string[];
}

export class UpdatePackageDto extends PartialType(CreatePackageDto) {}

export class PackageQueryDto extends PaginationDto {
  @IsOptional() @IsEnum(PackageType) type?: PackageType;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(12) month?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(2024) @Max(2100) year?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) minPrice?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) maxPrice?: number;
  @IsOptional() @IsString() @MaxLength(60) departureCity?: string;
  @IsOptional() @IsString() @MaxLength(80) airline?: string;
  @IsOptional() @IsEnum(FlightType) flightType?: FlightType;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) maxMakkahDistance?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) maxMadinahDistance?: number;
  @IsOptional() @ToBoolean() @IsBoolean() mealsIncluded?: boolean;
  /** Largest acceptable number of people sharing a room. */
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) maxRoomSharing?: number;
  @IsOptional() @ToBoolean() @IsBoolean() womenOnly?: boolean;
  @IsOptional() @ToBoolean() @IsBoolean() familyFriendly?: boolean;
  @IsOptional() @ToBoolean() @IsBoolean() wheelchairFriendly?: boolean;
  @IsOptional() @ToBoolean() @IsBoolean() elderlyFriendly?: boolean;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(5) minRating?: number;
  @IsOptional() @IsIn(PACKAGE_SORTS) sort?: PackageSort;
}
