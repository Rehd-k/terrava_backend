import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  RoommateReportReason,
  RoommateRole,
  RoommateProfileStatus,
  RoommateSwipeDirection,
  VerificationStatus,
} from '../../generated/client.js';

export class RoommateListQueryDto {
  @ApiPropertyOptional({
    description: 'Opaque cursor returned as nextCursor',
  })
  @IsOptional()
  @IsString()
  cursor?: string;
}

export class PublishRoommateDto {
  @ApiProperty({ enum: RoommateRole })
  @IsEnum(RoommateRole)
  role!: RoommateRole;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  area!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  radiusKm?: number;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  monthlyAmount!: number;

  @ApiProperty({ example: '2026-11' })
  @IsString()
  @Matches(/^\d{4}-\d{2}$/)
  moveInMonth!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(280)
  bio?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  listingId?: string;
}

export class ReportRoommateDto {
  @ApiProperty({ enum: RoommateReportReason })
  @IsEnum(RoommateReportReason)
  reason!: RoommateReportReason;
}

export class SwipeRoommateDto {
  @ApiProperty({ enum: RoommateSwipeDirection })
  @IsEnum(RoommateSwipeDirection)
  direction!: RoommateSwipeDirection;

  @ApiPropertyOptional({
    description: 'Optional note stored when passing. The other person never sees it.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(280)
  reason?: string;
}

export class RoommateSwipeResultDto {
  @ApiProperty({ enum: RoommateSwipeDirection })
  direction!: RoommateSwipeDirection;

  @ApiProperty()
  matched!: boolean;

  @ApiPropertyOptional({ type: String, nullable: true })
  conversationId!: string | null;
}

export class RoommateListingLinkDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  city!: string | null;
}

export class RoommateCardDto {
  @ApiProperty()
  userId!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  profileImageUrl!: string | null;

  @ApiProperty({ enum: VerificationStatus })
  verificationStatus!: VerificationStatus;

  @ApiProperty({ enum: RoommateRole })
  role!: RoommateRole;

  @ApiProperty()
  area!: string;

  @ApiPropertyOptional({ type: Number, nullable: true })
  radiusKm!: number | null;

  @ApiProperty()
  monthlyAmount!: number;

  @ApiProperty({ example: '2026-11' })
  moveInMonth!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  bio!: string | null;

  @ApiPropertyOptional({ type: RoommateListingLinkDto, nullable: true })
  listing!: RoommateListingLinkDto | null;
}

export class RoommatePageDto {
  @ApiProperty({ type: [RoommateCardDto] })
  items!: RoommateCardDto[];

  @ApiPropertyOptional({ type: String, nullable: true })
  nextCursor!: string | null;
}

export class RoommateProfileViewDto {
  @ApiProperty()
  available!: boolean;

  @ApiProperty()
  self!: boolean;

  @ApiProperty()
  matched!: boolean;

  @ApiProperty()
  userId!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  profileImageUrl!: string | null;

  @ApiPropertyOptional({ type: RoommateCardDto, nullable: true })
  card!: RoommateCardDto | null;
}

export class MyRoommateProfileDto {
  @ApiProperty({ enum: RoommateRole })
  role!: RoommateRole;

  @ApiProperty()
  area!: string;

  @ApiPropertyOptional({ type: Number, nullable: true })
  radiusKm!: number | null;

  @ApiProperty()
  monthlyAmount!: number;

  @ApiProperty()
  moveInMonth!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  bio!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  listingId!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  listingTitle!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  listingCity!: string | null;

  @ApiProperty()
  listingLive!: boolean;

  @ApiProperty({ enum: RoommateProfileStatus })
  status!: RoommateProfileStatus;

  @ApiProperty()
  publishedAt!: Date;
}

export class MyRoommateResponseDto {
  @ApiPropertyOptional({ type: MyRoommateProfileDto, nullable: true })
  profile!: MyRoommateProfileDto | null;
}

export class RoommateThreadContextDto {
  @ApiProperty()
  available!: boolean;

  @ApiPropertyOptional({ enum: RoommateRole, nullable: true })
  role!: RoommateRole | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  area!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  radiusKm!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  monthlyAmount!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  moveInMonth!: string | null;

  @ApiPropertyOptional({ type: RoommateListingLinkDto, nullable: true })
  listing!: RoommateListingLinkDto | null;

  static unavailable(): RoommateThreadContextDto {
    return {
      available: false,
      role: null,
      area: null,
      radiusKm: null,
      monthlyAmount: null,
      moveInMonth: null,
      listing: null,
    };
  }
}

export class AdminRoommateReportItemDto {
  @ApiProperty()
  reporterId!: string;

  @ApiProperty()
  reporterName!: string;

  @ApiProperty({ enum: RoommateReportReason })
  reason!: RoommateReportReason;

  @ApiProperty()
  createdAt!: Date;

  @ApiPropertyOptional({ type: Date, nullable: true })
  dismissedAt!: Date | null;
}

export class AdminRoommateReportDto {
  @ApiProperty()
  userId!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  profileImageUrl!: string | null;

  @ApiProperty({ enum: RoommateRole })
  role!: RoommateRole;

  @ApiProperty()
  area!: string;

  @ApiProperty({ enum: RoommateProfileStatus })
  status!: RoommateProfileStatus;

  @ApiProperty()
  openReportCount!: number;

  @ApiProperty({ type: [AdminRoommateReportItemDto] })
  reports!: AdminRoommateReportItemDto[];
}
