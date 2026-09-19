import { PropertyType, TransactionType } from '../generated/client.js';

const TYPE_LABELS: Record<PropertyType, string> = {
  [PropertyType.LAND]: 'Land',
  [PropertyType.HOUSE]: 'House',
  [PropertyType.APARTMENT]: 'Apartment',
  [PropertyType.ROOM]: 'Room',
  [PropertyType.COMMERCIAL]: 'Commercial',
  [PropertyType.OTHER]: 'Property',
};

const INTENT_LABELS: Record<TransactionType, string> = {
  [TransactionType.SALE]: 'sale',
  [TransactionType.RENT]: 'rent',
  [TransactionType.LEASE]: 'lease',
};

export function buildListingTitle(
  type: PropertyType,
  transactionType: TransactionType,
  city?: string | null,
): string {
  const base = `${TYPE_LABELS[type]} for ${INTENT_LABELS[transactionType]}`;
  const place = city?.trim();
  return place ? `${base} in ${place}` : base;
}
