import { describe, expect, it } from 'vitest';
import { addMonths, daysBetween, isIsoDay, shiftMonth } from '../src/domain/dates';

describe('dates', () => {
  it('validates days', () => {
    expect(isIsoDay('2026-02-28')).toBe(true);
    expect(isIsoDay('2026-02-30')).toBe(false);
    expect(isIsoDay('2026-2-1')).toBe(false);
  });
  it('shifts months across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });
  it('adds months clamping to month end and keeping the anchor', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-02-28', 1, 31)).toBe('2026-03-31');
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15');
  });
  it('days between', () => {
    expect(daysBetween('2026-12-09', '2026-12-15')).toBe(6);
    expect(daysBetween('2026-12-09', '2026-12-01')).toBe(-8);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2); // DST change
  });
});
