import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react';
import { Link, useNavigate } from 'react-router';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Folder,
  House,
  Inbox,
  ListTodo,
  MoonStar,
  Pencil,
  Plus,
  Settings,
  Sun,
  SunMedium,
  Trash2,
  Wrench,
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
import type { ThemeId } from '../../lib/themes';
import { cn } from '../../lib/utils';
import { useDragClickGuard } from '../../hooks/useDragClickGuard';
import { RollingNumber } from '../ui/RollingNumber';
import { ThemeMenuButton } from '../ui/ThemePicker';
import { navigateWithMorph, shouldInterceptLinkClick } from '../ui/MorphTransition';

interface SidebarProps {
  view: View;
  counts: ViewCounts;
  overdueCount?: number;
  collections?: CollectionItem[];
  open: boolean;
  onNavigate: (view: View) => void;
  onAddCollection?: (name: string, icon: CollectionIcon) => boolean;
  onRenameCollection?: (oldName: string, newName: string) => boolean;
  onDeleteCollection?: (name: string) => void;
  onReorderCollections?: (next: CollectionItem[]) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  themePreset: ThemeId;
  onThemePresetChange: (theme: ThemeId) => void;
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
  onKeyDown,
  onClick,
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  count: number;
  countClassName?: string;
  onKeyDown?: (e: ReactKeyboardEvent<HTMLButtonElement>) => void;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onKeyDown={onKeyDown}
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
          active && 'text-accent-strong'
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

function CollectionRow({
  col,
  active,
  count,
  reorderable,
  canRename,
  canDelete,
  editing,
  editDraft,
  renameInputRef,
  onNavigate,
  onStartRename,
  onDelete,
  onEditDraftChange,
  onRenameCommit,
  onRenameCancel,
  onMove,
}: {
  col: CollectionItem;
  active: boolean;
  count: number;
  reorderable: boolean;
  canRename: boolean;
  canDelete: boolean;
  editing: boolean;
  editDraft: string;
  renameInputRef: RefObject<HTMLInputElement | null>;
  onNavigate: () => void;
  onStartRename: () => void;
  onDelete: () => void;
  onEditDraftChange: (value: string) => void;
  onRenameCommit: () => boolean;
  onRenameCancel: () => void;
  onMove: (delta: -1 | 1) => void;
}) {
  const dragControls = useDragControls();
  const clickGuard = useDragClickGuard();
  const [isTouch] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
  );
  const longPress = useRef<{ timer: number; x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (longPress.current) window.clearTimeout(longPress.current.timer);
    };
  }, []);

  function clearLongPress() {
    if (longPress.current) {
      window.clearTimeout(longPress.current.timer);
      longPress.current = null;
    }
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLLIElement>) {
    if (!reorderable || !isTouch || e.pointerType !== 'touch') return;
    clearLongPress();
    const nativeEvent = e.nativeEvent;
    longPress.current = {
      timer: window.setTimeout(() => {
        longPress.current = null;
        dragControls.start(nativeEvent);
      }, 180),
      x: e.clientX,
      y: e.clientY,
    };
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLLIElement>) {
    const press = longPress.current;
    if (!press) return;
    if (Math.abs(e.clientX - press.x) > 6 || Math.abs(e.clientY - press.y) > 6) clearLongPress();
  }

  function handleKeyDown(e: ReactKeyboardEvent<HTMLButtonElement>) {
    if (!reorderable || !e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    onMove(e.key === 'ArrowUp' ? -1 : 1);
  }

  const hasActions = !editing && (canRename || canDelete);

  return (
    <Reorder.Item
      value={col}
      layout="position"
      dragListener={reorderable && !isTouch && !editing}
      dragControls={dragControls}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      {...clickGuard}
      whileDrag={{ zIndex: 30, boxShadow: '0 12px 32px rgb(0 0 0 / 0.24)' }}
      transition={{ type: 'spring', stiffness: 480, damping: 40 }}
      className="group/col relative flex items-center"
    >
      {editing ? (
        <div className="flex-1 px-1 py-0.5">
          <input
            ref={renameInputRef}
            type="text"
            value={editDraft}
            maxLength={32}
            aria-label={`Rename ${col.name}`}
            onPointerDown={e => e.stopPropagation()}
            onChange={e => onEditDraftChange(e.target.value)}
            onBlur={() => {
              if (!onRenameCommit()) onRenameCancel();
            }}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onRenameCommit();
              } else if (e.key === 'Escape') {
                onRenameCancel();
              }
            }}
            className="h-7 w-full rounded-full border border-border-strong bg-bg px-3 text-xs text-fg"
          />
        </div>
      ) : (
        <>
          <NavItem
            active={active}
            icon={COLLECTION_ICONS[col.icon] ?? Folder}
            label={col.name}
            count={count}
            countClassName={
              hasActions
                ? 'transition-opacity group-hover/col:opacity-0 group-focus-within/col:opacity-0'
                : undefined
            }
            onKeyDown={handleKeyDown}
            onClick={onNavigate}
          />
          {hasActions && (
            <div className="absolute right-1.5 hidden items-center gap-0.5 group-hover/col:flex group-focus-within/col:flex">
              {canRename && (
                <button
                  type="button"
                  aria-label={`Rename ${col.name}`}
                  onClick={onStartRename}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-subtle transition-colors hover:bg-fg/10 hover:text-fg"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  aria-label={`Delete ${col.name}`}
                  onClick={onDelete}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-subtle transition-colors hover:bg-fg/10 hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          )}
        </>
      )}
    </Reorder.Item>
  );
}

export function Sidebar({
  view,
  counts,
  overdueCount = 0,
  collections = DEFAULT_COLLECTIONS,
  open,
  onNavigate,
  onAddCollection,
  onRenameCollection,
  onDeleteCollection,
  onReorderCollections,
  theme,
  onToggleTheme,
  themePreset,
  onThemePresetChange,
  onOpenSettings,
}: SidebarProps) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState<CollectionIcon>('folder');
  const [manualIcon, setManualIcon] = useState(false);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const navigateTo = useNavigate();
  const createInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  function goHome(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (!shouldInterceptLinkClick(event)) return;
    event.preventDefault();
    navigateWithMorph('/', navigateTo, { direction: 'back' });
  }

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
    const ok = onRenameCollection?.(oldName, editDraft) ?? false;
    if (ok) setEditingName(null);
    return ok;
  }

  function moveCollection(name: string, delta: -1 | 1) {
    if (!onReorderCollections) return;
    const index = collections.findIndex(c => c.name === name);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= collections.length) return;
    const next = [...collections];
    const a = next[index];
    const b = next[target];
    if (!a || !b) return;
    next[index] = b;
    next[target] = a;
    onReorderCollections(next);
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
      <Link
        to="/"
        onClick={goHome}
        aria-label="Back to home"
        title="Back to home"
        className="group flex h-11 shrink-0 items-center gap-2 px-4 transition-colors hover:bg-surface-hover"
      >
        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-fg transition-transform duration-200 group-hover:scale-105">
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
        </div>
        <span className="text-[13px] font-semibold tracking-tight text-fg">Overclocked</span>
      </Link>

      <nav className="flex-1 overflow-y-auto px-2 pb-2">
        <div className="mb-2 space-y-0.5 border-b border-border pb-2">
          <Link
            to="/"
            onClick={goHome}
            className="flex min-h-11 w-full items-center gap-2.5 rounded-full px-2.5 text-[13px] text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:min-h-0 sm:h-[30px]"
          >
            <House className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="flex-1 truncate">Home</span>
          </Link>
          <Link
            to="/tools"
            className="flex min-h-11 w-full items-center gap-2.5 rounded-full px-2.5 text-[13px] text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:min-h-0 sm:h-[30px]"
          >
            <Wrench className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="flex-1 truncate">Tools</span>
          </Link>
        </div>
        <div className="space-y-0.5">
          {SMART_LISTS.map(item => (
            <NavItem
              key={item.view}
              active={view === item.view}
              icon={item.icon}
              label={item.label}
              count={smartCount(item.view)}
              countClassName={
                item.view === 'today' && overdueCount > 0 ? 'text-danger' : undefined
              }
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

        <Reorder.Group
          axis="y"
          values={collections}
          onReorder={next => onReorderCollections?.(next)}
          className="space-y-0.5"
        >
          {collections.map(col => {
            const isProtected = col.name.toLowerCase() === 'general';
            return (
              <CollectionRow
                key={col.name}
                col={col}
                active={view === `category:${col.name}`}
                count={counts.categories[col.name] ?? 0}
                reorderable={!!onReorderCollections}
                canRename={!isProtected && !!onRenameCollection}
                canDelete={!isProtected && !!onDeleteCollection}
                editing={editingName === col.name}
                editDraft={editDraft}
                renameInputRef={renameInputRef}
                onNavigate={() => onNavigate(`category:${col.name}`)}
                onStartRename={() => {
                  setEditingName(col.name);
                  setEditDraft(col.name);
                }}
                onDelete={() => onDeleteCollection?.(col.name)}
                onEditDraftChange={setEditDraft}
                onRenameCommit={() => submitRename(col.name)}
                onRenameCancel={() => setEditingName(null)}
                onMove={delta => moveCollection(col.name, delta)}
              />
            );
          })}
        </Reorder.Group>
      </nav>

      <div className="flex items-center gap-1 border-t border-border px-2 py-2">
        <ThemeMenuButton
          value={themePreset}
          onChange={(next, event) => {
            if (next === themePreset) return;
            runThemeTransition(event ? getTransitionOrigin(event) : undefined, () =>
              onThemePresetChange(next)
            );
          }}
        />
        <div className="ml-auto flex items-center gap-1">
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
      </div>
    </aside>
  );
}
