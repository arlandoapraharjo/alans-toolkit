import { useCallback, useEffect, useMemo } from 'react';
import { CheckCircle2, ListTodo } from 'lucide-react';
import { AnimatePresence, Reorder } from 'motion/react';
import type { Todo, View } from '../../types/todo';
import { groupByDueDate, viewTitle, type SortMode } from '../../lib/nav';
import { emitDissolveFromElement } from '../../lib/pixelBurst';
import { TaskRow } from './TaskRow';

interface TaskListProps {
  todos: Todo[];
  categories?: string[];
  view: View;
  query: string;
  sort: SortMode;
  todayCleared?: boolean;
  selectedId: string | null;
  openId: string | null;
  onSelect: (id: string | null) => void;
  onOpen: (id: string | null) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onChange: (id: string, patch: Partial<Todo>) => void;
  onReorder: (todos: Todo[]) => void;
  onNavigate: (view: View) => void;
  onFocusComposer: () => void;
  onClearSearch: () => void;
  onLoadSamples?: () => void;
}

export function TaskList({
  todos,
  categories,
  view,
  query,
  sort,
  todayCleared = false,
  selectedId,
  openId,
  onSelect,
  onOpen,
  onToggle,
  onDelete,
  onChange,
  onReorder,
  onNavigate,
  onFocusComposer,
  onClearSearch,
  onLoadSamples,
}: TaskListProps) {
  const reorderable = sort === 'manual';
  const shouldGroup =
    todos.length > 0 && !query.trim() && (view === 'today' || view === 'upcoming' || view === 'all');
  const groups = useMemo(() => (shouldGroup ? groupByDueDate(todos) : null), [shouldGroup, todos]);
  const orderedTodos = useMemo(() => (groups ? groups.flatMap(g => g.todos) : todos), [groups, todos]);

  const applyGroupReorder = useCallback(
    (items: Todo[], nextGroup: Todo[]) => {
      if (items.length === todos.length) {
        onReorder(nextGroup);
        return;
      }
      const groupIds = new Set(items.map(t => t.id));
      let cursor = 0;
      onReorder(todos.map(t => (groupIds.has(t.id) ? (nextGroup[cursor++] ?? t) : t)));
    },
    [todos, onReorder]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return;
      const target = e.target;
      const typing =
        target instanceof Element &&
        target.closest('input, textarea, select, [contenteditable="true"]');
      if (typing) return;

      const index = orderedTodos.findIndex(t => t.id === selectedId);
      const current = orderedTodos[index];

      if (e.altKey && !e.metaKey && !e.ctrlKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        if (!reorderable || !current) return;
        const delta = e.key === 'ArrowUp' ? -1 : 1;
        const activeGroup = groups?.find(g => g.todos.some(t => t.id === current.id))?.todos ?? todos;
        const gIndex = activeGroup.findIndex(t => t.id === current.id);
        const targetIndex = gIndex + delta;
        const itemA = activeGroup[gIndex];
        const itemB = activeGroup[targetIndex];
        if (!itemA || !itemB) return;
        e.preventDefault();
        const nextGroup = [...activeGroup];
        nextGroup[gIndex] = itemB;
        nextGroup[targetIndex] = itemA;
        applyGroupReorder(activeGroup, nextGroup);
        requestAnimationFrame(() => {
          document.getElementById(`task-${current.id}`)?.scrollIntoView({ block: 'nearest' });
        });
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const interactive = target instanceof Element && target.closest('button, a');
      if (interactive && (e.key === 'Enter' || e.key === ' ')) return;

      const move = (next: number) => {
        const item = orderedTodos[Math.max(0, Math.min(orderedTodos.length - 1, next))];
        if (!item) return;
        onSelect(item.id);
        document.getElementById(`task-${item.id}`)?.scrollIntoView({ block: 'nearest' });
      };

      switch (e.key) {
        case 'ArrowDown':
        case 'j':
          e.preventDefault();
          move(index + 1);
          break;
        case 'ArrowUp':
        case 'k':
          e.preventDefault();
          move(index - 1);
          break;
        case 'x':
        case ' ':
          if (current) {
            e.preventDefault();
            onToggle(current.id);
          }
          break;
        case 'Enter':
          if (current) {
            e.preventDefault();
            onOpen(openId === current.id ? null : current.id);
          }
          break;
        case 'Backspace':
        case 'Delete':
          if (current) {
            e.preventDefault();
            const nextItem = orderedTodos[index + 1] ?? orderedTodos[index - 1] ?? null;
            emitDissolveFromElement(
              document
                .getElementById(`task-${current.id}`)
                ?.querySelector('[data-dissolve]')
            );
            onDelete(current.id);
            onSelect(nextItem?.id ?? null);
            if (nextItem) {
              requestAnimationFrame(() => {
                document
                  .getElementById(`task-${nextItem.id}`)
                  ?.querySelector<HTMLElement>('button')
                  ?.focus();
              });
            }
          }
          break;
        case 'Escape':
          onOpen(null);
          break;
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [todos, orderedTodos, groups, selectedId, openId, reorderable, applyGroupReorder, onSelect, onOpen, onToggle, onDelete]);

  if (todos.length === 0) {
    const empty = query
      ? {
          line: `No results for “${query}”.`,
          action: 'Clear search',
          run: onClearSearch,
          celebrate: false,
        }
      : view === 'completed'
        ? {
            line: 'Nothing completed yet — finished tasks appear here.',
            action: 'Back to Inbox',
            run: () => onNavigate('inbox'),
            celebrate: false,
          }
        : view === 'today'
          ? todayCleared
            ? {
                line: 'All clear for today. Enjoy the rest of your day.',
                action: 'Add a task',
                run: onFocusComposer,
                celebrate: true,
              }
            : {
                line: 'Nothing due today.',
                action: 'Add a task',
                run: onFocusComposer,
                celebrate: false,
              }
          : view === 'upcoming'
            ? {
                line: 'Nothing scheduled ahead.',
                action: 'Add a task',
                run: onFocusComposer,
                celebrate: false,
              }
            : view.startsWith('category:')
              ? {
                  line: `Nothing in ${viewTitle(view)} yet.`,
                  action: 'Add a task',
                  run: onFocusComposer,
                  celebrate: false,
                }
              : {
                  line: 'No tasks yet. Add your first task above.',
                  action: 'Add a task',
                  run: onFocusComposer,
                  celebrate: false,
                };

    return (
      <div className="panel-in py-16 text-center">
        {empty.celebrate ? (
          <CheckCircle2 className="mx-auto h-5 w-5 text-success" strokeWidth={1.75} />
        ) : (
          <ListTodo className="empty-float mx-auto h-5 w-5 text-subtle" strokeWidth={1.5} />
        )}
        <p className="mt-3 text-sm text-muted">{empty.line}</p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={empty.run}
            className="h-8 rounded-full bg-accent px-4 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover"
          >
            {empty.action}
          </button>
          {onLoadSamples && !query && view === 'inbox' && (
            <button
              type="button"
              onClick={onLoadSamples}
              className="h-8 rounded-full border border-border bg-bg px-4 text-xs font-medium text-fg transition-colors hover:bg-surface-hover"
            >
              Load sample tasks
            </button>
          )}
        </div>
      </div>
    );
  }

  function renderRow(todo: Todo) {
    return (
      <TaskRow
        key={todo.id}
        todo={todo}
        categories={categories}
        open={openId === todo.id}
        selected={selectedId === todo.id}
        showCategory={view === 'inbox' || view === 'all'}
        reorderable={reorderable}
        onSelect={() => onSelect(todo.id)}
        onOpen={() => onOpen(openId === todo.id ? null : todo.id)}
        onToggle={() => onToggle(todo.id)}
        onDelete={() => onDelete(todo.id)}
        onChange={patch => onChange(todo.id, patch)}
      />
    );
  }

  function renderList(items: Todo[], groupLabel?: string) {
    const label = groupLabel ? `${groupLabel} tasks` : `${viewTitle(view)} tasks`;
    const rows = (
      <AnimatePresence initial={false} mode="popLayout">
        {items.map(renderRow)}
      </AnimatePresence>
    );
    if (!reorderable) {
      return (
        <ul aria-label={label}>
          {rows}
        </ul>
      );
    }
    return (
      <Reorder.Group
        aria-label={label}
        axis="y"
        values={items}
        onReorder={nextGroup => applyGroupReorder(items, nextGroup)}
      >
        {rows}
      </Reorder.Group>
    );
  }

  return (
    <>
      {groups ? (
        <div className="space-y-4">
          {groups.map(group => (
            <section key={group.key} aria-label={group.label}>
              <h2 className="py-1.5 text-xs font-medium text-muted">
                {group.label}
              </h2>
              {renderList(group.todos, group.label)}
            </section>
          ))}
        </div>
      ) : (
        renderList(todos)
      )}
    </>
  );
}
