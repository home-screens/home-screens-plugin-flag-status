/**
 * Reading FlagWatch's answer.
 *
 * `GET https://flagwatch.net/api/v2/status` says where the US flag stands
 * right now (`position`), why, and which lowering orders are in force. The
 * service works out the dates itself, so nothing here compares dates.
 */

export const FLAGWATCH_URL = 'https://flagwatch.net/api/v2/status';

export interface FlagData {
  status: 'full-staff' | 'half-staff';
  reason?: string;
  orderFrom?: string;
  url?: string;
}

interface FlagWatchOrder {
  action?: unknown;
  reason?: unknown;
  authority?: unknown;
  url?: unknown;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/**
 * FlagWatch's status answer as the card's own shape. Throws when the answer
 * does not say where the flag is, so the card shows that it could not load
 * rather than a full-staff flag it has no word for.
 */
export function transformFlagData(raw: unknown): FlagData {
  const answer = (raw && typeof raw === 'object' ? raw : {}) as {
    position?: unknown;
    reason?: unknown;
    orders?: unknown;
  };
  const position = text(answer.position);
  if (!position) throw new Error('FlagWatch did not say where the flag is');
  if (position !== 'half_staff') return { status: 'full-staff' };

  const orders = (Array.isArray(answer.orders) ? answer.orders : []) as FlagWatchOrder[];
  const order = orders.find((o) => o && o.action === 'half_staff') ?? orders[0];
  return {
    status: 'half-staff',
    reason: text(order?.reason) ?? text(answer.reason),
    orderFrom: text(order?.authority),
    url: text(order?.url),
  };
}
