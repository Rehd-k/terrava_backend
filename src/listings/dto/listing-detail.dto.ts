import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ListedBy,
  ListingStatus,
  ListingType,
  MediaType,
  PricePeriod,
  PropertyType,
  TransactionType,
  VerificationStatus,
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

export class ListingMediaDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  url!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ enum: MediaType })
  mediaType!: MediaType;

  @ApiProperty()
  sortOrder!: number;
}

export class ListingPropertyDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: PropertyType })
  type!: PropertyType;

  @ApiPropertyOptional({ type: String, nullable: true })
  address!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  unitLabel!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  city!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  state!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  country!: string | null;

  @ApiProperty()
  latitude!: number;

  @ApiProperty()
  longitude!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  propertySize!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  landSize!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  bedrooms!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  bathrooms!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: [String] })
  amenities!: string[];
}

export class ListingListerDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  profileImageUrl!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ enum: VerificationStatus })
  verificationStatus!: VerificationStatus;
}

export class ListingDetailDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty()
  price!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  agencyFee!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  legalFee!: number | null;

  @ApiProperty()
  currency!: string;

  @ApiProperty({ enum: TransactionType })
  transactionType!: TransactionType;

  @ApiProperty({ enum: ListedBy })
  listedBy!: ListedBy;

  @ApiProperty({ enum: PricePeriod })
  pricePeriod!: PricePeriod;

  @ApiProperty({ enum: ListingType })
  listingType!: ListingType;

  @ApiProperty({ enum: ListingStatus })
  status!: ListingStatus;

  @ApiPropertyOptional({ type: String, nullable: true })
  reviewNote!: string | null;

  @ApiProperty({ type: ListingPropertyDto })
  property!: ListingPropertyDto;

  @ApiProperty({ type: [ListingMediaDto] })
  media!: ListingMediaDto[];

  @ApiProperty({ type: ListingListerDto })
  lister!: ListingListerDto;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty()
  viewCount!: number;

  @ApiProperty()
  saveCount!: number;

  static from(
    listing: Listing & {
      property: Property;
      media: Media[];
      user: User;
      _count: { savedBy: number };
    },
    viewCount = listing.viewCount,
  ): ListingDetailDto {
    const media = [...listing.media]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((m) => ({
        id: m.id,
        url: m.url,
        thumbnailUrl: m.thumbnailUrl,
        mediaType: m.mediaType,
        sortOrder: m.sortOrder,
      }));

    return {
      id: listing.id,
      title: listing.title,
      description: listing.description,
      price: toNumber(listing.price) ?? 0,
      agencyFee: toNumber(listing.agencyFee),
      legalFee: toNumber(listing.legalFee),
      currency: listing.currency,
      transactionType: listing.transactionType,
      listedBy: listing.listedBy,
      pricePeriod: listing.pricePeriod,
      listingType: listing.listingType,
      status: listing.status,
      reviewNote: listing.reviewNote,
      property: {
        id: listing.property.id,
        type: listing.property.type,
        address: listing.property.address,
        unitLabel: listing.property.unitLabel,
        city: listing.property.city,
        state: listing.property.state,
        country: listing.property.country,
        latitude: toNumber(listing.property.latitude) ?? 0,
        longitude: toNumber(listing.property.longitude) ?? 0,
        propertySize: toNumber(listing.property.propertySize),
        landSize: toNumber(listing.property.landSize),
        bedrooms: listing.property.bedrooms,
        bathrooms: toNumber(listing.property.bathrooms),
        description: listing.property.description,
        amenities: listing.property.amenities,
      },
      media,
      lister: {
        id: listing.user.id,
        name: listing.user.name,
        profileImageUrl: listing.user.profileImageUrl,
        phone: listing.user.phone,
        verificationStatus: listing.user.verificationStatus,
      },
      createdAt: listing.createdAt,
      updatedAt: listing.updatedAt,
      viewCount,
      saveCount: listing._count.savedBy,
    };
  }
}
