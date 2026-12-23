import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import {
  CalendarArrowUp,
  CalendarDays,
  CheckCircle2,
  Download,
  Folder,
  House,
  Inbox,
  Keyboard,
  ListTodo,
  MoonStar,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  SunMedium,
  Trash2,
  Wrench,
} from 'lucide-react';
import { FEATURE_FOLDERS } from '../tools/registry';
import { DEFAULT_COLLECTIONS } from '../lib/tasks';
import type { CollectionItem, Todo, View } from '../types/todo';
import { runThemeTransition } from '../lib/themeTransition';
import { cn } from '../lib/utils';
import { COLLECTION_ICONS } from '../lib/collectionIcons';
import { Dialog } from './ui/Dialog';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  todos: Todo[];
  collections?: CollectionItem[];
  theme: 'light' | 'dark';
  onNavigate: (view: View) => void;
  onOpenTask: (todo: Todo) => void;
  onNewTask: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts?: () => void;
  onOpenGallery?: () => void;
  onOpenPath?: (path: string) => void;
  onExport: () => void;
  onClearCompleted: () => void;
  overdueCount?: number;
  onRescheduleOverdue?: () => void;
  onLoadSamples?: () => void;
}

interface Item {
  id: string;
  group: string;
  label: string;
  icon: LucideIcon;
  hint?: string;
  run: () => void;
}

const SMART: { view: View; label: string; icon: LucideIcon }[] = [
  { view: 'inbox', label: 'Inbox', icon: Inbox },
  { view: 'today', label: 'Today', icon: Sun },
  { view: 'upcoming', label: 'Upcoming', icon: CalendarDays },
  { view: 'all', label: 'All tasks', icon: ListTodo },
  { view: 'completed', label: 'Completed', icon: CheckCircle2 },
];

export function CommandPalette({
  open,
  onClose,
  todos,
  collections = DEFAULT_COLLECTIONS,
  theme,
  onNavigate,
  onOpenTask,
  onNewTask,
  onToggleTheme,
  onOpenSettings,
  onOpenShortcuts,
  onOpenGallery,
  onOpenPath,
  onExport,
  onClearCompleted,
  overdueCount = 0,
  onRescheduleOverdue,
  onLoadSamples,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const q = query.trim().toLowerCase();

  const items: Item[] = [
    ...SMART.map(item => ({
      id: item.view,
      group: 'Go to',
      label: item.label,
      icon: item.icon,
      run: () => onNavigate(item.view),
    })),
    ...collections.map(col => ({
      id: `category:${col.name}`,
      group: 'Go to',
      label: col.name,
      icon: COLLECTION_ICONS[col.icon] ?? Folder,
      run: () => onNavigate(`category:${col.name}`),
    })),
    ...(onOpenPath
      ? [
          {
            id: 'page:home',
            group: 'Tools & pages',
            label: 'Home',
            icon: House,
            run: () => onOpenPath('/'),
          },
          {
            id: 'page:tools',
            group: 'Tools & pages',
            label: 'All tools',
            icon: Wrench,
            run: () => onOpenPath('/tools'),
          },
          ...FEATURE_FOLDERS.flatMap(folder =>
            folder.items.map(item => ({
              id: `page:${item.path}`,
              group: 'Tools & pages',
              label: item.title,
              icon: item.icon,
              run: () => onOpenPath(item.path),
            }))
          ),
        ]
      : []),
    { id: 'new', group: 'Actions', label: 'New task', icon: Plus, hint: 'n', run: onNewTask },
    ...(overdueCount > 0 && onRescheduleOverdue
      ? [
          {
            id: 'reschedule-overdue',
            group: 'Actions',
            label: `Move ${overdueCount} overdue ${overdueCount === 1 ? 'task' : 'tasks'} to Today`,
            icon: CalendarArrowUp,
            run: onRescheduleOverdue,
          },
        ]
      : []),
    ...(todos.length === 0 && onLoadSamples
      ? [
          {
            id: 'load-samples',
            group: 'Actions',
            label: 'Load sample tasks',
            icon: ListTodo,
            run: onLoadSamples,
          },
        ]
      : []),
    ...(onOpenGallery
      ? [
          {
            id: 'ascii-gallery',
            group: 'Actions',
            label: 'ASCII Art Gallery',
            icon: Sparkles,
            run: onOpenGallery,
          },
        ]
      : []),
    ...(onOpenShortcuts
      ? [
          {
            id: 'shortcuts',
            group: 'Actions',
            label: 'Keyboard shortcuts',
            icon: Keyboard,
            hint: '?',
            run: onOpenShortcuts,
          },
        ]
      : []),
    {
      id: 'settings',
      group: 'Actions',
      label: 'Settings',
      icon: Settings,
      run: onOpenSettings,
    },
    {
      id: 'theme',
      group: 'Actions',
      label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`,
      icon: theme === 'dark' ? SunMedium : MoonStar,
      run: () => runThemeTransition(undefined, onToggleTheme),
    },
    {
      id: 'export',
      group: 'Actions',
      label: 'Export tasks as JSON',
      icon: Download,
      run: onExport,
    },
    {
      id: 'clear',
      group: 'Actions',
      label: 'Clear completed tasks',
      icon: Trash2,
      run: onClearCompleted,
    },
    ...(q
      ? todos
          .filter(
            t =>
              t.title.toLowerCase().includes(q) ||
              (t.notes ?? '').toLowerCase().includes(q) ||
              t.category.toLowerCase().includes(q)
          )
          .slice(0, 6)
          .map(todo => ({
            id: `task:${todo.id}`,
            group: 'Tasks',
            label: todo.title,
            icon: ListTodo,
            hint: todo.category,
            run: () => onOpenTask(todo),
          }))
      : []),
  ].filter(item => !q || item.group === 'Tasks' || item.label.toLowerCase().includes(q));

  const activeIndex = items.length ? Math.min(index, items.length - 1) : -1;

  function activate(item: Item | undefined) {
    if (!item) return;
    onClose();
    item.run();
  }

  function moveActive(nextIndex: number) {
    setIndex(nextIndex);
    requestAnimationFrame(() => {
      listRef.current
        ?.querySelector<HTMLElement>(`[data-palette-idx="${nextIndex}"]`)
        ?.scrollIntoView({ block: 'nearest' });
    });
  }

  function handleKeys(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length) moveActive((activeIndex + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length) moveActive((activeIndex - 1 + items.length) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      activate(items[activeIndex]);
    }
  }

  let lastGroup = '';

  return (
    <Dialog open={open} onClose={onClose} labelledBy="palette-title" className="max-w-[640px]">
      <h2 id="palette-title" className="sr-only">
        Command palette
      </h2>

      <div className="flex items-center gap-2 px-3 pt-3">
        <div className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-border bg-bg px-3.5 transition-colors focus-within:border-accent-strong/60">
          <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={true}
            aria-controls={listId}
            aria-activedescendant={activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined}
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={handleKeys}
            placeholder="Search tasks or run a command…"
            aria-label="Search tasks or commands"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm placeholder:text-subtle focus:outline-none"
          />
          <kbd className="shrink-0 rounded-xs border border-border bg-surface-hover px-1.5 py-0.5 font-mono text-[11px] text-muted">
            esc
          </kbd>
        </div>
      </div>

      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Commands and tasks"
        className="max-h-[50vh] overflow-y-auto p-2"
      >
        {items.length === 0 && (
          <p className="py-6 text-center text-xs text-muted">No matching commands or tasks.</p>
        )}

        {items.map((item, i) => {
          const Icon = item.icon;
          const showGroup = item.group !== lastGroup;
          lastGroup = item.group;
          return (
            <div key={item.id}>
              {showGroup && (
                <p className="px-2 pb-1 pt-3 text-xs font-medium text-muted first:pt-1">
                  {item.group}
                </p>
              )}
              <button
                id={`${listId}-opt-${i}`}
                data-palette-idx={i}
                type="button"
                role="option"
                aria-selected={i === activeIndex}
                onMouseEnter={() => setIndex(i)}
                onClick={() => activate(item)}
                className={cn(
                  'relative flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] transition-colors',
                  i === activeIndex ? 'bg-surface-hover text-fg' : 'text-muted hover:bg-surface-hover'
                )}
              >
                {i === activeIndex && (
                  <motion.span
                    layoutId="palette-active"
                    transition={{ type: 'spring', stiffness: 520, damping: 42 }}
                    className="absolute inset-y-2.5 left-1 w-0.5 rounded-full bg-accent-strong"
                    aria-hidden
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="flex-1 truncate">{item.label}</span>
                {item.hint && (
                  <span className="font-mono text-xs text-muted">{item.hint}</span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-border px-4 py-2 font-mono text-xs text-muted">
        <span>↑↓ navigate · ↵ open</span>
        <span>esc close</span>
      </div>
    </Dialog>
  );
}
