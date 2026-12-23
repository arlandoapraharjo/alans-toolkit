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

  it('supports p/d/e quick triage shortcuts, Move to today action, and priority filter reset', () => {
    const onChange = vi.fn();
    const onOpen = vi.fn();
    const onRescheduleOverdue = vi.fn();
    const onClearPriorityFilter = vi.fn();

    render(
      <TaskList
        todos={[todo('overdue-1', 'Overdue task', '2026-06-14')]}
        view="today"
        query=""
        sort="manual"
        selectedId="overdue-1"
        openId={null}
        onSelect={vi.fn()}
        onOpen={onOpen}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onChange={onChange}
        onReorder={vi.fn()}
        onRescheduleOverdue={onRescheduleOverdue}
        onNavigate={vi.fn()}
        onFocusComposer={vi.fn()}
        onClearSearch={vi.fn()}
      />
    );

    fireEvent.keyDown(window, { key: 'p' });
    expect(onChange).toHaveBeenLastCalledWith('overdue-1', { priority: 'high' });

    fireEvent.keyDown(window, { key: 'd' });
    expect(onChange).toHaveBeenLastCalledWith('overdue-1', { dueDate: '2026-06-15' });

    fireEvent.keyDown(window, { key: 'e' });
    expect(onOpen).toHaveBeenCalledWith('overdue-1');

    fireEvent.click(screen.getByRole('button', { name: 'Move to today' }));
    expect(onRescheduleOverdue).toHaveBeenCalledOnce();

    cleanup();
    render(
      <TaskList
        todos={[]}
        view="inbox"
        query=""
        priorityFilter="high"
        sort="manual"
        selectedId={null}
        openId={null}
        onSelect={vi.fn()}
        onOpen={vi.fn()}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onChange={vi.fn()}
        onReorder={vi.fn()}
        onNavigate={vi.fn()}
        onFocusComposer={vi.fn()}
        onClearSearch={vi.fn()}
        onClearPriorityFilter={onClearPriorityFilter}
      />
    );

    expect(screen.getByText('No high priority tasks here.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset filter' }));
    expect(onClearPriorityFilter).toHaveBeenCalledOnce();
  });
});
