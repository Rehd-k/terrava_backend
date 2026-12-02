import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ListingStatus,
  MediaType,
  PricePeriod,
  Prisma,
  VerificationStatus,
} from '../generated/client.js';
import { HomeActivityService } from '../home/home-activity.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateListingDto } from './dto/create-listing.dto.js';
import { ListingDetailDto } from './dto/listing-detail.dto.js';
import type { ListingMapQueryDto } from './dto/listing-map-query.dto.js';
import { MapListingPinDto } from './dto/map-listing-pin.dto.js';
import { OwnerListingDto } from './dto/owner-listing.dto.js';
import type { PresenceAttestationDto } from './dto/presence-attestation.dto.js';
import type { UpdateListingDto } from './dto/update-listing.dto.js';
import {
  buildApprovedListingWhere,
  listingDetailInclude,
  listingPinInclude,
} from './listing-query.builder.js';
import { buildListingTitle } from './listing-title.js';
import {
  assertUnitForMultiProperty,
  displayUnitLabel,
  findNearbyListingConflicts,
} from './nearby-conflict.js';
import { assertOnSitePresence } from './presence.js';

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

function sanitizeAmenities(values: string[] | undefined): string[] | undefined {
  if (values === undefined) return undefined;
  const seen = new Set<string>();
  const amenities: string[] = [];
  for (const raw of values) {
    const id = raw.trim();
    if (!id || id.length > 40 || seen.has(id)) continue;
    seen.add(id);
    amenities.push(id);
    if (amenities.length >= 40) break;
  }
  return amenities;
}

@Injectable()
export class ListingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: HomeActivityService,
  ) {}

  async findMapPins(query: ListingMapQueryDto): Promise<MapListingPinDto[]> {
    const limit = Math.min(query.limit ?? 200, 200);
    const useRadius =
      query.lat != null && query.lng != null && query.radiusM != null;

    const nearbyIds = useRadius
      ? await this.approvedIdsWithinRadius(
          query.lng!,
          query.lat!,
          query.radiusM!,
          limit,
        )
      : null;

    if (nearbyIds && nearbyIds.length === 0) {
      return [];
    }

    const listings = await this.prisma.listing.findMany({
      where: {
        ...buildApprovedListingWhere({
          minLat: useRadius ? undefined : query.minLat,
          maxLat: useRadius ? undefined : query.maxLat,
          minLng: useRadius ? undefined : query.minLng,
          maxLng: useRadius ? undefined : query.maxLng,
          transactionType: query.transactionType,
          transactionTypes: query.transactionTypes,
          propertyType: query.propertyType,
          minPrice: query.minPrice,
          maxPrice: query.maxPrice,
          bedrooms: query.bedrooms,
          bathrooms: query.bathrooms,
          q: query.q,
        }),
        ...(nearbyIds ? { id: { in: nearbyIds } } : {}),
      },
      include: listingPinInclude,
      take: limit,
      orderBy: { updatedAt: 'desc' },
    });
    return listings.map((listing) => MapListingPinDto.from(listing));
  }

  private async approvedIdsWithinRadius(
    lng: number,
    lat: number,
    radiusM: number,
    limit: number,
  ): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT l.id
      FROM "Listing" l
      INNER JOIN "Property" p ON p.id = l."propertyId"
      WHERE l.status::text = 'APPROVED'
        AND p.location IS NOT NULL
        AND ST_DWithin(
          p.location::geography,
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
          ${radiusM}
        )
      ORDER BY ST_Distance(
        p.location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )
      LIMIT ${Math.trunc(limit)}::int
    `;
    return rows.map((row) => row.id);
  }

  async findApprovedById(
    id: string,
    userId?: string | null,
  ): Promise<ListingDetailDto> {
    const listing = await this.prisma.listing.findFirst({
      where: { id, status: ListingStatus.APPROVED },
      include: listingDetailInclude,
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (userId) {
      await this.activity.recordView(userId, listing.id);
    }

    await this.prisma.$executeRaw`
      UPDATE "Listing"
      SET "viewCount" = "viewCount" + 1
      WHERE "id" = ${listing.id}
    `;

    return ListingDetailDto.from(listing, listing.viewCount + 1);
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
    this.requirePresence(dto.latitude, dto.longitude, dto.presence);

    const title =
      dto.title?.trim() ||
      buildListingTitle(dto.type, dto.transactionType, dto.city);
    const unitLabel = displayUnitLabel(dto.unitLabel);
    assertUnitForMultiProperty(dto.type, unitLabel);
    await this.assertNoUnacknowledgedConflict(dto, unitLabel);

    const listing = await this.prisma.$transaction(async (tx) => {
      const property = await tx.property.create({
        data: {
          createdById: userId,
          type: dto.type,
          address: dto.address?.trim() || null,
          unitLabel,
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
          amenities: sanitizeAmenities(dto.amenities) ?? [],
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

    const nextLat = dto.latitude ?? toNumber(existing.property.latitude);
    const nextLng = dto.longitude ?? toNumber(existing.property.longitude);
    const coordsChanged =
      (dto.latitude != null &&
        Math.abs(dto.latitude - toNumber(existing.property.latitude)) >
          0.00005) ||
      (dto.longitude != null &&
        Math.abs(dto.longitude - toNumber(existing.property.longitude)) >
          0.00005);

    if (coordsChanged) {
      if (!dto.presence) {
        throw new BadRequestException(
          'Confirm you are at the property before updating its location.',
        );
      }
      this.requirePresence(nextLat, nextLng, dto.presence);
    }

    const nextType = dto.type ?? existing.property.type;
    const nextUnit =
      dto.unitLabel !== undefined
        ? displayUnitLabel(dto.unitLabel)
        : existing.property.unitLabel;
    assertUnitForMultiProperty(nextType, nextUnit);
    await this.assertNoUnacknowledgedConflict(
      {
        latitude: nextLat,
        longitude: nextLng,
        type: nextType,
        acknowledgeNearbyConflict: dto.acknowledgeNearbyConflict,
      },
      nextUnit,
      id,
    );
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
      if (dto.unitLabel !== undefined) {
        propertyData.unitLabel = displayUnitLabel(dto.unitLabel);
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
      if (dto.amenities !== undefined) {
        propertyData.amenities = sanitizeAmenities(dto.amenities) ?? [];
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

  async submit(
    userId: string,
    id: string,
    presence: PresenceAttestationDto,
  ): Promise<ListingDetailDto> {
    await this.requireVerifiedLister(userId);
    const listing = await this.requireEditable(userId, id);
    this.requirePresence(
      toNumber(listing.property.latitude),
      toNumber(listing.property.longitude),
      presence,
    );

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

  private async assertNoUnacknowledgedConflict(
    input: {
      latitude: number;
      longitude: number;
      type: CreateListingDto['type'];
      acknowledgeNearbyConflict?: boolean;
    },
    unitLabel: string | null,
    excludeListingId?: string,
  ): Promise<void> {
    if (input.acknowledgeNearbyConflict) return;

    const nearby = await findNearbyListingConflicts(this.prisma, {
      latitude: input.latitude,
      longitude: input.longitude,
      type: input.type,
      unitLabel,
      excludeListingId,
    });
    if (nearby.length === 0) return;

    throw new ConflictException({
      message:
        'Another listing is already near this location. Confirm if this is a different property.',
      code: 'NEARBY_LISTING',
      nearby,
    });
  }

  private requirePresence(
    propertyLat: number,
    propertyLng: number,
    presence: PresenceAttestationDto,
  ): void {
    assertOnSitePresence(propertyLat, propertyLng, {
      latitude: presence.presenceLatitude,
      longitude: presence.presenceLongitude,
      accuracyMeters: presence.presenceAccuracyMeters,
      capturedAt: presence.presenceCapturedAt,
    });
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
