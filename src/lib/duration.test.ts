// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { formatMinutes, parseMinutes, sumMinutes } from './duration';
import type { Todo } from '../types/todo';

const todo = (overrides: Partial<Todo>): Todo => ({
  id: overrides.id ?? 'id',
  title: overrides.title ?? 'Task',
  completed: overrides.completed ?? false,
  priority: overrides.priority ?? 'medium',
  category: overrides.category ?? 'General',
  createdAt: overrides.createdAt ?? 1,
  ...overrides,
});

describe('parseMinutes', () => {
  it('parses single units', () => {
    expect(parseMinutes('15m')).toBe(15);
    expect(parseMinutes('2h')).toBe(120);
    expect(parseMinutes('1d')).toBe(1440);
    expect(parseMinutes('45 minutes')).toBe(45);
    expect(parseMinutes('2 hours')).toBe(120);
  });

  it('adds mixed and decimal units', () => {
    expect(parseMinutes('1h 30m')).toBe(90);
    expect(parseMinutes('1.5h')).toBe(90);
    expect(parseMinutes('1d 2h 15m')).toBe(1575);
  });

  it('treats a bare number as minutes', () => {
    expect(parseMinutes('30')).toBe(30);
    expect(parseMinutes('1.5')).toBe(2);
  });

  it('returns 0 for empty or unknown input', () => {
    expect(parseMinutes()).toBe(0);
    expect(parseMinutes('')).toBe(0);
    expect(parseMinutes('later')).toBe(0);
  });
});

describe('formatMinutes', () => {
  it('formats each unit without zero parts', () => {
    expect(formatMinutes(0)).toBe('');
    expect(formatMinutes(15)).toBe('15m');
    expect(formatMinutes(60)).toBe('1h');
    expect(formatMinutes(90)).toBe('1h 30m');
    expect(formatMinutes(1440)).toBe('1d');
    expect(formatMinutes(1500)).toBe('1d 1h');
  });
});

describe('sumMinutes', () => {
  it('ignores completed tasks and unparseable estimates', () => {
    expect(
      sumMinutes([
        todo({ estimatedTime: '30m' }),
        todo({ estimatedTime: '1h' }),
        todo({ estimatedTime: '2h', completed: true }),
        todo({ estimatedTime: undefined }),
      ])
    ).toBe(90);
  });
});
