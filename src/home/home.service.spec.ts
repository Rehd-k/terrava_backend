import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PropertyType, TransactionType } from '../generated/client.js';
import { CreatePromoCardDto } from './dto/home.dto.js';
import {
  POPULAR_SEARCH_FALLBACK,
  recommendListings,
  resolvePopularSearches,
  yearsOnPlatform,
  type RecommendationCandidate,
} from './home.logic.js';

function candidate(
  listingId: string,
  overrides: Partial<RecommendationCandidate> = {},
): RecommendationCandidate {
  return {
    listingId,
    city: 'Uyo',
    propertyType: PropertyType.HOUSE,
    transactionType: TransactionType.SALE,
    price: 80_000_000,
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('recommendListings', () => {
  const pool = [
    candidate('viewed', { updatedAt: new Date('2026-03-01T00:00:00Z') }),
    candidate('match', {
      city: 'Uyo',
      price: 90_000_000,
      updatedAt: new Date('2026-02-01T00:00:00Z'),
    }),
    candidate('other-city', {
      city: 'Lagos',
      propertyType: PropertyType.LAND,
      transactionType: TransactionType.RENT,
      price: 2_000_000,
      updatedAt: new Date('2026-04-01T00:00:00Z'),
    }),
  ];

  it('returns no cards for a guest', () => {
    const result = recommendListings(null, [], pool);
    expect(result.mode).toBe('guest');
    expect(result.listings).toEqual([]);
  });

  it('returns the latest listings when a member has not browsed yet', () => {
    const result = recommendListings('user-1', [], pool);
    expect(result.mode).toBe('latest');
    expect(result.listings.map((item) => item.listingId)).toEqual([
      'other-city',
      'viewed',
      'match',
    ]);
  });

  it('prefers homes that match browsing and skips ones already opened', () => {
    const result = recommendListings(
      'user-1',
      [
        {
          listingId: 'viewed',
          city: 'Uyo',
          propertyType: PropertyType.HOUSE,
          transactionType: TransactionType.SALE,
          price: 80_000_000,
        },
      ],
      pool,
    );
    expect(result.mode).toBe('personalized');
    expect(result.listings[0]?.listingId).toBe('match');
    expect(result.listings.map((item) => item.listingId)).not.toContain(
      'viewed',
    );
  });
});

describe('resolvePopularSearches', () => {
  it('uses admin terms even when real searches exist', () => {
    const result = resolvePopularSearches(
      [{ label: 'Ewet Housing', query: 'Ewet' }],
      [{ query: 'uyo duplex' }],
    );
    expect(result).toEqual([{ label: 'Ewet Housing', query: 'Ewet' }]);
  });

  it('falls back to recorded searches, then a fixed list', () => {
    expect(resolvePopularSearches([], [{ query: 'uyo duplex' }])).toEqual([
      { label: 'uyo duplex', query: 'uyo duplex' },
    ]);
    expect(resolvePopularSearches([], [])).toEqual([...POPULAR_SEARCH_FALLBACK]);
  });
});

describe('yearsOnPlatform', () => {
  it('counts months and years on Terrava', () => {
    expect(
      yearsOnPlatform(
        new Date('2026-10-20T00:00:00Z'),
        new Date('2026-11-01T00:00:00Z'),
      ),
    ).toBe('Less than a month on Terrava');
    expect(
      yearsOnPlatform(
        new Date('2026-09-01T00:00:00Z'),
        new Date('2026-11-01T00:00:00Z'),
      ),
    ).toBe('2 months on Terrava');
    expect(
      yearsOnPlatform(
        new Date('2025-11-01T00:00:00Z'),
        new Date('2026-11-01T00:00:00Z'),
      ),
    ).toBe('1 year on Terrava');
    expect(
      yearsOnPlatform(
        new Date('2024-01-01T00:00:00Z'),
        new Date('2026-11-01T00:00:00Z'),
      ),
    ).toBe('2 years on Terrava');
  });
});

describe('CreatePromoCardDto', () => {
  it('rejects a fourth button', async () => {
    const dto = plainToInstance(CreatePromoCardDto, {
      icon: 'home_work',
      title: 'Looking to Sell?',
      body: 'Connect with buyers.',
      buttons: [1, 2, 3, 4].map((index) => ({
        label: `Button ${index}`,
        action: 'SIGN_IN',
      })),
    });
    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'buttons')).toBe(true);
  });
});
