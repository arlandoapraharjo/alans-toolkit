import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Composer } from './Composer';
import * as aiParser from '../../services/aiParser';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T10:00:00'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Composer', () => {
  it('parses quick-add tokens and submits normalized metadata', () => {
    const onAdd = vi.fn();
    render(
      <Composer
        onAdd={onAdd}
        onAddBatch={vi.fn()}
        onOpenSettings={vi.fn()}
        inputRef={createRef()}
      />
    );

    const input = screen.getByLabelText('New task title');
    fireEvent.change(input, { target: { value: 'Ship release #work !high 30m tomorrow' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onAdd).toHaveBeenCalledWith({
      title: 'Ship release',
      category: 'Work',
      priority: 'high',
      dueDate: '2026-06-16',
      estimatedTime: '30m',
    });

    // Submitting a plain task afterwards should use reset defaults (General / medium)
    fireEvent.change(input, { target: { value: 'Follow up' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onAdd).toHaveBeenLastCalledWith({
      title: 'Follow up',
      category: 'General',
      priority: 'medium',
      dueDate: undefined,
      recurrence: undefined,
      estimatedTime: undefined,
    });
  });

  it('adds only checked rows from the editable brain-dump preview', async () => {
    vi.useRealTimers();
    const onAddBatch = vi.fn();
    vi.spyOn(aiParser, 'parseTasksFromText').mockResolvedValue({
      source: 'local',
      tasks: [
        { title: 'First task', priority: 'high', category: 'Work' },
        { title: 'Second task', priority: 'low', category: 'General' },
      ],
    });

    render(
      <Composer
        onAdd={vi.fn()}
        onAddBatch={onAddBatch}
        onOpenSettings={vi.fn()}
        inputRef={createRef()}
      />
    );

    fireEvent.focus(screen.getByLabelText('New task title'));
    fireEvent.click(screen.getByRole('button', { name: /paste notes/i }));
    fireEvent.change(screen.getByLabelText('Notes to extract tasks from'), {
      target: { value: 'First task\nSecond task' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Extract' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add 2 tasks' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Include Second task' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 task' }));

    expect(onAddBatch).toHaveBeenCalledWith([
      expect.objectContaining({ title: 'First task', priority: 'high', category: 'Work' }),
    ]);
  });

  it('ignores stale extraction results after cancelling and restarting', async () => {
    vi.useRealTimers();
    type Result = Awaited<ReturnType<typeof aiParser.parseTasksFromText>>;
    let resolveFirst!: (value: Result) => void;
    let resolveSecond!: (value: Result) => void;
    const first = new Promise<Result>(resolve => {
      resolveFirst = resolve;
    });
    const second = new Promise<Result>(resolve => {
      resolveSecond = resolve;
    });
    vi.spyOn(aiParser, 'parseTasksFromText')
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    render(
      <Composer onAdd={vi.fn()} onAddBatch={vi.fn()} onOpenSettings={vi.fn()} inputRef={createRef()} />
    );

    fireEvent.focus(screen.getByLabelText('New task title'));
    fireEvent.click(screen.getByRole('button', { name: /paste notes/i }));
    fireEvent.change(screen.getByLabelText('Notes to extract tasks from'), {
      target: { value: 'Some notes' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Extract' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Extract' }));

    resolveSecond({
      source: 'local',
      tasks: [{ title: 'Fresh task', priority: 'medium', category: 'General' }],
    });
    await waitFor(() => {
      expect((screen.getByLabelText('Extracted task title') as HTMLInputElement).value).toBe(
        'Fresh task'
      );
    });

    await act(async () => {
      resolveFirst({
        source: 'local',
        tasks: [{ title: 'Stale task', priority: 'medium', category: 'General' }],
      });
      await first;
    });
    expect((screen.getByLabelText('Extracted task title') as HTMLInputElement).value).toBe(
      'Fresh task'
    );
  });

  it('closes the notes panel on outside tap or Escape and keeps the draft', async () => {
    vi.useRealTimers();
    render(
      <Composer onAdd={vi.fn()} onAddBatch={vi.fn()} onOpenSettings={vi.fn()} inputRef={createRef()} />
    );

    fireEvent.focus(screen.getByLabelText('New task title'));
    fireEvent.click(screen.getByRole('button', { name: /paste notes/i }));
    const notes = screen.getByLabelText('Notes to extract tasks from');
    fireEvent.change(notes, { target: { value: 'Draft notes' } });

    fireEvent.pointerDown(document.body);
    await waitFor(() => {
      expect(screen.queryByLabelText('Notes to extract tasks from')).toBeNull();
    });

    fireEvent.focus(screen.getByLabelText('New task title'));
    fireEvent.click(screen.getByRole('button', { name: /paste notes/i }));
    expect((screen.getByLabelText('Notes to extract tasks from') as HTMLTextAreaElement).value).toBe(
      'Draft notes'
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByLabelText('Notes to extract tasks from')).toBeNull();
    });
  });

  it('collapses metadata row when clicking or tabbing outside', async () => {
    vi.useRealTimers();
    render(
      <div>
        <Composer
          onAdd={vi.fn()}
          onAddBatch={vi.fn()}
          onOpenSettings={vi.fn()}
          inputRef={createRef()}
        />
        <button type="button">Outside</button>
      </div>
    );

    expect(screen.queryByRole('button', { name: 'Collection' })).toBeNull();

    const input = screen.getByLabelText('New task title');
    fireEvent.focus(input);
    expect(screen.getByRole('button', { name: 'Collection' })).toBeTruthy();

    // Clicking outside collapses the metadata row when no draft values are set
    fireEvent.pointerDown(document.body);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Collection' })).toBeNull();
    });

    // Moving focus outside via keyboard also collapses it
    fireEvent.focus(input);
    expect(screen.getByRole('button', { name: 'Collection' })).toBeTruthy();
    fireEvent.blur(input, { relatedTarget: screen.getByRole('button', { name: 'Outside' }) });
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Collection' })).toBeNull();
    });
  });

  it('defaults new tasks to the active view collection and due date and resets to them after submit', () => {
    const onAdd = vi.fn();
    const { rerender } = render(
      <Composer
        defaultCategory="Work"
        defaultDueDate="2026-06-15"
        onAdd={onAdd}
        onAddBatch={vi.fn()}
        onOpenSettings={vi.fn()}
        inputRef={createRef()}
      />
    );

    const input = screen.getByLabelText('New task title');
    fireEvent.change(input, { target: { value: 'Draft spec' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onAdd).toHaveBeenCalledWith({
      title: 'Draft spec',
      category: 'Work',
      priority: 'medium',
      dueDate: '2026-06-15',
      recurrence: undefined,
      estimatedTime: undefined,
    });

    rerender(
      <Composer
        defaultCategory="Design"
        defaultDueDate=""
        onAdd={onAdd}
        onAddBatch={vi.fn()}
        onOpenSettings={vi.fn()}
        inputRef={createRef()}
      />
    );

    fireEvent.change(input, { target: { value: 'Update tokens' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onAdd).toHaveBeenLastCalledWith({
      title: 'Update tokens',
      category: 'Design',
      priority: 'medium',
      dueDate: undefined,
      recurrence: undefined,
      estimatedTime: undefined,
    });
  });
});
