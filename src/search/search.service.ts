import { Injectable } from '@nestjs/common';
import { HomeActivityService } from '../home/home-activity.service.js';
import { MapListingPinDto } from '../listings/dto/map-listing-pin.dto.js';
import {
  buildApprovedListingWhere,
  listingPinInclude,
} from '../listings/listing-query.builder.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SearchQueryDto } from './dto/search-query.dto.js';

@Injectable()
export class SearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: HomeActivityService,
  ) {}

  async search(
    query: SearchQueryDto,
    userId?: string | null,
  ): Promise<MapListingPinDto[]> {
    const hasBounds =
      query.minLat != null &&
      query.maxLat != null &&
      query.minLng != null &&
      query.maxLng != null;

    const listings = await this.prisma.listing.findMany({
      where: buildApprovedListingWhere({
        ...(hasBounds
          ? {
              minLat: query.minLat,
              maxLat: query.maxLat,
              minLng: query.minLng,
              maxLng: query.maxLng,
            }
          : {}),
        transactionType: query.transactionType,
        propertyType: query.propertyType,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        bedrooms: query.bedrooms,
        bathrooms: query.bathrooms,
        q: query.q,
      }),
      include: listingPinInclude,
      take: Math.min(query.limit ?? 50, 100),
      orderBy: { updatedAt: 'desc' },
    });

    await this.activity.recordSearch(query.q, userId);
    return listings.map((listing) => MapListingPinDto.from(listing));
  }
}
