import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { useNavigate } from 'react-router';
import { useCollections } from './hooks/useCollections';
import { useToday } from './hooks/useToday';
import { useTodos } from './hooks/useTodos';
import { Sidebar } from './components/shell/Sidebar';
import { TopBar } from './components/shell/TopBar';
import { PageHeader, type PriorityFilter } from './components/shell/PageHeader';
import { Composer } from './components/task/Composer';
import { TaskList } from './components/task/TaskList';
import { CommandPalette } from './components/CommandPalette';
import { SettingsDialog, type ThemeMode } from './components/SettingsDialog';
import { ShortcutsDialog } from './components/ShortcutsDialog';
import { getTheme, readThemePreset, saveThemePreset, themeFaviconHref, type ThemeId } from './lib/themes';
import { AsciiCanvas } from './components/ascii/AsciiCanvas';
import { AsciiGalleryDialog } from './components/ascii/AsciiGalleryDialog';
import { Toast } from './components/ui/Toast';
import { PixelClickOverlay } from './components/ui/PixelClickOverlay';
import { RollingNumber } from './components/ui/RollingNumber';
import {
  countViews,
  sortTodos,
  unfinishedInView,
  viewDirection,
  viewTitle,
  viewTodos,
  type SortMode,
} from './lib/nav';
import { runViewTransition } from './lib/viewTransition';
import { addDaysISO } from './lib/date';
import { formatMinutes, sumMinutes } from './lib/duration';
import { exportTodos } from './lib/backup';
import { resolveAsciiAppearance } from './lib/asciiGallery';
import {
  emitPixelBurst,
  readPixelEffectsEnabled,
  savePixelEffectsEnabled,
} from './lib/pixelBurst';
import {
  deleteImportedAsciiItem,
  loadAsciiSettings,
  loadImportedAsciiItems,
  saveAsciiSettings,
  saveImportedAsciiItem,
} from './lib/asciiStorage';
import type { AsciiSettings, ImportedAsciiItem } from './types/ascii';
import type { CollectionItem, Todo, View } from './types/todo';

function readThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem('oc.theme');
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    /* ignore storage errors */
  }
  return 'system';
}

function getSystemDark(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

const SMART_VIEWS: View[] = ['inbox', 'today', 'upcoming', 'all', 'completed'];
const SORT_MODES: SortMode[] = ['manual', 'dueDate', 'priority', 'created'];

function readInitialView(validCategories: string[]): View {
  try {
    const raw = localStorage.getItem('oc.view');
    if (raw) {
      if (SMART_VIEWS.includes(raw as View)) return raw as View;
      if (raw.startsWith('category:') && validCategories.includes(raw.slice(9))) {
        return raw as View;
      }
    }
  } catch {
    /* ignore storage errors */
  }
  return 'inbox';
}

function readInitialSort(): SortMode {
  try {
    const raw = localStorage.getItem('oc.sort') as SortMode | null;
    if (raw && SORT_MODES.includes(raw)) return raw;
  } catch {
    /* ignore storage errors */
  }
  return 'manual';
}

export default function App() {
  const navigateTo = useNavigate();
  const {
    todos,
    storageError: todoStorageError,
    addTodo,
    addBatch,
    toggleTodo,
    updateTodo,
    deleteTodo,
    duplicateTodo,
    rescheduleOverdueToToday,
    clearCompleted,
    replaceTodos,
    reorderTodos,
    loadSamples,
    canUndo,
    undoLabel,
    undoAt,
    undo,
    expireUndo,
  } = useTodos();
  const {
    collections,
    storageError: collectionStorageError,
    addCollection,
    renameCollection,
    deleteCollection,
    reorderCollections,
    setCollections,
  } = useCollections();
  const storageError = todoStorageError || collectionStorageError;
  const categoryNames = useMemo(() => collections.map(c => c.name), [collections]);
  const collectionUndoRef = useRef<{
    at: number;
    snapshot: CollectionItem[];
    view: View;
  } | null>(null);

  const [themeMode, setThemeMode] = useState<ThemeMode>(readThemeMode);
  const [themePreset, setThemePreset] = useState<ThemeId>(readThemePreset);
  const [systemDark, setSystemDark] = useState<boolean>(getSystemDark);
  const theme: 'light' | 'dark' = themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;
  const [view, setView] = useState<View>(() => readInitialView(categoryNames));
  const [sort, setSort] = useState<SortMode>(readInitialSort);
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [pixelEffects, setPixelEffects] = useState<boolean>(readPixelEffectsEnabled);
  const [asciiSettings, setAsciiSettings] = useState<AsciiSettings>(() =>
    loadAsciiSettings(themePreset)
  );
  const [importedAscii, setImportedAscii] = useState<ImportedAsciiItem[]>([]);

  useEffect(() => {
    let alive = true;
    void loadImportedAsciiItems().then(items => {
      if (alive) setImportedAscii(items);
    });
    return () => {
      alive = false;
    };
  }, []);

  const updatePixelEffects = useCallback((next: boolean) => {
    setPixelEffects(next);
    savePixelEffectsEnabled(next);
  }, []);

  const updateAsciiSettings = useCallback((next: AsciiSettings) => {
    setAsciiSettings(next);
    saveAsciiSettings(next);
  }, []);

  const handleImportAscii = useCallback(async (item: ImportedAsciiItem) => {
    await saveImportedAsciiItem(item);
    setImportedAscii(prev => [item, ...prev.filter(i => i.id !== item.id)]);
  }, []);

  const handleDeleteAscii = useCallback(
    async (id: string) => {
      await deleteImportedAsciiItem(id);
      setImportedAscii(prev => prev.filter(i => i.id !== id));
      if (asciiSettings.activeId === id) {
        updateAsciiSettings({ ...asciiSettings, activeId: 'starfield', colorMode: 'auto' });
      }
    },
    [asciiSettings, updateAsciiSettings]
  );

  const activeImportedAscii = useMemo(
    () => importedAscii.find(i => i.id === asciiSettings.activeId),
    [importedAscii, asciiSettings.activeId]
  );

  const asciiAppearance = useMemo(
    () => resolveAsciiAppearance(asciiSettings, importedAscii, themePreset),
    [asciiSettings, importedAscii, themePreset]
  );

  const composerRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const today = useToday();
  const visible = useMemo(() => {
    const filtered = viewTodos(todos, view, query, today);
    const byPriority =
      priorityFilter === 'all' ? filtered : filtered.filter(t => t.priority === priorityFilter);
    return sortTodos(byPriority, sort);
  }, [todos, view, query, today, sort, priorityFilter]);
  const counts = useMemo(
    () => countViews(todos, categoryNames, today),
    [todos, categoryNames, today]
  );
  const overdueCount = useMemo(
    () => todos.filter(t => !t.completed && !!t.dueDate && t.dueDate < today).length,
    [todos, today]
  );
  const composerDefaultCategory = useMemo(() => {
    if (view.startsWith('category:')) {
      const name = view.slice(9);
      if (categoryNames.includes(name)) return name;
    }
    return categoryNames.includes('General') ? 'General' : (categoryNames[0] ?? 'General');
  }, [view, categoryNames]);
  const composerDefaultDueDate = useMemo(() => {
    if (view === 'today') return today;
    if (view === 'upcoming') return addDaysISO(1);
    return '';
  }, [view, today]);
  const todayCleared =
    view === 'today' &&
    counts.today === 0 &&
    todos.some(t => t.completed && !!t.dueDate && t.dueDate <= today);
  const visibleIds = useMemo(() => new Set(visible.map(t => t.id)), [visible]);
  const activeSelectedId = selectedId && visibleIds.has(selectedId) ? selectedId : null;
  const activeOpenId = openId && visibleIds.has(openId) ? openId : null;
  const percent =
    view === 'completed' || todos.length === 0
      ? null
      : Math.round((todos.filter(t => t.completed).length / todos.length) * 100);

  const unfinished = unfinishedInView(todos, view, today);

  const prevCelebrateRef = useRef({ todos, view, unfinished });
  useEffect(() => {
    const prev = prevCelebrateRef.current;
    prevCelebrateRef.current = { todos, view, unfinished };
    const justCompleted = todos.some(
      t => t.completed && prev.todos.some(p => p.id === t.id && !p.completed)
    );
    if (
      justCompleted &&
      prev.view === view &&
      prev.unfinished !== null &&
      prev.unfinished > 0 &&
      unfinished === 0 &&
      !query.trim()
    ) {
      emitPixelBurst({
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.28,
        kind: 'celebrate',
      });
    }
  }, [todos, view, unfinished, query]);

  const remaining = formatMinutes(
    sumMinutes(view === 'completed' ? visible : visible.filter(t => !t.completed))
  );
  const meta = (
    <>
      <RollingNumber value={visible.length} /> {visible.length === 1 ? 'task' : 'tasks'}
      {priorityFilter !== 'all' ? ` · ${priorityFilter} priority` : ''}
      {query.trim() ? ` · matching “${query.trim()}”` : ''}
      {remaining ? ` · ~${remaining} ${view === 'completed' ? 'done' : 'left'}` : ''}
    </>
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = themePreset;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', getTheme(themePreset).tokens[theme].bg);
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (icon) icon.href = themeFaviconHref(themePreset);
  }, [theme, themePreset]);

  const changeThemeMode = useCallback((next: ThemeMode) => {
    setThemeMode(next);
    try {
      localStorage.setItem('oc.theme', next);
    } catch {
      /* storage may be unavailable in private mode */
    }
  }, []);

  const changeThemePreset = useCallback((next: ThemeId) => {
    setThemePreset(next);
    saveThemePreset(next);
  }, []);

  useEffect(() => {
    document.title = `${viewTitle(view)} — Overclocked`;
    try {
      localStorage.setItem('oc.view', view);
    } catch {
      /* ignore storage errors */
    }
  }, [view]);

  useEffect(() => {
    try {
      localStorage.setItem('oc.sort', sort);
    } catch {
      /* ignore storage errors */
    }
  }, [sort]);

  useEffect(() => {
    if (!canUndo) return;
    const timer = window.setTimeout(expireUndo, 6000);
    return () => window.clearTimeout(timer);
  }, [canUndo, undoLabel, undoAt, expireUndo]);

  const navigate = useCallback(
    (next: View) => {
      const apply = () => {
        setView(next);
        setQuery('');
        setPriorityFilter('all');
        setSelectedId(null);
        setOpenId(null);
        setSidebarOpen(false);
      };
      if (next === view) {
        apply();
        return;
      }
      runViewTransition(viewDirection(view, next, categoryNames), apply);
    },
    [view, categoryNames]
  );

  const focusComposer = useCallback(() => {
    setPaletteOpen(false);
    window.setTimeout(() => composerRef.current?.focus(), 60);
  }, []);

  const openTask = useCallback(
    (todo: Todo) => {
      if (todo.completed) {
        setView('completed');
      } else if (categoryNames.includes(todo.category)) {
        setView(`category:${todo.category}`);
      } else {
        setView('all');
      }
      setQuery('');
      setPriorityFilter('all');
      setSelectedId(todo.id);
      setOpenId(todo.id);
    },
    [categoryNames]
  );

  const toggleTheme = useCallback(() => {
    changeThemeMode(theme === 'dark' ? 'light' : 'dark');
  }, [changeThemeMode, theme]);

  const handleRenameCollection = useCallback(
    (oldName: string, newName: string) => {
      const ok = renameCollection(oldName, newName);
      if (!ok) return false;
      const trimmed = newName.slice(0, 32).trim();
      if (trimmed && trimmed !== oldName) {
        const at = replaceTodos(
          todos.map(t => (t.category === oldName ? { ...t, category: trimmed } : t)),
          `Renamed ${oldName}`
        );
        collectionUndoRef.current = { at, snapshot: collections, view };
        if (view === `category:${oldName}`) setView(`category:${trimmed}`);
      }
      return true;
    },
    [renameCollection, replaceTodos, todos, view, collections]
  );

  const handleUndo = useCallback(() => {
    const pending = collectionUndoRef.current;
    const matches = !!pending && pending.at === undoAt;
    undo();
    collectionUndoRef.current = null;
    if (matches && pending) {
      setCollections(pending.snapshot);
      setView(pending.view);
    }
  }, [undo, undoAt, setCollections]);

  const handleDeleteCollection = useCallback(
    (name: string) => {
      if (name.toLowerCase() === 'general') return;
      deleteCollection(name);
      const at = replaceTodos(
        todos.map(t => (t.category === name ? { ...t, category: 'General' } : t)),
        `Deleted ${name}`
      );
      collectionUndoRef.current = { at, snapshot: collections, view };
      if (view === `category:${name}`) setView('inbox');
    },
    [collections, deleteCollection, replaceTodos, todos, view]
  );

  useEffect(() => {
    const pending = collectionUndoRef.current;
    if (pending && (!canUndo || pending.at !== undoAt)) {
      collectionUndoRef.current = null;
    }
  }, [canUndo, undoAt]);

  const handleDuplicate = useCallback(
    (id: string) => {
      const copy = duplicateTodo(id);
      if (copy) {
        setSelectedId(copy.id);
        setOpenId(copy.id);
      }
    },
    [duplicateTodo]
  );

  const handleRescheduleOverdue = useCallback(() => {
    rescheduleOverdueToToday(today);
  }, [rescheduleOverdueToToday, today]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(v => !v);
        return;
      }
      const target = e.target;
      const typing =
        target instanceof Element &&
        !!target.closest('input, textarea, select, [contenteditable="true"]');

      if (document.querySelector('dialog[open]')) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (typing) return;

      if (e.key === 'n') {
        e.preventDefault();
        focusComposer();
      } else if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key === 'Escape') {
        setSidebarOpen(false);
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, focusComposer]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-dvh overflow-hidden bg-bg text-fg">
      {sidebarOpen && (
        <div
          className="fade-in fixed inset-0 z-30 bg-black/50 min-[900px]:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}

      <Sidebar
        view={view}
        counts={counts}
        overdueCount={overdueCount}
        collections={collections}
        open={sidebarOpen}
        onNavigate={navigate}
        onAddCollection={addCollection}
        onRenameCollection={handleRenameCollection}
        onDeleteCollection={handleDeleteCollection}
        onReorderCollections={reorderCollections}
        theme={theme}
        onToggleTheme={toggleTheme}
        themePreset={themePreset}
        onThemePresetChange={changeThemePreset}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={viewTitle(view)}
          query={query}
          onQueryChange={setQuery}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenGallery={() => setGalleryOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          searchRef={searchRef}
        />

        {storageError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-danger/30 bg-danger/10 px-4 py-1.5 text-xs text-danger"
          >
            <span>{storageError}</span>
            <button
              type="button"
              onClick={() => exportTodos(todos)}
              className="shrink-0 rounded-full border border-danger/40 bg-bg px-2.5 py-0.5 text-xs font-medium text-danger transition-colors hover:bg-danger/10"
            >
              Export JSON
            </button>
          </div>
        )}

        <div
          className="relative min-h-0 flex-1 overflow-hidden"
          style={asciiAppearance.workspaceStyle}
        >
          <AsciiCanvas
            presetId={activeImportedAscii ? undefined : asciiSettings.activeId}
            imported={activeImportedAscii}
            inkColor={asciiAppearance.inkColor}
            useOriginalColors={asciiAppearance.useOriginalColors}
            speed={asciiSettings.speed}
            opacity={asciiSettings.opacity}
            paused={galleryOpen}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {asciiSettings.activeId !== 'off' && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 68% 85% at 50% 35%, color-mix(in srgb, var(--bg) 78%, transparent) 0%, transparent 100%)',
              }}
            />
          )}

          <main data-vt-content className="relative z-10 h-full overflow-y-auto">
            <div className="mx-auto w-full max-w-[720px] px-5 py-8 sm:px-8">
              <PageHeader
                title={viewTitle(view)}
                meta={meta}
                percent={percent}
                sort={sort}
                onSortChange={setSort}
                priorityFilter={priorityFilter}
                onPriorityFilterChange={setPriorityFilter}
                onClearCompleted={
                  view === 'completed' && counts.completed > 0 ? clearCompleted : undefined
                }
              />

              <div className="mt-5">
                <Composer
                  categories={categoryNames}
                  defaultCategory={composerDefaultCategory}
                  defaultDueDate={composerDefaultDueDate}
                  onAdd={addTodo}
                  onAddBatch={addBatch}
                  onOpenSettings={() => setSettingsOpen(true)}
                  inputRef={composerRef}
                />
              </div>

              <div className="mt-6">
                <TaskList
                  key={view}
                  todos={visible}
                  categories={categoryNames}
                  view={view}
                  query={query}
                  priorityFilter={priorityFilter}
                  sort={sort}
                  todayCleared={todayCleared}
                  selectedId={activeSelectedId}
                  openId={activeOpenId}
                  onSelect={setSelectedId}
                  onOpen={setOpenId}
                  onToggle={toggleTodo}
                  onDelete={deleteTodo}
                  onDuplicate={handleDuplicate}
                  onChange={updateTodo}
                  onReorder={reorderTodos}
                  onRescheduleOverdue={handleRescheduleOverdue}
                  onNavigate={navigate}
                  onFocusComposer={focusComposer}
                  onClearSearch={() => setQuery('')}
                  onClearPriorityFilter={() => setPriorityFilter('all')}
                  onLoadSamples={todos.length === 0 ? loadSamples : undefined}
                />
              </div>
            </div>
          </main>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {canUndo && (
          <Toast
            key={undoAt}
            message={undoLabel}
            actionLabel="Undo"
            actionHint="Ctrl+Z"
            onAction={handleUndo}
            onDismiss={expireUndo}
          />
        )}
      </AnimatePresence>

      {paletteOpen && (
        <CommandPalette
          open
          onClose={() => setPaletteOpen(false)}
          todos={todos}
          collections={collections}
          theme={theme}
          onNavigate={navigate}
          onOpenTask={openTask}
          onNewTask={focusComposer}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenGallery={() => setGalleryOpen(true)}
          onOpenPath={path => navigateTo(path)}
          onExport={() => exportTodos(todos)}
          onClearCompleted={clearCompleted}
          overdueCount={overdueCount}
          onRescheduleOverdue={handleRescheduleOverdue}
          onLoadSamples={loadSamples}
        />
      )}

      {shortcutsOpen && (
        <ShortcutsDialog open onClose={() => setShortcutsOpen(false)} />
      )}

      {galleryOpen && (
        <AsciiGalleryDialog
          open
          onClose={() => setGalleryOpen(false)}
          settings={asciiSettings}
          onChangeSettings={updateAsciiSettings}
          importedItems={importedAscii}
          onImportItem={handleImportAscii}
          onDeleteItem={handleDeleteAscii}
          theme={themePreset}
        />
      )}

      {settingsOpen && (
        <SettingsDialog
          open
          onClose={() => setSettingsOpen(false)}
          theme={themeMode}
          onThemeChange={changeThemeMode}
          themePreset={themePreset}
          onThemePresetChange={changeThemePreset}
          pixelEffects={pixelEffects}
          onTogglePixelEffects={updatePixelEffects}
          todos={todos}
          onImport={next => replaceTodos(next, 'Tasks imported')}
          onClearAll={() => replaceTodos([], 'All tasks cleared')}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
      )}

      <PixelClickOverlay enabled={pixelEffects} theme={themePreset} />
      </div>
    </MotionConfig>
  );
}
