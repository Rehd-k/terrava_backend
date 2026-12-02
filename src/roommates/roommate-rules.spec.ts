import { describe, expect, it } from 'vitest';
import { RoommateRole } from '../generated/client.js';
import {
  formatMoveInMonth,
  normalizePassReason,
  normalizePublish,
  oppositeRole,
  roommatePairKey,
} from './roommate-rules.js';

const now = new Date('2026-10-10T12:00:00.000Z');

describe('roommate rules', () => {
  it('pairs two accounts in one stable order', () => {
    expect(roommatePairKey('b', 'a')).toBe(roommatePairKey('a', 'b'));
    expect(oppositeRole(RoommateRole.NEED_PLACE)).toBe(RoommateRole.HAVE_PLACE);
  });

  it('accepts a seeker profile and drops a listing link', () => {
    const result = normalizePublish(
      {
        role: RoommateRole.NEED_PLACE,
        area: '  Yaba, Lagos  ',
        radiusKm: 15,
        monthlyAmount: 80000,
        moveInMonth: '2026-11',
        bio: '  Quiet and tidy.  ',
      },
      now,
    );
    expect(result).toMatchObject({
      area: 'Yaba, Lagos',
      radiusKm: 15,
      bio: 'Quiet and tidy.',
      listingId: null,
    });
  });

  it('rejects a past move-in month and a radius on someone who has a place', () => {
    expect(
      normalizePublish(
        {
          role: RoommateRole.HAVE_PLACE,
          area: 'Lekki',
          monthlyAmount: 120000,
          moveInMonth: '2026-09',
        },
        now,
      ),
    ).toEqual({
      error: 'Move-in month must be this month or within the next 12 months',
    });

    expect(
      normalizePublish(
        {
          role: RoommateRole.HAVE_PLACE,
          area: 'Lekki',
          radiusKm: 5,
          monthlyAmount: 120000,
          moveInMonth: '2026-10',
        },
        now,
      ),
    ).toEqual({
      error: 'A roommate who has a place does not set a radius',
    });
  });

  it('keeps a pass reason optional and short', () => {
    expect(normalizePassReason('  ')).toBeNull();
    expect(normalizePassReason('  Budget is too high  ')).toBe(
      'Budget is too high',
    );
    expect(normalizePassReason('x'.repeat(281))).toEqual({
      error: 'Reason must be 280 characters or fewer',
    });
  });

  it('formats a calendar month without a day', () => {
    expect(formatMoveInMonth(new Date(Date.UTC(2026, 9, 1)))).toBe('2026-10');
  });
});
