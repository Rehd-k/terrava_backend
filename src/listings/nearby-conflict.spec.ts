import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { PropertyType } from '../generated/client.js';
import {
  assertUnitForMultiProperty,
  conflictsWithNearby,
  displayUnitLabel,
  normalizeUnitLabel,
} from './nearby-conflict.js';

describe('unit labels', () => {
  it('collapses spaces and compares case-insensitively', () => {
    expect(displayUnitLabel('  3b  ')).toBe('3b');
    expect(displayUnitLabel('  flat   3B ')).toBe('flat 3B');
    expect(normalizeUnitLabel('Flat  3B')).toBe('flat 3b');
    expect(normalizeUnitLabel('   ')).toBeNull();
  });

  it('requires a unit for apartments and rooms only', () => {
    expect(() =>
      assertUnitForMultiProperty(PropertyType.APARTMENT, '  '),
    ).toThrow(BadRequestException);
    expect(() =>
      assertUnitForMultiProperty(PropertyType.ROOM, null),
    ).toThrow(BadRequestException);
    expect(() =>
      assertUnitForMultiProperty(PropertyType.HOUSE, null),
    ).not.toThrow();
    expect(() =>
      assertUnitForMultiProperty(PropertyType.APARTMENT, '4A'),
    ).not.toThrow();
  });
});

describe('conflictsWithNearby', () => {
  it('treats any nearby listing as a conflict for a house', () => {
    expect(
      conflictsWithNearby({
        candidateType: PropertyType.HOUSE,
        candidateUnit: null,
        nearbyType: PropertyType.APARTMENT,
        nearbyUnit: '3B',
      }),
    ).toBe(true);
  });

  it('allows a different flat in the same building', () => {
    expect(
      conflictsWithNearby({
        candidateType: PropertyType.APARTMENT,
        candidateUnit: '4A',
        nearbyType: PropertyType.ROOM,
        nearbyUnit: '3B',
      }),
    ).toBe(false);
  });

  it('conflicts when the flat number matches after normalization', () => {
    expect(
      conflictsWithNearby({
        candidateType: PropertyType.APARTMENT,
        candidateUnit: 'Flat  3B',
        nearbyType: PropertyType.APARTMENT,
        nearbyUnit: 'flat 3b',
      }),
    ).toBe(true);
  });

  it('conflicts when a flat is dropped on a house', () => {
    expect(
      conflictsWithNearby({
        candidateType: PropertyType.ROOM,
        candidateUnit: '2',
        nearbyType: PropertyType.LAND,
        nearbyUnit: null,
      }),
    ).toBe(true);
  });
});
