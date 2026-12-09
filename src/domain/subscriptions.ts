import { addDays, addMonths, daysBetween } from './dates';
import type { Cents, IsoDay, Subscription, SubscriptionPeriod } from './types';

const PER_YEAR: Record<SubscriptionPeriod, number> = {
  weekly: 52,
  monthly: 12,
  quarterly: 4,
  yearly: 1,
};

/** What a subscription costs per month on average (weekly 10 € -> 43,33 €). */
export function monthlyEquivalent(sub: Pick<Subscription, 'amount' | 'period'>): Cents {
  return Math.round((sub.amount * PER_YEAR[sub.period]) / 12);
}

export function yearlyCost(sub: Pick<Subscription, 'amount' | 'period'>): Cents {
  return sub.amount * PER_YEAR[sub.period];
}

/** The charge after `day`. */
export function nextChargeAfter(day: IsoDay, period: SubscriptionPeriod, anchorDay?: number): IsoDay {
  switch (period) {
    case 'weekly':
      return addDays(day, 7);
    case 'monthly':
      return addMonths(day, 1, anchorDay);
    case 'quarterly':
      return addMonths(day, 3, anchorDay);
    case 'yearly':
      return addMonths(day, 12, anchorDay);
  }
}

export interface SubscriptionTotals {
  activeCount: number;
  monthly: Cents;
  yearly: Cents;
}

export function subscriptionTotals(subs: Subscription[]): SubscriptionTotals {
  const active = subs.filter((s) => s.active);
  return {
    activeCount: active.length,
    monthly: active.reduce((s, sub) => s + monthlyEquivalent(sub), 0),
    yearly: active.reduce((s, sub) => s + yearlyCost(sub), 0),
  };
}

export type ChargeStatus = 'overdue' | 'today' | 'soon' | 'later';

export function chargeStatus(sub: Pick<Subscription, 'nextCharge'>, today: IsoDay): ChargeStatus {
  const days = daysBetween(today, sub.nextCharge);
  if (days < 0) return 'overdue';
  if (days === 0) return 'today';
  if (days <= 7) return 'soon';
  return 'later';
}

/** Active subscriptions due within `days` days (overdue ones included), soonest first. */
export function upcomingCharges(subs: Subscription[], today: IsoDay, days = 30): Subscription[] {
  return subs
    .filter((s) => s.active && daysBetween(today, s.nextCharge) <= days)
    .sort((a, b) => a.nextCharge.localeCompare(b.nextCharge) || a.name.localeCompare(b.name));
}

export function describeDue(nextCharge: IsoDay, today: IsoDay): string {
  const days = daysBetween(today, nextCharge);
  if (days < -1) return `Hace ${-days} días`;
  if (days === -1) return 'Ayer';
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Mañana';
  return `En ${days} días`;
}
