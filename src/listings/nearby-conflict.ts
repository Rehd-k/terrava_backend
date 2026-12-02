import { BadRequestException } from '@nestjs/common';
import {
  ListingStatus,
  Prisma,
  PropertyType,
  type PrismaClient,
} from '../generated/client.js';

/** Pins inside this radius are the same place, including a small coordinate nudge. */
export const NEARBY_LISTING_RADIUS_M = 30;

const MULTI_UNIT_TYPES = new Set<PropertyType>([
  PropertyType.APARTMENT,
  PropertyType.ROOM,
]);

const OCCUPYING_STATUSES: ListingStatus[] = [
  ListingStatus.DRAFT,
  ListingStatus.PENDING_REVIEW,
  ListingStatus.APPROVED,
  ListingStatus.CHANGES_REQUESTED,
];

export type NearbyListingConflict = {
  id: string;
  title: string;
  address: string | null;
  unitLabel: string | null;
  type: PropertyType;
  status: ListingStatus;
  distanceMeters: number;
};

type NearbyRow = {
  id: string;
  title: string;
  address: string | null;
  unitLabel: string | null;
  type: PropertyType;
  status: ListingStatus;
  distanceMeters: number | string;
};

export function isMultiUnitType(type: PropertyType): boolean {
  return MULTI_UNIT_TYPES.has(type);
}

/** Trim and collapse spaces, keeping the label's original casing for display. */
export function displayUnitLabel(
  value: string | null | undefined,
): string | null {
  if (value == null) return null;
  const display = value.trim().replace(/\s+/g, ' ');
  return display.length === 0 ? null : display;
}

export function normalizeUnitLabel(
  value: string | null | undefined,
): string | null {
  return displayUnitLabel(value)?.toLowerCase() ?? null;
}

export function assertUnitForMultiProperty(
  type: PropertyType,
  unitLabel: string | null | undefined,
): void {
  if (isMultiUnitType(type) && normalizeUnitLabel(unitLabel) == null) {
    throw new BadRequestException('Enter the flat or room number.');
  }
}

/**
 * Houses, land, and other single properties conflict with anything nearby.
 * Apartments and rooms conflict with a single property, or with the same unit.
 */
export function conflictsWithNearby(input: {
  candidateType: PropertyType;
  candidateUnit: string | null | undefined;
  nearbyType: PropertyType;
  nearbyUnit: string | null | undefined;
}): boolean {
  if (!isMultiUnitType(input.candidateType)) {
    return true;
  }
  if (!isMultiUnitType(input.nearbyType)) {
    return true;
  }
  const candidateUnit = normalizeUnitLabel(input.candidateUnit);
  const nearbyUnit = normalizeUnitLabel(input.nearbyUnit);
  return candidateUnit != null && candidateUnit === nearbyUnit;
}

export async function findNearbyListingConflicts(
  db: PrismaClient,
  input: {
    latitude: number;
    longitude: number;
    type: PropertyType;
    unitLabel: string | null | undefined;
    excludeListingId?: string;
  },
): Promise<NearbyListingConflict[]> {
  const excludeFilter = input.excludeListingId
    ? Prisma.sql`AND l.id <> ${input.excludeListingId}`
    : Prisma.empty;

  const rows = await db.$queryRaw<NearbyRow[]>`
    SELECT
      l.id,
      l.title,
      l.status::text AS status,
      p.address,
      p."unitLabel" AS "unitLabel",
      p.type::text AS type,
      ST_Distance(
        p.location::geography,
        ST_SetSRID(ST_MakePoint(${input.longitude}, ${input.latitude}), 4326)::geography
      ) AS "distanceMeters"
    FROM "Listing" l
    INNER JOIN "Property" p ON p.id = l."propertyId"
    WHERE l.status::text IN (${Prisma.join(OCCUPYING_STATUSES)})
      ${excludeFilter}
      AND p.location IS NOT NULL
      AND ST_DWithin(
        p.location::geography,
        ST_SetSRID(ST_MakePoint(${input.longitude}, ${input.latitude}), 4326)::geography,
        ${NEARBY_LISTING_RADIUS_M}
      )
  `;

  return rows
    .filter((row) =>
      conflictsWithNearby({
        candidateType: input.type,
        candidateUnit: input.unitLabel,
        nearbyType: row.type,
        nearbyUnit: row.unitLabel,
      }),
    )
    .map((row) => ({
      id: row.id,
      title: row.title,
      address: row.address,
      unitLabel: row.unitLabel,
      type: row.type,
      status: row.status,
      distanceMeters: Math.round(Number(row.distanceMeters)),
    }));
}
