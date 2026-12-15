import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToday } from './useToday';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useToday', () => {
  it('rolls over automatically at local midnight', () => {
    vi.setSystemTime(new Date(2026, 5, 15, 23, 59, 50));
    const { result } = renderHook(() => useToday());
    expect(result.current).toBe('2026-06-15');

    act(() => {
      vi.advanceTimersByTime(10_100);
    });
    expect(result.current).toBe('2026-06-16');
  });
});
