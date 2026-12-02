import { RoommateRole } from '../generated/client.js';

export const ROOMMATE_PAGE_SIZE = 20;
export const RADIUS_OPTIONS = [5, 15, 30] as const;
export const MAX_MONTHLY_AMOUNT = 999_999_999_999;

export type PublishDraft = {
  role: RoommateRole;
  area: string;
  radiusKm?: number | null;
  monthlyAmount: number;
  moveInMonth: string;
  bio?: string | null;
  listingId?: string | null;
};

export type NormalizedPublish = {
  role: RoommateRole;
  area: string;
  radiusKm: number | null;
  monthlyAmount: number;
  moveInMonth: Date;
  bio: string | null;
  listingId: string | null;
};

export function oppositeRole(role: RoommateRole): RoommateRole {
  return role === RoommateRole.NEED_PLACE
    ? RoommateRole.HAVE_PLACE
    : RoommateRole.NEED_PLACE;
}

export function roommatePairKey(a: string, b: string): string {
  return [a, b].sort().join(':');
}

export function formatMoveInMonth(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function normalizePublish(
  draft: PublishDraft,
  now = new Date(),
): NormalizedPublish | { error: string } {
  const area = draft.area.trim();
  if (!area) {
    return { error: 'Add the area you mean' };
  }
  if (area.length > 80) {
    return { error: 'Area must be 80 characters or fewer' };
  }

  if (!Number.isInteger(draft.monthlyAmount) || draft.monthlyAmount < 1) {
    return { error: 'Enter a whole naira amount of at least 1' };
  }
  if (draft.monthlyAmount > MAX_MONTHLY_AMOUNT) {
    return { error: 'That monthly amount is too large' };
  }

  const moveIn = parseMoveInMonth(draft.moveInMonth, now);
  if ('error' in moveIn) {
    return moveIn;
  }

  const bio = draft.bio?.trim() ?? '';
  if (bio.length > 280) {
    return { error: 'Bio must be 280 characters or fewer' };
  }

  if (draft.role === RoommateRole.NEED_PLACE) {
    if (
      draft.radiusKm == null ||
      !RADIUS_OPTIONS.includes(draft.radiusKm as (typeof RADIUS_OPTIONS)[number])
    ) {
      return { error: 'Pick a radius of 5, 15, or 30 km' };
    }
    if (draft.listingId) {
      return { error: 'A roommate who needs a place cannot link a listing' };
    }
    return {
      role: draft.role,
      area,
      radiusKm: draft.radiusKm,
      monthlyAmount: draft.monthlyAmount,
      moveInMonth: moveIn,
      bio: bio || null,
      listingId: null,
    };
  }

  if (draft.radiusKm != null) {
    return { error: 'A roommate who has a place does not set a radius' };
  }

  return {
    role: draft.role,
    area,
    radiusKm: null,
    monthlyAmount: draft.monthlyAmount,
    moveInMonth: moveIn,
    bio: bio || null,
    listingId: draft.listingId?.trim() || null,
  };
}

export function normalizePassReason(
  reason: string | null | undefined,
): string | null | { error: string } {
  const text = reason?.trim() ?? '';
  if (!text) {
    return null;
  }
  if (text.length > 280) {
    return { error: 'Reason must be 280 characters or fewer' };
  }
  return text;
}

function parseMoveInMonth(
  value: string,
  now: Date,
): Date | { error: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) {
    return { error: 'Move-in month must be YYYY-MM' };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    return { error: 'Move-in month must be YYYY-MM' };
  }

  const cursor = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const target = year * 12 + (month - 1);
  if (target < cursor || target > cursor + 12) {
    return {
      error: 'Move-in month must be this month or within the next 12 months',
    };
  }

  return new Date(Date.UTC(year, month - 1, 1));
}
