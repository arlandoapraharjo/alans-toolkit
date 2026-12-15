import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TaskList } from './TaskList';
import type { Todo } from '../../types/todo';

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-06-15T10:00:00'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const todo = (id: string, title: string, dueDate?: string): Todo => ({
  id,
  title,
  dueDate,
  completed: false,
  priority: 'medium',
  category: 'Work',
  createdAt: 1,
});

describe('TaskList grouped keyboard navigation', () => {
  it('navigates in visual grouped order and reorders within the same group', () => {
    // Array order puts "Later" first, "Today" second, "Overdue" third, "Today 2" fourth
    const todos = [
      todo('later-1', 'Later task', '2026-06-30'),
      todo('today-1', 'Today first', '2026-06-15'),
      todo('overdue-1', 'Overdue task', '2026-06-14'),
      todo('today-2', 'Today second', '2026-06-15'),
    ];
    const onSelect = vi.fn();
    const onReorder = vi.fn();

    render(
      <TaskList
        todos={todos}
        view="all"
        query=""
        sort="manual"
        selectedId="overdue-1"
        openId={null}
        onSelect={onSelect}
        onOpen={vi.fn()}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onChange={vi.fn()}
        onReorder={onReorder}
        onNavigate={vi.fn()}
        onFocusComposer={vi.fn()}
        onClearSearch={vi.fn()}
      />
    );

    // Visual order is Overdue (overdue-1) -> Today (today-1, today-2) -> Later (later-1)
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(onSelect).toHaveBeenCalledWith('today-1');

    // Alt+ArrowDown on overdue-1 (only item in Overdue) should not cross into Today
    fireEvent.keyDown(window, { key: 'ArrowDown', altKey: true });
    expect(onReorder).not.toHaveBeenCalled();

    // Selecting today-1 and pressing Alt+ArrowDown swaps today-1 and today-2 within Today
    cleanup();
    render(
      <TaskList
        todos={todos}
        view="all"
        query=""
        sort="manual"
        selectedId="today-1"
        openId={null}
        onSelect={onSelect}
        onOpen={vi.fn()}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onChange={vi.fn()}
        onReorder={onReorder}
        onNavigate={vi.fn()}
        onFocusComposer={vi.fn()}
        onClearSearch={vi.fn()}
      />
    );

    fireEvent.keyDown(window, { key: 'ArrowDown', altKey: true });
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder.mock.calls[0]?.[0].map((t: Todo) => t.id)).toEqual([
      'later-1',
      'today-2',
      'overdue-1',
      'today-1',
    ]);
    expect(screen.getByRole('heading', { name: 'Overdue' })).toBeTruthy();
  });
});
