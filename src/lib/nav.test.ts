// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  countViews,
  groupByDueDate,
  sortTodos,
  unfinishedInView,
  viewDirection,
  viewTitle,
  viewTodos,
} from './nav';
import type { Todo } from '../types/todo';

const todo = (overrides: Partial<Todo> = {}): Todo => ({
  id: overrides.id ?? Math.random().toString(36).slice(2),
  title: overrides.title ?? 'Task',
  completed: overrides.completed ?? false,
  priority: overrides.priority ?? 'medium',
  category: overrides.category ?? 'General',
  createdAt: overrides.createdAt ?? 1,
  ...overrides,
});

const todos = [
  todo({ id: 'overdue', title: 'Pay invoice', dueDate: '2026-06-14', category: 'Work' }),
  todo({ id: 'today', title: 'Standup', dueDate: '2026-06-15', notes: 'with the team' }),
  todo({ id: 'tomorrow', title: 'Dentist', dueDate: '2026-06-16', priority: 'high' }),
  todo({ id: 'later', title: 'Read docs', dueDate: '2026-06-30' }),
  todo({ id: 'undated', title: 'Buy milk', category: 'Personal' }),
  todo({ id: 'done1', title: 'Old task', completed: true, completedAt: 100 }),
  todo({ id: 'done2', title: 'Newer task', completed: true, completedAt: 200 }),
];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-06-15T10:00:00'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('viewTodos', () => {
  it('splits today and upcoming at the local date boundary', () => {
    expect(viewTodos(todos, 'today').map(t => t.id)).toEqual(['overdue', 'today']);
    expect(viewTodos(todos, 'upcoming').map(t => t.id)).toEqual(['tomorrow', 'later']);
  });

  it('shows incomplete tasks in inbox and sorted completions in completed', () => {
    expect(viewTodos(todos, 'inbox')).toHaveLength(5);
    expect(viewTodos(todos, 'completed').map(t => t.id)).toEqual(['done2', 'done1']);
    expect(viewTodos(todos, 'all')).toHaveLength(7);
  });

  it('filters by collection', () => {
    expect(viewTodos(todos, 'category:Work').map(t => t.id)).toEqual(['overdue']);
    expect(viewTodos(todos, 'category:Personal').map(t => t.id)).toEqual(['undated']);
  });

  it('searches title, notes, and category, case-insensitively', () => {
    expect(viewTodos(todos, 'today', 'invoice').map(t => t.id)).toEqual(['overdue']);
    expect(viewTodos(todos, 'today', 'TEAM').map(t => t.id)).toEqual(['today']);
    expect(viewTodos(todos, 'inbox', 'work').map(t => t.id)).toEqual(['overdue']);
    expect(viewTodos(todos, 'inbox', 'nothing here')).toEqual([]);
  });
});

describe('viewTitle', () => {
  it('labels every view', () => {
    expect(viewTitle('inbox')).toBe('Inbox');
    expect(viewTitle('today')).toBe('Today');
    expect(viewTitle('upcoming')).toBe('Upcoming');
    expect(viewTitle('all')).toBe('All tasks');
    expect(viewTitle('completed')).toBe('Completed');
    expect(viewTitle('category:Work')).toBe('Work');
  });
});

describe('unfinishedInView', () => {
  it('counts remaining work per view and ignores the completed view', () => {
    expect(unfinishedInView(todos, 'inbox')).toBe(5);
    expect(unfinishedInView(todos, 'today')).toBe(2);
    expect(unfinishedInView(todos, 'upcoming')).toBe(2);
    expect(unfinishedInView(todos, 'all')).toBe(5);
    expect(unfinishedInView(todos, 'category:Work')).toBe(1);
    expect(unfinishedInView(todos, 'completed')).toBeNull();
  });
});

describe('countViews', () => {
  it('counts each view and collection from incomplete tasks only', () => {
    expect(countViews(todos)).toEqual({
      inbox: 5,
      today: 2,
      upcoming: 2,
      all: 7,
      completed: 2,
      categories: { Work: 1, Personal: 1, Design: 0, Urgent: 0, General: 3 },
    });
  });
});

describe('sortTodos', () => {
  it('sorts by priority, dueDate, and created while keeping manual order intact', () => {
    const sample = [
      todo({ id: 'a', priority: 'low', dueDate: '2026-06-20', createdAt: 10 }),
      todo({ id: 'b', priority: 'high', createdAt: 30 }),
      todo({ id: 'c', priority: 'medium', dueDate: '2026-06-15', createdAt: 20 }),
    ];
    expect(sortTodos(sample, 'manual').map(t => t.id)).toEqual(['a', 'b', 'c']);
    expect(sortTodos(sample, 'priority').map(t => t.id)).toEqual(['b', 'c', 'a']);
    expect(sortTodos(sample, 'dueDate').map(t => t.id)).toEqual(['c', 'a', 'b']);
    expect(sortTodos(sample, 'created').map(t => t.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('viewDirection', () => {
  const collections = ['Work', 'Personal', 'Design'];

  it('orders smart views first, then collections in display order', () => {
    expect(viewDirection('inbox', 'today', collections)).toBe('forward');
    expect(viewDirection('today', 'inbox', collections)).toBe('back');
    expect(viewDirection('completed', 'category:Work', collections)).toBe('forward');
    expect(viewDirection('category:Work', 'completed', collections)).toBe('back');
    expect(viewDirection('category:Work', 'category:Design', collections)).toBe('forward');
    expect(viewDirection('category:Design', 'category:Work', collections)).toBe('back');
    expect(viewDirection('category:Work', 'category:Work', collections)).toBe('forward');
  });
});

describe('groupByDueDate', () => {
  it('groups tasks into Overdue, Today, Tomorrow, Later, and No date', () => {
    const groups = groupByDueDate(todos);
    expect(groups.map(g => g.label)).toEqual(['Overdue', 'Today', 'Tomorrow', 'Later', 'No date']);
  });
});
