import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTodos } from './useTodos';
import type { Todo } from '../types/todo';

const STORAGE_KEY = 'oc.tasks.v2';
const LEGACY_KEY = 'focusflow_todos_v1';

const todo = (id: string, overrides: Partial<Todo> = {}): Todo => ({
  id,
  title: `Task ${id}`,
  completed: false,
  priority: 'medium',
  category: 'General',
  createdAt: 1,
  ...overrides,
});

const seed = (todos: Todo[], key = STORAGE_KEY) => {
  localStorage.setItem(key, JSON.stringify(todos));
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useTodos', () => {
  it('adds a task at the top', () => {
    seed([todo('a')]);
    const { result } = renderHook(() => useTodos());

    act(() => {
      result.current.addTodo({
        title: '  New task  ',
        category: 'Work',
        priority: 'high',
        notes: 'from pasted notes',
      });
    });

    expect(result.current.todos[0]).toMatchObject({
      title: 'New task',
      category: 'Work',
      priority: 'high',
      notes: 'from pasted notes',
      completed: false,
    });
  });

  it('deletes a task and restores it at its previous index', () => {
    seed([todo('a'), todo('b'), todo('c')]);
    const { result } = renderHook(() => useTodos());

    act(() => result.current.deleteTodo('b'));
    expect(result.current.todos.map(t => t.id)).toEqual(['a', 'c']);
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(result.current.todos.map(t => t.id)).toEqual(['a', 'b', 'c']);
    expect(result.current.canUndo).toBe(false);
  });

  it('clears completed tasks and restores the batch', () => {
    seed([
      todo('a', { completed: true }),
      todo('b'),
      todo('c', { completed: true }),
    ]);
    const { result } = renderHook(() => useTodos());

    act(() => result.current.clearCompleted());
    expect(result.current.todos.map(t => t.id)).toEqual(['b']);
    expect(result.current.undoLabel).toBe('Completed tasks cleared');

    act(() => result.current.undo());
    expect(result.current.todos.map(t => t.id)).toEqual(['a', 'b', 'c']);
  });

  it('reorders only the visible subset, keeping hidden tasks in place', () => {
    seed([todo('a'), todo('b'), todo('c')]);
    const { result } = renderHook(() => useTodos());

    act(() => result.current.reorderTodos([todo('c'), todo('b')]));
    expect(result.current.todos.map(t => t.id)).toEqual(['a', 'c', 'b']);
  });

  it('loads legacy v1 data and writes it to v2', () => {
    seed([todo('legacy', { title: 'Legacy task', priority: 'high', category: 'Work' })], LEGACY_KEY);
    const { result } = renderHook(() => useTodos());

    expect(result.current.todos[0]?.title).toBe('Legacy task');
    expect(localStorage.getItem(LEGACY_KEY)).not.toBeNull();

    act(() => vi.advanceTimersByTime(300));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')[0].title).toBe('Legacy task');
  });

  it('treats an empty saved array as valid instead of resurrecting samples', () => {
    seed([]);
    const { result } = renderHook(() => useTodos());
    expect(result.current.todos).toEqual([]);
  });

  it('flushes a pending write on pagehide', () => {
    seed([]);
    const { result } = renderHook(() => useTodos());

    act(() => {
      result.current.addTodo({ title: 'Unsaved task', category: 'General', priority: 'low' });
    });
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    expect(saved[0].title).toBe('Unsaved task');
  });

  it('adopts changes written by another tab', () => {
    seed([todo('a')]);
    const { result } = renderHook(() => useTodos());

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: STORAGE_KEY,
          newValue: JSON.stringify([todo('b', { title: 'From other tab' })]),
        })
      );
    });

    expect(result.current.todos.map(t => t.title)).toEqual(['From other tab']);
  });

  it('ignores malformed cross-tab writes', () => {
    seed([todo('a')]);
    const { result } = renderHook(() => useTodos());

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: STORAGE_KEY, newValue: '{not json' })
      );
    });

    expect(result.current.todos.map(t => t.id)).toEqual(['a']);
  });

  it('spawns the next occurrence with reset subtasks on completion and removes it on undo', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-06-15T10:00:00'));
      seed([
        {
          ...todo('r1', {
            title: 'Standup',
            dueDate: '2026-06-15',
            recurrence: 'daily',
            subtasks: [{ id: 's1', title: 'Prep', completed: true }],
          }),
        },
      ]);
      const { result } = renderHook(() => useTodos());

      act(() => result.current.toggleTodo('r1'));
      expect(result.current.todos).toHaveLength(2);
      const spawned = result.current.todos[0]!;
      expect(spawned.completed).toBe(false);
      expect(spawned.dueDate).toBe('2026-06-16');
      expect(spawned.subtasks?.[0]?.completed).toBe(false);
      expect(result.current.todos[1]?.completed).toBe(true);
      expect(result.current.canUndo).toBe(true);

      act(() => result.current.undo());
      expect(result.current.todos).toHaveLength(1);
      expect(result.current.todos[0]?.id).toBe('r1');
      expect(result.current.todos[0]?.completed).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps state and undo accurate when deleting twice in the same act()', () => {
    seed([todo('a'), todo('b'), todo('c')]);
    const { result } = renderHook(() => useTodos());

    act(() => {
      result.current.deleteTodo('a');
      result.current.deleteTodo('b');
    });

    expect(result.current.todos.map(t => t.id)).toEqual(['c']);

    act(() => result.current.undo());
    expect(result.current.todos.map(t => t.id)).toEqual(['b', 'c']);
  });

  it('returns the undo timestamp for replace operations', () => {
    seed([todo('a')]);
    const { result } = renderHook(() => useTodos());
    let at = 0;
    act(() => {
      at = result.current.replaceTodos([todo('b')], 'Replaced');
    });
    expect(result.current.undoAt).toBe(at);
  });

  it('starts empty on a clean browser and loads samples on request', () => {
    const { result } = renderHook(() => useTodos());
    expect(result.current.todos).toEqual([]);

    act(() => result.current.loadSamples());
    expect(result.current.todos.length).toBeGreaterThan(0);
  });

  it('duplicates a task right below the original with reset subtasks and supports undo', () => {
    seed([
      todo('a', {
        title: 'Write report',
        completed: true,
        subtasks: [{ id: 's1', title: 'Outline', completed: true }],
      }),
      todo('b'),
    ]);
    const { result } = renderHook(() => useTodos());

    const captured: { copy: Todo | null } = { copy: null };
    act(() => {
      captured.copy = result.current.duplicateTodo('a');
    });

    expect(result.current.todos).toHaveLength(3);
    expect(captured.copy).not.toBeNull();
    expect(result.current.todos[1]?.id).toBe(captured.copy?.id);
    expect(result.current.todos[1]?.title).toBe('Write report (copy)');
    expect(result.current.todos[1]?.completed).toBe(false);
    expect(result.current.todos[1]?.subtasks?.[0]?.completed).toBe(false);
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(result.current.todos.map(t => t.id)).toEqual(['a', 'b']);
  });

  it('reschedules only active overdue tasks to today and supports undo', () => {
    seed([
      todo('overdue', { dueDate: '2026-06-10' }),
      todo('done-overdue', { dueDate: '2026-06-10', completed: true }),
      todo('future', { dueDate: '2026-06-20' }),
    ]);
    const { result } = renderHook(() => useTodos());

    let moved = 0;
    act(() => {
      moved = result.current.rescheduleOverdueToToday('2026-06-15');
    });

    expect(moved).toBe(1);
    expect(result.current.todos.find(t => t.id === 'overdue')?.dueDate).toBe('2026-06-15');
    expect(result.current.todos.find(t => t.id === 'done-overdue')?.dueDate).toBe('2026-06-10');
    expect(result.current.todos.find(t => t.id === 'future')?.dueDate).toBe('2026-06-20');
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(result.current.todos.find(t => t.id === 'overdue')?.dueDate).toBe('2026-06-10');
  });
});
