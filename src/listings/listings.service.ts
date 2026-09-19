import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ListingStatus,
  MediaType,
  PricePeriod,
  VerificationStatus,
  type Prisma,
} from '../generated/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateListingDto } from './dto/create-listing.dto.js';
import { ListingDetailDto } from './dto/listing-detail.dto.js';
import type { ListingMapQueryDto } from './dto/listing-map-query.dto.js';
import { MapListingPinDto } from './dto/map-listing-pin.dto.js';
import { OwnerListingDto } from './dto/owner-listing.dto.js';
import type { UpdateListingDto } from './dto/update-listing.dto.js';
import {
  buildApprovedListingWhere,
  listingDetailInclude,
  listingPinInclude,
} from './listing-query.builder.js';
import { buildListingTitle } from './listing-title.js';

const EDITABLE_STATUSES: ListingStatus[] = [
  ListingStatus.DRAFT,
  ListingStatus.CHANGES_REQUESTED,
];

function toNumber(
  value: { toNumber(): number } | number | null | undefined,
): number {
  if (value == null) return 0;
  return typeof value === 'number' ? value : value.toNumber();
}

@Injectable()
export class ListingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findMapPins(query: ListingMapQueryDto): Promise<MapListingPinDto[]> {
    const limit = Math.min(query.limit ?? 200, 200);

    const listings = await this.prisma.listing.findMany({
      where: buildApprovedListingWhere({
        minLat: query.minLat,
        maxLat: query.maxLat,
        minLng: query.minLng,
        maxLng: query.maxLng,
        transactionType: query.transactionType,
        transactionTypes: query.transactionTypes,
        propertyType: query.propertyType,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        bedrooms: query.bedrooms,
        bathrooms: query.bathrooms,
        q: query.q,
      }),
      include: listingPinInclude,
      take: limit,
      orderBy: { updatedAt: 'desc' },
    });

    return listings.map((listing) => MapListingPinDto.from(listing));
  }

  async findApprovedById(id: string): Promise<ListingDetailDto> {
    const listing = await this.prisma.listing.findFirst({
      where: { id, status: ListingStatus.APPROVED },
      include: listingDetailInclude,
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    return ListingDetailDto.from(listing);
  }

  async findMine(
    userId: string,
    status?: ListingStatus,
  ): Promise<OwnerListingDto[]> {
    const where: Prisma.ListingWhereInput = { userId };
    if (status) {
      where.status = status;
    }

    const listings = await this.prisma.listing.findMany({
      where,
      include: listingPinInclude,
      orderBy: { updatedAt: 'desc' },
    });

    return listings.map((listing) => OwnerListingDto.from(listing));
  }

  async findMineById(userId: string, id: string): Promise<ListingDetailDto> {
    const listing = await this.prisma.listing.findFirst({
      where: { id, userId },
      include: listingDetailInclude,
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    return ListingDetailDto.from(listing);
  }

  async create(
    userId: string,
    dto: CreateListingDto,
  ): Promise<ListingDetailDto> {
    await this.requireVerifiedLister(userId);

    const title =
      dto.title?.trim() ||
      buildListingTitle(dto.type, dto.transactionType, dto.city);

    const listing = await this.prisma.$transaction(async (tx) => {
      const property = await tx.property.create({
        data: {
          createdById: userId,
          type: dto.type,
          address: dto.address?.trim() || null,
          city: dto.city?.trim() || null,
          state: dto.state?.trim() || null,
          country: dto.country?.trim() || null,
          latitude: dto.latitude,
          longitude: dto.longitude,
          propertySize: dto.propertySize,
          landSize: dto.landSize,
          bedrooms: dto.bedrooms,
          bathrooms: dto.bathrooms,
          description: dto.description?.trim() || null,
        },
      });

      return tx.listing.create({
        data: {
          propertyId: property.id,
          userId,
          transactionType: dto.transactionType,
          listedBy: dto.listedBy,
          pricePeriod:
            dto.pricePeriod ??
            (dto.transactionType === 'RENT' || dto.transactionType === 'LEASE'
              ? PricePeriod.PER_YEAR
              : PricePeriod.ONE_OFF),
          price: dto.price ?? 0,
          agencyFee: dto.agencyFee,
          legalFee: dto.legalFee,
          currency: dto.currency?.trim() || 'NGN',
          status: ListingStatus.DRAFT,
          title,
          description: dto.description?.trim() || null,
        },
        include: listingDetailInclude,
      });
    });

    return ListingDetailDto.from(listing);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateListingDto,
  ): Promise<ListingDetailDto> {
    const existing = await this.requireEditable(userId, id);

    const nextType = dto.type ?? existing.property.type;
    const nextTransaction = dto.transactionType ?? existing.transactionType;
    const nextCity =
      dto.city !== undefined
        ? dto.city?.trim() || null
        : existing.property.city;
    const nextTitle =
      dto.title !== undefined
        ? dto.title.trim() ||
          buildListingTitle(nextType, nextTransaction, nextCity)
        : existing.title;

    await this.prisma.$transaction(async (tx) => {
      const propertyData: Prisma.PropertyUpdateInput = {};
      if (dto.type != null) propertyData.type = dto.type;
      if (dto.address !== undefined) {
        propertyData.address = dto.address?.trim() || null;
      }
      if (dto.city !== undefined) propertyData.city = dto.city?.trim() || null;
      if (dto.state !== undefined) {
        propertyData.state = dto.state?.trim() || null;
      }
      if (dto.country !== undefined) {
        propertyData.country = dto.country?.trim() || null;
      }
      if (dto.latitude != null) propertyData.latitude = dto.latitude;
      if (dto.longitude != null) propertyData.longitude = dto.longitude;
      if (dto.propertySize !== undefined) {
        propertyData.propertySize = dto.propertySize;
      }
      if (dto.landSize !== undefined) propertyData.landSize = dto.landSize;
      if (dto.bedrooms !== undefined) propertyData.bedrooms = dto.bedrooms;
      if (dto.bathrooms !== undefined) propertyData.bathrooms = dto.bathrooms;
      if (dto.description !== undefined) {
        propertyData.description = dto.description?.trim() || null;
      }

      if (Object.keys(propertyData).length > 0) {
        await tx.property.update({
          where: { id: existing.propertyId },
          data: propertyData,
        });
      }

      const listingData: Prisma.ListingUpdateInput = {
        title: nextTitle,
      };
      if (dto.transactionType != null) {
        listingData.transactionType = dto.transactionType;
      }
      if (dto.price != null) listingData.price = dto.price;
      if (dto.agencyFee !== undefined) listingData.agencyFee = dto.agencyFee;
      if (dto.legalFee !== undefined) listingData.legalFee = dto.legalFee;
      if (dto.listedBy != null) listingData.listedBy = dto.listedBy;
      if (dto.pricePeriod != null) {
        listingData.pricePeriod = dto.pricePeriod;
      } else if (dto.transactionType != null) {
        listingData.pricePeriod =
          dto.transactionType === 'RENT' || dto.transactionType === 'LEASE'
            ? PricePeriod.PER_YEAR
            : PricePeriod.ONE_OFF;
      }
      if (dto.currency != null) {
        listingData.currency = dto.currency.trim() || 'NGN';
      }
      if (dto.description !== undefined) {
        listingData.description = dto.description?.trim() || null;
      }

      await tx.listing.update({
        where: { id },
        data: listingData,
      });
    });

    return this.findMineById(userId, id);
  }

  async submit(userId: string, id: string): Promise<ListingDetailDto> {
    await this.requireVerifiedLister(userId);
    const listing = await this.requireEditable(userId, id);

    if (toNumber(listing.price) <= 0) {
      throw new BadRequestException('Set a price before submitting');
    }

    const hasImage = listing.media.some(
      (item) => item.mediaType === MediaType.IMAGE,
    );
    if (!hasImage) {
      throw new BadRequestException('Add at least one photo before submitting');
    }

    await this.prisma.listing.update({
      where: { id },
      data: {
        status: ListingStatus.PENDING_REVIEW,
        submittedAt: new Date(),
        reviewNote: null,
        rejectedAt: null,
      },
    });

    return this.findMineById(userId, id);
  }

  private async requireVerifiedLister(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { verificationStatus: true },
    });

    if (user?.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new ForbiddenException(
        'Your account must be verified before you can list a property',
      );
    }
  }

  private async requireEditable(userId: string, id: string) {
    const listing = await this.prisma.listing.findFirst({
      where: { id, userId },
      include: listingDetailInclude,
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (!EDITABLE_STATUSES.includes(listing.status)) {
      throw new BadRequestException('This listing can no longer be edited');
    }

    return listing;
  }
}
