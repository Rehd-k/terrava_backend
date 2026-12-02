import { describe, expect, it } from 'vitest';
import { resetDeliveryPlan, whatsappDestination } from './whatsapp.service.js';

describe('whatsappDestination', () => {
  it('rewrites a local Nigerian number to a WhatsApp destination', () => {
    expect(whatsappDestination('0803 123 4567')).toBe('2348031234567');
  });

  it('keeps a number that already has a country code', () => {
    expect(whatsappDestination('+2348031234567')).toBe('2348031234567');
  });

  it('returns null when the number is missing or too short', () => {
    expect(whatsappDestination(null)).toBeNull();
    expect(whatsappDestination('12345')).toBeNull();
  });
});

describe('resetDeliveryPlan', () => {
  it('logs the code when WhatsApp is not configured', () => {
    expect(
      resetDeliveryPlan({
        phone: '08031234567',
        whatsappConfigured: false,
      }),
    ).toEqual({ kind: 'log', reason: 'WhatsApp is not configured' });
  });

  it('logs the code when the account has no WhatsApp number', () => {
    expect(
      resetDeliveryPlan({ phone: null, whatsappConfigured: true }),
    ).toEqual({ kind: 'log', reason: 'no WhatsApp number on the account' });
  });

  it('sends on WhatsApp when credentials and a number are both set', () => {
    expect(
      resetDeliveryPlan({ phone: '08031234567', whatsappConfigured: true }),
    ).toEqual({ kind: 'whatsapp', to: '2348031234567' });
  });
});
