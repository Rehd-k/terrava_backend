import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { MediaType, PromoAction } from '../../generated/client.js';
import { PROMO_ICONS } from '../home.logic.js';
import { MapListingPinDto } from '../../listings/dto/map-listing-pin.dto.js';

export class HeroSlideDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  imageUrl!: string;

  @ApiProperty()
  headline!: string;

  @ApiProperty()
  sortOrder!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  listingId!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  caption!: string | null;
}

export class AdminHeroSlideDto extends HeroSlideDto {
  @ApiProperty()
  active!: boolean;
}

export class PromoButtonDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  label!: string;

  @ApiProperty({ enum: PromoAction })
  action!: PromoAction;

  @ApiPropertyOptional({ type: String, nullable: true })
  value!: string | null;

  @ApiProperty()
  sortOrder!: number;
}

export class PromoCardDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  icon!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty()
  sortOrder!: number;

  @ApiProperty({ type: [PromoButtonDto] })
  buttons!: PromoButtonDto[];
}

export class AdminPromoCardDto extends PromoCardDto {
  @ApiProperty()
  active!: boolean;
}

export class StoryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ enum: MediaType })
  mediaType!: MediaType;

  @ApiProperty()
  mediaUrl!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty()
  linkUrl!: string;

  @ApiProperty()
  sortOrder!: number;
}

export class AdminStoryDto extends StoryDto {
  @ApiProperty()
  active!: boolean;
}

export class AgentCardDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  profileImageUrl!: string | null;

  @ApiProperty()
  yearsOnPlatform!: string;

  @ApiProperty()
  listingCount!: number;
}

export class AdminAgentDto extends AgentCardDto {
  @ApiProperty()
  email!: string;

  @ApiProperty()
  featuredOnHome!: boolean;

  @ApiProperty()
  homeSortOrder!: number;
}

export class PopularSearchDto {
  @ApiProperty()
  label!: string;

  @ApiProperty()
  query!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  imageUrl?: string | null;

  @ApiPropertyOptional()
  listingCount?: number;
}

export class AdminPopularSearchDto extends PopularSearchDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  sortOrder!: number;

  @ApiProperty()
  active!: boolean;
}

export class RecommendationsDto {
  @ApiProperty({ enum: ['guest', 'personalized', 'latest'] })
  mode!: 'guest' | 'personalized' | 'latest';

  @ApiProperty({ type: [MapListingPinDto] })
  listings!: MapListingPinDto[];
}

export class HomeFeedDto {
  @ApiProperty({ type: [HeroSlideDto] })
  slides!: HeroSlideDto[];

  @ApiProperty({ type: RecommendationsDto })
  recommendations!: RecommendationsDto;

  @ApiProperty({ type: [PromoCardDto] })
  promos!: PromoCardDto[];

  @ApiProperty({ type: [AgentCardDto] })
  agents!: AgentCardDto[];

  @ApiProperty({ type: [StoryDto] })
  stories!: StoryDto[];

  @ApiProperty({ type: [PopularSearchDto] })
  popularSearches!: PopularSearchDto[];
}

export class AgentProfileDto {
  @ApiProperty({ type: AgentCardDto })
  agent!: AgentCardDto;

  @ApiProperty({ type: [MapListingPinDto] })
  listings!: MapListingPinDto[];
}

export class NewsletterResultDto {
  @ApiProperty({ enum: ['subscribed', 'already_subscribed'] })
  status!: 'subscribed' | 'already_subscribed';
}

export class NewsletterSubscriberDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  createdAt!: Date;
}

export class SubscribeNewsletterDto {
  @ApiProperty({ example: 'ada@example.com' })
  @IsEmail()
  email!: string;
}

export class PromoButtonInputDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(48)
  label!: string;

  @ApiProperty({ enum: PromoAction })
  @IsEnum(PromoAction)
  action!: PromoAction;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  value?: string | null;
}

export class CreateHeroSlideDto {
  @ApiProperty()
  @IsUrl({ require_protocol: true })
  imageUrl!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  headline!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  listingId?: string | null;
}

export class UpdateHeroSlideDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  headline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  listingId?: string | null;
}

export class CreatePromoCardDto {
  @ApiProperty({ enum: PROMO_ICONS })
  @IsIn(PROMO_ICONS)
  icon!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(600)
  body!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiProperty({ type: [PromoButtonInputDto] })
  @IsArray()
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => PromoButtonInputDto)
  buttons!: PromoButtonInputDto[];
}

export class UpdatePromoCardDto {
  @ApiPropertyOptional({ enum: PROMO_ICONS })
  @IsOptional()
  @IsIn(PROMO_ICONS)
  icon?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(600)
  body?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ type: [PromoButtonInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => PromoButtonInputDto)
  buttons?: PromoButtonInputDto[];
}

export class CreateStoryDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title!: string;

  @ApiProperty({ enum: MediaType })
  @IsEnum(MediaType)
  mediaType!: MediaType;

  @ApiProperty()
  @IsUrl({ require_protocol: true })
  mediaUrl!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  thumbnailUrl?: string | null;

  @ApiProperty()
  @IsUrl({ require_protocol: true })
  linkUrl!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateStoryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title?: string;

  @ApiPropertyOptional({ enum: MediaType })
  @IsOptional()
  @IsEnum(MediaType)
  mediaType?: MediaType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  mediaUrl?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  thumbnailUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  linkUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreatePopularSearchDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  label!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  query!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdatePopularSearchDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  label?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  query?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class ReorderDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  ids!: string[];
}

export class UpdateFeaturedAgentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  featuredOnHome?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  homeSortOrder?: number;
}
