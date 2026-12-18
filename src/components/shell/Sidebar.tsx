import { useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Folder,
  Inbox,
  ListTodo,
  MoonStar,
  Pencil,
  Plus,
  Settings,
  Sun,
  SunMedium,
  Trash2,
} from 'lucide-react';
import {
  COLLECTION_ICON_ORDER,
  COLLECTION_ICONS,
  suggestCollectionIcon,
} from '../../lib/collectionIcons';
import { DEFAULT_COLLECTIONS } from '../../lib/tasks';
import type { ViewCounts } from '../../lib/nav';
import type { CollectionIcon, CollectionItem, View } from '../../types/todo';
import { getTransitionOrigin, runThemeTransition } from '../../lib/themeTransition';
import { cn } from '../../lib/utils';
import { RollingNumber } from '../ui/RollingNumber';

interface SidebarProps {
  view: View;
  counts: ViewCounts;
  collections?: CollectionItem[];
  open: boolean;
  onNavigate: (view: View) => void;
  onAddCollection?: (name: string, icon: CollectionIcon) => boolean;
  onRenameCollection?: (oldName: string, newName: string) => boolean;
  onDeleteCollection?: (name: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

const SMART_LISTS: { view: View; label: string; icon: LucideIcon }[] = [
  { view: 'inbox', label: 'Inbox', icon: Inbox },
  { view: 'today', label: 'Today', icon: Sun },
  { view: 'upcoming', label: 'Upcoming', icon: CalendarDays },
  { view: 'all', label: 'All tasks', icon: ListTodo },
  { view: 'completed', label: 'Completed', icon: CheckCircle2 },
];

function NavItem({
  active,
  icon: Icon,
  label,
  count,
  countClassName,
  onClick,
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  count: number;
  countClassName?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative flex min-h-11 w-full items-center gap-2.5 rounded-full px-2.5 text-[13px] transition-colors sm:min-h-0 sm:h-[30px]',
        active
          ? 'text-fg'
          : 'text-muted hover:bg-surface-hover hover:text-fg'
      )}
    >
      {active && (
        <motion.span
          layoutId="sidebar-active-bg"
          transition={{ type: 'spring', stiffness: 480, damping: 40 }}
          className="absolute inset-0 rounded-full bg-surface-hover"
          aria-hidden
        />
      )}
      <Icon
        className={cn(
          'relative h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-6 group-hover:scale-110',
          active && 'text-accent'
        )}
        strokeWidth={1.75}
      />
      <span className="relative flex-1 truncate text-left">{label}</span>
      {count > 0 && (
        <RollingNumber
          value={count}
          className={cn('relative font-mono text-[11px] text-subtle', countClassName)}
        />
      )}
    </button>
  );
}

export function Sidebar({
  view,
  counts,
  collections = DEFAULT_COLLECTIONS,
  open,
  onNavigate,
  onAddCollection,
  onRenameCollection,
  onDeleteCollection,
  theme,
  onToggleTheme,
  onOpenSettings,
}: SidebarProps) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState<CollectionIcon>('folder');
  const [manualIcon, setManualIcon] = useState(false);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const createInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (creating) createInputRef.current?.focus();
  }, [creating]);

  useEffect(() => {
    if (editingName) renameInputRef.current?.focus();
  }, [editingName]);

  const smartCount = (v: View) =>
    v === 'inbox'
      ? counts.inbox
      : v === 'today'
        ? counts.today
        : v === 'upcoming'
          ? counts.upcoming
          : v === 'completed'
            ? counts.completed
            : counts.all;

  function submitCreate() {
    if (onAddCollection?.(newName, newIcon)) {
      setNewName('');
      setNewIcon('folder');
      setManualIcon(false);
      setCreating(false);
    }
  }

  function submitRename(oldName: string) {
    onRenameCollection?.(oldName, editDraft);
    setEditingName(null);
  }

  return (
    <aside
      aria-label="Workspace"
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-panel transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        'min-[900px]:static min-[900px]:w-[248px] min-[900px]:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      <div className="flex h-11 shrink-0 items-center gap-2 px-4">
        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-fg">
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
        </div>
        <span className="text-[13px] font-semibold tracking-tight">Overclocked</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-2">
        <div className="space-y-0.5">
          {SMART_LISTS.map(item => (
            <NavItem
              key={item.view}
              active={view === item.view}
              icon={item.icon}
              label={item.label}
              count={smartCount(item.view)}
              onClick={() => onNavigate(item.view)}
            />
          ))}
        </div>

        <div className="flex items-center justify-between px-2 pb-1 pt-5">
          <p className="text-[11px] font-medium text-subtle">Collections</p>
          {onAddCollection && (
            <button
              type="button"
              onClick={() => {
                setCreating(v => !v);
                setNewName('');
                setNewIcon('folder');
                setManualIcon(false);
              }}
              aria-label="New collection"
              className="flex h-8 w-8 items-center justify-center rounded-full text-subtle transition-colors hover:bg-surface-hover hover:text-fg"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {creating && (
          <div className="mb-1.5 flex items-center gap-1 px-1">
            <button
              type="button"
              aria-label={`Collection icon: ${newIcon}`}
              title="Click to change icon"
              onClick={() => {
                setManualIcon(true);
                setNewIcon(
                  COLLECTION_ICON_ORDER[
                    (COLLECTION_ICON_ORDER.indexOf(newIcon) + 1) % COLLECTION_ICON_ORDER.length
                  ] ?? 'folder'
                );
              }}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-bg text-muted hover:text-fg"
            >
              {(() => {
                const Icon = COLLECTION_ICONS[newIcon];
                return <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />;
              })()}
            </button>
            <input
              ref={createInputRef}
              type="text"
              value={newName}
              maxLength={32}
              placeholder="Collection…"
              aria-label="New collection name"
              onChange={e => {
                const next = e.target.value;
                setNewName(next);
                if (!manualIcon) setNewIcon(suggestCollectionIcon(next));
              }}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submitCreate();
                } else if (e.key === 'Escape') {
                  setCreating(false);
                }
              }}
              className="h-7 min-w-0 flex-1 rounded-full border border-border bg-bg px-3 text-xs text-fg placeholder:text-subtle"
            />
          </div>
        )}

        <div className="space-y-0.5">
          {collections.map(col => {
            const isProtected = col.name.toLowerCase() === 'general';
            if (editingName === col.name) {
              return (
                <div key={col.name} className="px-1 py-0.5">
                  <input
                    ref={renameInputRef}
                    type="text"
                    value={editDraft}
                    maxLength={32}
                    aria-label={`Rename ${col.name}`}
                    onChange={e => setEditDraft(e.target.value)}
                    onBlur={() => submitRename(col.name)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        submitRename(col.name);
                      } else if (e.key === 'Escape') {
                        setEditingName(null);
                      }
                    }}
                    className="h-7 w-full rounded-full border border-border-strong bg-bg px-3 text-xs text-fg"
                  />
                </div>
              );
            }

            const hasActions = !isProtected && !!(onRenameCollection || onDeleteCollection);
            return (
              <div key={col.name} className="group/col relative flex items-center">
                <NavItem
                  active={view === `category:${col.name}`}
                  icon={COLLECTION_ICONS[col.icon] ?? Folder}
                  label={col.name}
                  count={counts.categories[col.name] ?? 0}
                  countClassName={
                    hasActions
                      ? 'transition-opacity group-hover/col:opacity-0 group-focus-within/col:opacity-0'
                      : undefined
                  }
                  onClick={() => onNavigate(`category:${col.name}`)}
                />
                {hasActions && (
                  <div className="absolute right-1.5 hidden items-center gap-0.5 group-hover/col:flex group-focus-within/col:flex">
                    {onRenameCollection && (
                      <button
                        type="button"
                        aria-label={`Rename ${col.name}`}
                        onClick={() => {
                          setEditingName(col.name);
                          setEditDraft(col.name);
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-subtle transition-colors hover:bg-fg/10 hover:text-fg"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                    {onDeleteCollection && (
                      <button
                        type="button"
                        aria-label={`Delete ${col.name}`}
                        onClick={() => onDeleteCollection(col.name)}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-subtle transition-colors hover:bg-fg/10 hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      <div className="flex items-center gap-1 border-t border-border px-2 py-2">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={e => runThemeTransition(getTransitionOrigin(e), onToggleTheme)}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:h-8 sm:w-8"
        >
          <AnimatePresence mode="wait" initial={false}>
            {theme === 'dark' ? (
              <motion.span
                key="sun"
                initial={{ rotate: -45, scale: 0.5, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: 45, scale: 0.5, opacity: 0 }}
                transition={{ type: 'spring', duration: 0.26, bounce: 0.25 }}
                className="flex items-center justify-center"
              >
                <SunMedium className="h-4 w-4" strokeWidth={1.75} />
              </motion.span>
            ) : (
              <motion.span
                key="moon"
                initial={{ rotate: 45, scale: 0.5, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: -45, scale: 0.5, opacity: 0 }}
                transition={{ type: 'spring', duration: 0.26, bounce: 0.25 }}
                className="flex items-center justify-center"
              >
                <MoonStar className="h-4 w-4" strokeWidth={1.75} />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:h-8 sm:w-8"
        >
          <Settings className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  );
}
