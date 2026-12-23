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
    const onEdit = vi.fn();

    render(
      <TaskDetail
        todo={baseTodo}
        saved={false}
        onChange={onChange}
        onEdit={onEdit}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add a subtask' }));
    const input = screen.getByLabelText('New subtask title');
    fireEvent.change(input, { target: { value: 'Publish notes' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onChange).toHaveBeenLastCalledWith({
      subtasks: [
        { id: 's1', title: 'Tag release', completed: false },
        expect.objectContaining({ title: 'Publish notes', completed: false }),
      ],
    });
    expect(onEdit).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Toggle subtask Tag release' }));
    expect(onChange).toHaveBeenLastCalledWith({
      subtasks: [{ id: 's1', title: 'Tag release', completed: true }],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove subtask Tag release' }));
    expect(onChange).toHaveBeenLastCalledWith({ subtasks: undefined });
  });
});

describe('TaskDetail editing', () => {
  it('marks notes edits and shows the saved indicator only when saved', () => {
    const onChange = vi.fn();
    const onEdit = vi.fn();

    const { rerender } = render(
      <TaskDetail todo={baseTodo} saved={false} onChange={onChange} onEdit={onEdit} />
    );

    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Release checklist' } });
    expect(onChange).toHaveBeenLastCalledWith({ notes: 'Release checklist' });
    expect(onEdit).toHaveBeenCalledOnce();
    expect(screen.getByText('Saved').style.opacity).toBe('0');

    rerender(
      <TaskDetail
        todo={{ ...baseTodo, notes: 'Release checklist' }}
        saved
        onChange={onChange}
        onEdit={onEdit}
      />
    );
    expect(screen.getByText('Saved').style.opacity).toBe('1');
  });

  it('edits task title on commit, reverts blank title, and fires duplicate and delete actions', () => {
    const onChange = vi.fn();
    const onEdit = vi.fn();
    const onDuplicate = vi.fn();
    const onDelete = vi.fn();

    render(
      <TaskDetail
        todo={baseTodo}
        saved={false}
        onChange={onChange}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
      />
    );

    const title = screen.getByLabelText('Task title') as HTMLInputElement;
    expect(title.value).toBe('Ship release');

    fireEvent.change(title, { target: { value: '   ' } });
    fireEvent.blur(title);
    expect(title.value).toBe('Ship release');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(title, { target: { value: 'Ship v2 release' } });
    fireEvent.keyDown(title, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith({ title: 'Ship v2 release' });
    expect(onEdit).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Duplicate task' }));
    expect(onDuplicate).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Delete task from details' }));
    expect(onDelete).toHaveBeenCalledOnce();
  });
});
