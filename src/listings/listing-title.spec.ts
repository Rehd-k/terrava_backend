import { describe, expect, it } from 'vitest';
import { PropertyType, TransactionType } from '../generated/client.js';
import { buildListingTitle } from './listing-title.js';

describe('buildListingTitle', () => {
  it('uses type and intent without a city', () => {
    expect(buildListingTitle(PropertyType.HOUSE, TransactionType.SALE)).toBe(
      'House for sale',
    );
  });

  it('appends a city when present', () => {
    expect(
      buildListingTitle(PropertyType.LAND, TransactionType.LEASE, 'Topanga'),
    ).toBe('Land for lease in Topanga');
  });
});
