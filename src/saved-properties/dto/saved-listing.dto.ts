import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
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

export class SavedListingDto {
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

  @ApiProperty()
  latitude!: number;

  @ApiProperty()
  longitude!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  city!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  landSize!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  propertySize!: number | null;

  @ApiProperty()
  savedAt!: Date;

  static from(
    listing: Listing & { property: Property; media: Media[] },
    savedAt: Date,
  ): SavedListingDto {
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
      latitude: toNumber(listing.property.latitude) ?? 0,
      longitude: toNumber(listing.property.longitude) ?? 0,
      thumbnailUrl: firstImage?.thumbnailUrl ?? firstImage?.url ?? null,
      city: listing.property.city,
      landSize: toNumber(listing.property.landSize),
      propertySize: toNumber(listing.property.propertySize),
      savedAt,
    };
  }
}
