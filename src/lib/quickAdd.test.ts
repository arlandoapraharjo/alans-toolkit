// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseQuickAdd, stripQuickAddToken } from './quickAdd';

describe('parseQuickAdd', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('extracts category, priority, estimate, and date tokens', () => {
    vi.useFakeTimers();
    // Monday 2026-03-02
    vi.setSystemTime(new Date(2026, 2, 2, 9, 0, 0));

    const res = parseQuickAdd('Ship release notes #work !high 30m fri !weekly');
    expect(res.cleanTitle).toBe('Ship release notes');
    expect(res.category).toBe('Work');
    expect(res.priority).toBe('high');
    expect(res.estimatedTime).toBe('30m');
    expect(res.dueDate).toBe('2026-03-06');
    expect(res.recurrence).toBe('weekly');
    expect(res.tokens).toHaveLength(5);
  });

  it('supports tomorrow, besok, and lusa', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 2, 9, 0, 0));

    expect(parseQuickAdd('Call client tomorrow').dueDate).toBe('2026-03-03');
    expect(parseQuickAdd('Kirim invoice besok').dueDate).toBe('2026-03-03');
    expect(parseQuickAdd('Review PR lusa').dueDate).toBe('2026-03-04');
  });

  it('leaves unknown hashtags or bangs in the title', () => {
    const res = parseQuickAdd('Fix issue #123 !important');
    expect(res.cleanTitle).toBe('Fix issue #123 !important');
    expect(res.tokens).toEqual([]);
  });

  it('strips a removed token by span without corrupting matching substrings', () => {
    const input = 'fridge plan fri';
    const res = parseQuickAdd(input);
    expect(res.tokens).toHaveLength(1);
    expect(stripQuickAddToken(input, res.tokens[0]!)).toBe('fridge plan');
  });

  it('matches custom collection names passed in', () => {
    const res = parseQuickAdd('Write spec #roadmap', ['Work', 'Roadmap', 'General']);
    expect(res.cleanTitle).toBe('Write spec');
    expect(res.category).toBe('Roadmap');
  });
});
