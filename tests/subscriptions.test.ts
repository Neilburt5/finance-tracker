import { describe, expect, it } from 'vitest';
import { chargeStatus, describeDue, monthlyEquivalent, nextChargeAfter, subscriptionTotals, upcomingCharges } from '../src/domain/subscriptions';
import { sub } from './factories';

describe('subscriptions', () => {
  it('monthly equivalent per period', () => {
    expect(monthlyEquivalent({ amount: 1200, period: 'monthly' })).toBe(1200);
    expect(monthlyEquivalent({ amount: 12000, period: 'yearly' })).toBe(1000);
    expect(monthlyEquivalent({ amount: 3000, period: 'quarterly' })).toBe(1000);
    expect(monthlyEquivalent({ amount: 1000, period: 'weekly' })).toBe(4333);
  });

  it('totals only count active ones', () => {
    const t = subscriptionTotals([sub({ amount: 1000 }), sub({ amount: 500, active: false }), sub({ amount: 12000, period: 'yearly' })]);
    expect(t).toEqual({ activeCount: 2, monthly: 2000, yearly: 24000 });
  });

  it('next charge keeps the billing day', () => {
    expect(nextChargeAfter('2026-01-31', 'monthly', 31)).toBe('2026-02-28');
    expect(nextChargeAfter('2026-02-28', 'monthly', 31)).toBe('2026-03-31');
    expect(nextChargeAfter('2026-12-09', 'weekly')).toBe('2026-12-16');
    expect(nextChargeAfter('2026-12-09', 'yearly', 9)).toBe('2027-12-09');
  });

  it('upcoming within window, overdue included, inactive excluded', () => {
    const list = upcomingCharges(
      [sub({ name: 'B', nextCharge: '2026-12-20' }), sub({ name: 'A', nextCharge: '2026-12-01' }), sub({ nextCharge: '2027-03-01' }), sub({ nextCharge: '2026-12-10', active: false })],
      '2026-12-09',
    );
    expect(list.map((s) => s.name)).toEqual(['A', 'B']);
  });

  it('status and text', () => {
    expect(chargeStatus({ nextCharge: '2026-12-08' }, '2026-12-09')).toBe('overdue');
    expect(chargeStatus({ nextCharge: '2026-12-09' }, '2026-12-09')).toBe('today');
    expect(chargeStatus({ nextCharge: '2026-12-12' }, '2026-12-09')).toBe('soon');
    expect(describeDue('2026-12-10', '2026-12-09')).toBe('Mañana');
    expect(describeDue('2026-12-05', '2026-12-09')).toBe('Hace 4 días');
  });
});
