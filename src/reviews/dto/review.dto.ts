import { ReviewStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { STORAGE_KEY_PATTERN } from '../../uploads/storage.service';

const rating = () => (target: object, key: string) => {
  IsInt()(target, key);
  Min(1)(target, key);
  Max(5)(target, key);
};

export class CreateReviewDto {
  @rating() ratingTicket: number;
  @rating() ratingHotel: number;
  @rating() ratingFood: number;
  @rating() ratingGuide: number;
  @rating() ratingBehavior: number;
  @IsOptional() @rating() ratingRefund?: number;

  @IsString() @MinLength(20) @MaxLength(2000) comment: string;

  /** Proof of travel (ticket, receipt or agreement), uploaded first through POST /uploads. */
  @Matches(STORAGE_KEY_PATTERN, { message: 'proofPath must come from /uploads' })
  proofPath: string;

  @IsOptional() @IsUUID() packageId?: string;
}

export class ModerateReviewDto {
  @IsEnum(ReviewStatus) status: ReviewStatus;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
