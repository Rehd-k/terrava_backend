import { BadRequestException } from '@nestjs/common';

/** Earth-radius haversine distance in meters. */
export function distanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(a));
}

/** Max allowed distance between device GPS and property pin. */
export const PRESENCE_MAX_DISTANCE_M = 150;

/** Reject readings worse than this horizontal accuracy. */
export const PRESENCE_MAX_ACCURACY_M = 75;

/** Presence snapshot must be this fresh. */
export const PRESENCE_MAX_AGE_MS = 10 * 60 * 1000;

export type PresenceSnapshot = {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  capturedAt: Date;
};

export function assertOnSitePresence(
  propertyLat: number,
  propertyLng: number,
  presence: PresenceSnapshot,
  now = new Date(),
): void {
  const ageMs = now.getTime() - presence.capturedAt.getTime();
  if (Number.isNaN(ageMs) || ageMs < 0 || ageMs > PRESENCE_MAX_AGE_MS) {
    throw new BadRequestException(
      'Refresh your location and try again from the property.',
    );
  }

  if (presence.accuracyMeters > PRESENCE_MAX_ACCURACY_M) {
    throw new BadRequestException(
      'GPS accuracy is too low. Move outdoors near the property and try again.',
    );
  }

  const distance = distanceMeters(
    propertyLat,
    propertyLng,
    presence.latitude,
    presence.longitude,
  );

  if (distance > PRESENCE_MAX_DISTANCE_M) {
    throw new BadRequestException(
      `You must be at the property to list it (about ${Math.round(distance)}m away).`,
    );
  }
}
