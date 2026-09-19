import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ListingStatus,
  MediaType,
  PropertyType,
  TransactionType,
  type Listing,
  type Media,
  type Property,
  type User,
} from '../../generated/client.js';

function toNumber(
  value: { toNumber(): number } | number | null | undefined,
): number | null {
  if (value == null) return null;
  return typeof value === 'number' ? value : value.toNumber();
}

export class AdminListingSummaryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  price!: number;

  @ApiProperty()
  currency!: string;

  @ApiProperty({ enum: TransactionType })
  transactionType!: TransactionType;

  @ApiProperty({ enum: PropertyType })
  propertyType!: PropertyType;

  @ApiProperty({ enum: ListingStatus })
  status!: ListingStatus;

  @ApiPropertyOptional({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  address!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  city!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  state!: string | null;

  @ApiProperty()
  listerId!: string;

  @ApiProperty()
  listerName!: string;

  @ApiProperty()
  listerEmail!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  reviewNote!: string | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  submittedAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  static from(
    listing: Listing & { property: Property; media: Media[]; user: User },
  ): AdminListingSummaryDto {
    const sortedMedia = [...listing.media].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    const firstImage =
      sortedMedia.find((m) => m.mediaType === MediaType.IMAGE) ??
      sortedMedia[0];

    return {
      id: listing.id,
      title: listing.title,
      price: toNumber(listing.price) ?? 0,
      currency: listing.currency,
      transactionType: listing.transactionType,
      propertyType: listing.property.type,
      status: listing.status,
      thumbnailUrl: firstImage?.thumbnailUrl ?? firstImage?.url ?? null,
      address: listing.property.address,
      city: listing.property.city,
      state: listing.property.state,
      listerId: listing.user.id,
      listerName: listing.user.name,
      listerEmail: listing.user.email,
      reviewNote: listing.reviewNote,
      submittedAt: listing.submittedAt,
      createdAt: listing.createdAt,
      updatedAt: listing.updatedAt,
    };
  }
}
