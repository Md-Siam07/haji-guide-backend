import { ComplaintCategory, ComplaintStatus } from '@prisma/client';
import { STORAGE_KEY_PATTERN } from '../../uploads/storage.service';
import { ArrayMaxSize, IsArray, IsEnum, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateComplaintDto {
  @IsEnum(ComplaintCategory) category: ComplaintCategory;
  @IsString() @MinLength(30) @MaxLength(3000) description: string;

  @IsOptional() @IsArray() @ArrayMaxSize(5)
  @Matches(STORAGE_KEY_PATTERN, { each: true, message: 'each evidence path must come from /uploads' })
  evidencePaths?: string[];
}

export class UpdateComplaintDto {
  @IsEnum(ComplaintStatus) status: ComplaintStatus;
  @IsOptional() @IsString() @MaxLength(1000) resolutionNote?: string;
}
