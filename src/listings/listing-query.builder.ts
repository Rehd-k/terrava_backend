import {
  ListingStatus,
  type Prisma,
  type PropertyType,
  type TransactionType,
} from '../generated/client.js';

export type ApprovedListingFilters = {
  minLat?: number;
  maxLat?: number;
  minLng?: number;
  maxLng?: number;
  transactionType?: TransactionType;
  transactionTypes?: TransactionType[];
  propertyType?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  q?: string;
};

export function buildApprovedListingWhere(
  filters: ApprovedListingFilters,
): Prisma.ListingWhereInput {
  const propertyWhere: Prisma.PropertyWhereInput = {};

  if (
    filters.minLat != null &&
    filters.maxLat != null &&
    filters.minLng != null &&
    filters.maxLng != null
  ) {
    propertyWhere.latitude = { gte: filters.minLat, lte: filters.maxLat };
    propertyWhere.longitude = { gte: filters.minLng, lte: filters.maxLng };
  }

  if (filters.propertyType) {
    propertyWhere.type = filters.propertyType;
  }

  if (filters.bedrooms != null) {
    propertyWhere.bedrooms = { gte: filters.bedrooms };
  }

  if (filters.bathrooms != null) {
    propertyWhere.bathrooms = { gte: filters.bathrooms };
  }

  const where: Prisma.ListingWhereInput = {
    status: ListingStatus.APPROVED,
  };

  if (filters.transactionTypes?.length) {
    where.transactionType = { in: filters.transactionTypes };
  } else if (filters.transactionType) {
    where.transactionType = filters.transactionType;
  }

  if (filters.minPrice != null || filters.maxPrice != null) {
    where.price = {
      ...(filters.minPrice != null ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice != null ? { lte: filters.maxPrice } : {}),
    };
  }

  const q = filters.q?.trim();
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { property: { is: { city: { contains: q, mode: 'insensitive' } } } },
      { property: { is: { address: { contains: q, mode: 'insensitive' } } } },
      { property: { is: { state: { contains: q, mode: 'insensitive' } } } },
      { property: { is: { country: { contains: q, mode: 'insensitive' } } } },
    ];
  }

  if (Object.keys(propertyWhere).length > 0) {
    where.property = { is: propertyWhere };
  }

  return where;
}

export const listingPinInclude = {
  property: true,
  media: {
    orderBy: { sortOrder: 'asc' as const },
  },
} satisfies Prisma.ListingInclude;

export const listingDetailInclude = {
  property: true,
  media: {
    orderBy: { sortOrder: 'asc' as const },
  },
  user: true,
  _count: {
    select: { savedBy: true },
  },
} satisfies Prisma.ListingInclude;
