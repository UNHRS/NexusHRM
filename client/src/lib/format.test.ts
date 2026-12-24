import { describe, expect, test, vi } from 'vitest';
import { countDays, datesOf, formatDateRange, hoursWorked, isWeeklyOff, shiftMonth, today } from './dates';
import { formatEnum, formatMoney, initials, plural } from './format';

describe('dates', () => {
  test('today is the date in Nepal, not in UTC', () => {
    vi.useFakeTimers({ now: new Date('2026-06-10T19:00:00Z') });
    expect(today()).toBe('2026-06-11');
    vi.useRealTimers();
  });

  test('leave duration includes both ends', () => {
    expect(countDays('2026-02-27', '2026-03-01')).toBe(3);
    expect(countDays('2026-02-27', '2026-02-27')).toBe(1);
  });

  test('ranges repeat only what differs', () => {
    expect(formatDateRange('2026-06-01', '2026-06-01')).toBe('1 Jun 2026');
    expect(formatDateRange('2026-06-01', '2026-06-03')).toBe('1 Jun – 3 Jun 2026');
    expect(formatDateRange('2026-12-31', '2027-01-02')).toBe('31 Dec 2026 – 2 Jan 2027');
  });

  test('months wrap around the year', () => {
    expect(shiftMonth({ month: 1, year: 2026 }, -1)).toEqual({ month: 12, year: 2025 });
    expect(datesOf({ month: 2, year: 2028 })).toHaveLength(29);
  });

  test('worked hours need both times', () => {
    expect(hoursWorked('2026-06-01T03:55:00Z', '2026-06-01T12:00:00Z')).toBe('8h 05m');
    expect(hoursWorked('2026-06-01T03:55:00Z', null)).toBe('–');
  });

  test('Saturday is the weekly day off', () => {
    expect(isWeeklyOff('2026-06-06')).toBe(true);
    expect(isWeeklyOff('2026-06-07')).toBe(false);
  });
});

describe('format', () => {
  test('money uses South Asian grouping', () => {
    expect(formatMoney('205000')).toBe('Rs 2,05,000.00');
  });

  test('labels and names', () => {
    expect(formatEnum('HALF_DAY')).toBe('Half day');
    expect(initials('Aasha Kumari Gurung')).toBe('AG');
    expect(initials('Madonna')).toBe('M');
    expect(plural(1, 'day')).toBe('1 day');
    expect(plural(2, 'day')).toBe('2 days');
  });
});
