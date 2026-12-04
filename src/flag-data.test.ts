import { describe, expect, it } from 'vitest';
import { FLAGWATCH_URL, transformFlagData } from './flag-data';

/** What the service answered on a day with no order in force. */
const FULL_STAFF = {
  flag_id: 'US',
  jurisdiction_id: 'US',
  position: 'full_staff',
  reason: 'No active lowering order found.',
  at: 1796409697.97,
  orders: [],
  exceptions: [],
  sources: [{ id: 'us-official', name: 'White House presidential actions', state: 'Up to date' }],
  override: null,
  observations: [],
};

/** An order as the service keeps it (its order 27), inside a half-staff answer. */
const HALF_STAFF = {
  ...FULL_STAFF,
  position: 'half_staff',
  reason: 'Passing of Dolores Huerta, labor leader and civil rights activist',
  orders: [{
    id: 27,
    action: 'half_staff',
    authority: 'US-CA',
    reason: 'Passing of Dolores Huerta, labor leader and civil rights activist',
    url: 'https://www.gov.ca.gov/2026/10/28/example/',
    start: '2026-10-28T00:00:00-07:00',
    end: null,
  }],
};

describe('transformFlagData', () => {
  it('asks the address the service answers on', () => {
    expect(FLAGWATCH_URL).toBe('https://flagwatch.net/api/v2/status');
  });

  it('reads a day with no order as full staff, with no reason to show', () => {
    expect(transformFlagData(FULL_STAFF)).toEqual({ status: 'full-staff' });
  });

  it('reads a lowering order as half-staff with its reason, issuer and link', () => {
    expect(transformFlagData(HALF_STAFF)).toEqual({
      status: 'half-staff',
      reason: 'Passing of Dolores Huerta, labor leader and civil rights activist',
      orderFrom: 'US-CA',
      url: 'https://www.gov.ca.gov/2026/10/28/example/',
    });
  });

  it('falls back to the answer\'s own reason when no order is listed', () => {
    expect(transformFlagData({ position: 'half_staff', reason: 'Peace Officers Memorial Day', orders: [] })).toEqual({
      status: 'half-staff',
      reason: 'Peace Officers Memorial Day',
      orderFrom: undefined,
      url: undefined,
    });
  });

  it('prefers the half-staff order when another kind is listed first', () => {
    const answer = { position: 'half_staff', orders: [{ action: 'full_staff', reason: 'Other' }, { action: 'half_staff', reason: 'The one' }] };
    expect(transformFlagData(answer).reason).toBe('The one');
  });

  it('refuses an answer that does not say where the flag is', () => {
    expect(() => transformFlagData({ items: [] })).toThrow();
    expect(() => transformFlagData({ detail: 'Not Found' })).toThrow();
    expect(() => transformFlagData(null)).toThrow();
  });
});
