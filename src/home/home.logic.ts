import { PropertyType, TransactionType } from '../generated/client.js';

export const PROMO_ICONS = [
  'home_work',
  'real_estate_agent',
  'apartment',
  'landscape',
  'key',
  'sell',
  'campaign',
  'villa',
  'holiday_village',
  'location_city',
] as const;

export type PromoIcon = (typeof PROMO_ICONS)[number];

export const HERO_FALLBACK_HEADLINES = [
  "Explore the world's finest homes",
  'Find your next home',
  'The best homes, gathered for you',
] as const;

export const POPULAR_SEARCH_FALLBACK = [
  { label: 'Homes for sale', query: 'Homes for sale' },
  { label: 'Land for sale', query: 'Land for sale' },
  { label: 'Apartments for rent', query: 'Apartments for rent' },
  { label: 'Commercial property', query: 'Commercial property' },
] as const;

export const BUILTIN_SELL_CARD = {
  id: 'builtin-sell',
  icon: 'home_work' as const,
  title: 'Looking to Sell?',
  body: 'Connect with millions of discerning property buyers, affluent clients and premier investors around the nation.',
  sortOrder: 0,
  buttons: [
    {
      id: 'builtin-sell-start',
      label: 'Get started now',
      action: 'LIST_PROPERTY' as const,
      value: null,
      sortOrder: 0,
    },
    {
      id: 'builtin-sell-value',
      label: 'Get free property valuation',
      action: 'LIST_PROPERTY' as const,
      value: null,
      sortOrder: 1,
    },
  ],
};

export type ViewSignal = {
  listingId: string;
  city: string | null;
  propertyType: PropertyType;
  transactionType: TransactionType;
  price: number;
};

export type RecommendationCandidate = ViewSignal & {
  updatedAt: Date;
};

export type RecommendationMode = 'guest' | 'personalized' | 'latest';

export function normalizeSearchQuery(query: string): string {
  return query.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function yearsOnPlatform(createdAt: Date, now = new Date()): string {
  let months =
    (now.getFullYear() - createdAt.getFullYear()) * 12 +
    (now.getMonth() - createdAt.getMonth());
  if (now.getDate() < createdAt.getDate()) months -= 1;
  months = Math.max(0, months);
  if (months < 1) return 'Less than a month on Terrava';
  if (months < 12) {
    return months === 1 ? '1 month on Terrava' : `${months} months on Terrava`;
  }
  const years = Math.floor(months / 12);
  return years === 1 ? '1 year on Terrava' : `${years} years on Terrava`;
}

export function resolvePopularSearches<T extends { label: string; query: string }>(
  adminTerms: T[],
  events: { query: string }[],
): { label: string; query: string }[] {
  if (adminTerms.length > 0) {
    return adminTerms.map((term) => ({
      label: term.label,
      query: term.query,
    }));
  }
  if (events.length > 0) {
    return events.map((event) => ({
      label: event.query,
      query: event.query,
    }));
  }
  return POPULAR_SEARCH_FALLBACK.map((term) => ({ ...term }));
}

function counts(values: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const value of values) {
    map.set(value, (map.get(value) ?? 0) + 1);
  }
  return map;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2;
  }
  return sorted[mid]!;
}

function byRecent<T extends { updatedAt: Date }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
}

export function recommendListings<T extends RecommendationCandidate>(
  userId: string | null | undefined,
  views: ViewSignal[],
  candidates: T[],
  limit = 6,
): { mode: RecommendationMode; listings: T[] } {
  if (!userId) {
    return { mode: 'guest', listings: [] };
  }

  const recent = byRecent(candidates);
  if (views.length === 0) {
    return { mode: 'latest', listings: recent.slice(0, limit) };
  }

  const viewed = new Set(views.map((view) => view.listingId));
  const cities = counts(
    views.map((view) => view.city).filter((city): city is string => !!city),
  );
  const types = counts(views.map((view) => view.propertyType));
  const transactions = counts(views.map((view) => view.transactionType));
  const price = median(views.map((view) => view.price));

  const ranked = candidates
    .filter((candidate) => !viewed.has(candidate.listingId))
    .map((candidate) => {
      let score = 0;
      if (candidate.city && cities.has(candidate.city)) {
        score += cities.get(candidate.city) ?? 0;
      }
      score += types.get(candidate.propertyType) ?? 0;
      score += transactions.get(candidate.transactionType) ?? 0;
      if (
        price > 0 &&
        candidate.price >= price * 0.7 &&
        candidate.price <= price * 1.3
      ) {
        score += views.length;
      }
      return { candidate, score };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.candidate.updatedAt.getTime() - a.candidate.updatedAt.getTime(),
    );

  const picked = ranked
    .filter((row) => row.score > 0)
    .slice(0, limit)
    .map((row) => row.candidate);

  if (picked.length < 3) {
    const chosen = new Set(picked.map((item) => item.listingId));
    for (const row of ranked) {
      if (picked.length >= limit) break;
      if (chosen.has(row.candidate.listingId)) continue;
      picked.push(row.candidate);
      chosen.add(row.candidate.listingId);
    }
  }

  return { mode: 'personalized', listings: picked.slice(0, limit) };
}
