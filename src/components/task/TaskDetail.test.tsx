import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TaskDetail } from './TaskDetail';
import type { Todo } from '../../types/todo';

afterEach(() => {
  cleanup();
});

const baseTodo: Todo = {
  id: 't1',
  title: 'Ship release',
  completed: false,
  priority: 'high',
  category: 'Work',
  createdAt: 1,
  subtasks: [{ id: 's1', title: 'Tag release', completed: false }],
};

describe('TaskDetail subtasks', () => {
  it('adds, toggles, and removes subtasks without altering parent completion', () => {
    const onChange = vi.fn();

    render(
      <TaskDetail
        todo={baseTodo}
        onChange={onChange}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const input = screen.getByLabelText('New subtask title');
    fireEvent.change(input, { target: { value: 'Publish notes' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onChange).toHaveBeenLastCalledWith({
      subtasks: [
        { id: 's1', title: 'Tag release', completed: false },
        expect.objectContaining({ title: 'Publish notes', completed: false }),
      ],
    });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Toggle subtask Tag release' }));
    expect(onChange).toHaveBeenLastCalledWith({
      subtasks: [{ id: 's1', title: 'Tag release', completed: true }],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove subtask Tag release' }));
    expect(onChange).toHaveBeenLastCalledWith({ subtasks: undefined });
  });
});

describe('TaskDetail actions', () => {
  it('toggles completion and closes from the header controls', () => {
    const onToggle = vi.fn();
    const onClose = vi.fn();

    render(
      <TaskDetail
        todo={baseTodo}
        onChange={vi.fn()}
        onToggle={onToggle}
        onDelete={vi.fn()}
        onClose={onClose}
      />
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Mark complete' }));
    expect(onToggle).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Close task details' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('requires confirmation before deleting', () => {
    const onDelete = vi.fn();

    render(
      <TaskDetail
        todo={baseTodo}
        onChange={vi.fn()}
        onToggle={vi.fn()}
        onDelete={onDelete}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Task actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete task' }));
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Task actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete task' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledOnce();
  });
});
