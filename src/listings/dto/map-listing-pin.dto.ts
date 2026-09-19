import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  MediaType,
  PricePeriod,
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

export class MapListingPinDto {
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

  @ApiProperty({ enum: PricePeriod })
  pricePeriod!: PricePeriod;

  @ApiProperty({ enum: PropertyType })
  propertyType!: PropertyType;

  @ApiProperty()
  latitude!: number;

  @ApiProperty()
  longitude!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  landSize!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  propertySize!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  city!: string | null;

  static from(
    listing: Listing & {
      property: Property;
      media: Media[];
    },
  ): MapListingPinDto {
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
      pricePeriod: listing.pricePeriod,
      propertyType: listing.property.type,
      latitude: toNumber(listing.property.latitude) ?? 0,
      longitude: toNumber(listing.property.longitude) ?? 0,
      thumbnailUrl: firstImage?.thumbnailUrl ?? firstImage?.url ?? null,
      landSize: toNumber(listing.property.landSize),
      propertySize: toNumber(listing.property.propertySize),
      city: listing.property.city,
    };
  }
}
