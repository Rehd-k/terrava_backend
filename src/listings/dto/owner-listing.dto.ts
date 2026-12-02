import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ListingStatus,
  MediaType,
  PropertyType,
  TransactionType,
  type Listing,
  type Media,
  type Property,
} from '../../generated/client.js';

function toNumber(
  value: { toNumber(): number } | number | null | undefined,
): number | null {
  if (value == null) return null;
  return typeof value === 'number' ? value : value.toNumber();
}

export class OwnerListingDto {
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
  unitLabel!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  city!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  state!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  landSize!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  propertySize!: number | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiPropertyOptional({ type: Date, nullable: true })
  submittedAt!: Date | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  reviewNote!: string | null;

  static from(
    listing: Listing & { property: Property; media: Media[] },
  ): OwnerListingDto {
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
      unitLabel: listing.property.unitLabel,
      city: listing.property.city,
      state: listing.property.state,
      landSize: toNumber(listing.property.landSize),
      propertySize: toNumber(listing.property.propertySize),
      createdAt: listing.createdAt,
      updatedAt: listing.updatedAt,
      submittedAt: listing.submittedAt,
      reviewNote: listing.reviewNote,
    };
  }
}
