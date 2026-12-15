// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDaysISO, formatDue, isOverdue, nextRecurrenceDate, nextWeekdayISO, todayISO } from './date';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-06-15T10:00:00'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('todayISO', () => {
  it('formats the local date as YYYY-MM-DD', () => {
    expect(todayISO()).toBe('2026-06-15');
  });
});

describe('isOverdue', () => {
  it('is only true for dates before today', () => {
    expect(isOverdue('2026-06-14')).toBe(true);
    expect(isOverdue('2026-06-15')).toBe(false);
    expect(isOverdue('2026-06-16')).toBe(false);
    expect(isOverdue(undefined)).toBe(false);
  });
});

describe('formatDue', () => {
  it('names nearby days and formats the rest', () => {
    expect(formatDue('2026-06-15')).toBe('Today');
    expect(formatDue('2026-06-16')).toBe('Tomorrow');
    expect(formatDue('2026-06-14')).toBe('Yesterday');
    expect(formatDue('2026-06-18')).toBe('Thu, Jun 18');
  });
});

describe('addDaysISO and nextWeekdayISO', () => {
  it('adds calendar days and resolves next weekdays', () => {
    // 2026-06-15 is Monday
    expect(addDaysISO(2)).toBe('2026-06-17');
    expect(nextWeekdayISO('fri')).toBe('2026-06-19');
    expect(nextWeekdayISO('monday')).toBe('2026-06-22');
    expect(nextWeekdayISO('notaday')).toBeUndefined();
  });
});

describe('nextRecurrenceDate', () => {
  it('computes daily, weekly, weekdays, and monthly dates and clamps overdue to today', () => {
    // 2026-06-15 is Monday; 2026-06-19 is Friday
    expect(nextRecurrenceDate('2026-06-15', 'daily')).toBe('2026-06-16');
    expect(nextRecurrenceDate('2026-06-15', 'weekly')).toBe('2026-06-22');
    expect(nextRecurrenceDate('2026-06-19', 'weekdays')).toBe('2026-06-22');
    expect(nextRecurrenceDate('2026-06-10', 'daily')).toBe('2026-06-16');

    vi.setSystemTime(new Date('2026-01-31T10:00:00'));
    expect(nextRecurrenceDate('2026-01-31', 'monthly')).toBe('2026-02-28');
  });
});
