import { useCallback, useEffect, useRef, useState } from 'react';
import type { Category, Priority, RecurrenceRule, Todo } from '../types/todo';
import { addDaysISO, nextRecurrenceDate, todayISO } from '../lib/date';
import { normalizeTodo, uid } from '../lib/tasks';

const STORAGE_KEY = 'oc.tasks.v2';
const LEGACY_KEY = 'focusflow_todos_v1';

const DAY_MS = 86400000;

function sampleTodos(): Todo[] {
  const now = Date.now();
  const base = { completed: false, createdAt: now };
  return [
    { ...base, id: uid(), title: 'Review the quarterly design sprint notes', priority: 'high', category: 'Work', dueDate: addDaysISO(0), estimatedTime: '45m' },
    { ...base, id: uid(), title: 'Call the dentist and move the appointment', priority: 'medium', category: 'Personal', dueDate: addDaysISO(0), estimatedTime: '15m' },
    { ...base, id: uid(), title: 'Write the onboarding doc for the new API', priority: 'medium', category: 'Work', dueDate: addDaysISO(2), estimatedTime: '1h' },
    { ...base, id: uid(), title: 'Polish the pricing page spacing', priority: 'low', category: 'Design', estimatedTime: '30m' },
    { ...base, id: uid(), title: 'Back up the laptop before the weekend', priority: 'low', category: 'General', dueDate: addDaysISO(3), estimatedTime: '15m' },
    { ...base, id: uid(), title: 'Deploy the staging build', priority: 'high', category: 'Work', completed: true, completedAt: now - DAY_MS, estimatedTime: '20m' },
  ];
}

function readArray(key: string): unknown[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function loadTodos(): Todo[] {
  for (const key of [STORAGE_KEY, LEGACY_KEY]) {
    const arr = readArray(key);
    if (!arr) continue;
    const list = arr.map(normalizeTodo).filter((t): t is Todo => t !== null);
    if (list.length > 0 || arr.length === 0) return list;
  }
  return [];
}

interface UndoEntry {
  label: string;
  mode: 'insert' | 'replace';
  snapshot: Todo[];
  items?: { todo: Todo; index: number }[];
}

export interface NewTodo {
  title: string;
  category: Category;
  priority: Priority;
  dueDate?: string;
  recurrence?: RecurrenceRule;
  estimatedTime?: string;
  notes?: string;
}

export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>(loadTodos);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [undoState, setUndoState] = useState<{ label: string; at: number } | null>(null);

  const todosRef = useRef(todos);
  const undoRef = useRef<UndoEntry | null>(null);

  useEffect(() => {
    todosRef.current = todos;
  }, [todos]);

  const writeTodos = useCallback((list: Todo[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      setStorageError(null);
    } catch {
      setStorageError('Could not save to this browser. Your latest changes are not stored.');
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => writeTodos(todos), 250);
    return () => clearTimeout(timer);
  }, [todos, writeTodos]);

  // Flush the debounced write before the page is hidden or unloaded.
  useEffect(() => {
    const flush = () => writeTodos(todosRef.current);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [writeTodos]);

  // Adopt writes from another tab so they are not overwritten by this one.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || event.newValue === null) return;
      try {
        const parsed: unknown = JSON.parse(event.newValue);
        if (!Array.isArray(parsed)) return;
        const next = parsed.map(normalizeTodo).filter((t): t is Todo => t !== null);
        setTodos(prev => (JSON.stringify(prev) === event.newValue ? prev : next));
      } catch {
        /* ignore malformed cross-tab writes */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const recordUndo = useCallback((entry: UndoEntry) => {
    undoRef.current = entry;
    const at = Date.now();
    setUndoState({ label: entry.label, at });
    return at;
  }, []);

  const expireUndo = useCallback(() => {
    undoRef.current = null;
    setUndoState(null);
  }, []);

  const undo = useCallback(() => {
    const entry = undoRef.current;
    if (!entry) return;
    undoRef.current = null;
    setUndoState(null);
    setTodos(prev => {
      if (entry.mode === 'replace') return entry.snapshot;
      const next = [...prev];
      [...(entry.items ?? [])]
        .sort((a, b) => a.index - b.index)
        .forEach(({ todo, index }) => next.splice(Math.min(index, next.length), 0, todo));
      return next;
    });
  }, []);

  const addTodo = useCallback((input: NewTodo) => {
    const title = input.title.trim();
    if (!title) return;
    const todo: Todo = {
      id: uid(),
      title: title.slice(0, 150),
      completed: false,
      priority: input.priority,
      category: input.category,
      dueDate: input.dueDate || undefined,
      recurrence: input.recurrence || undefined,
      estimatedTime: input.estimatedTime || undefined,
      notes: input.notes || undefined,
      createdAt: Date.now(),
    };
    const commit = (next: Todo[]) => {
      todosRef.current = next;
      setTodos(next);
    };
    const next = [todo, ...todosRef.current];
    commit(next);
  }, []);

  const addBatch = useCallback(
    (items: NewTodo[]) => {
      const now = Date.now();
      const created = items
        .filter(t => t.title.trim())
        .map((t, i) => ({
          id: uid(),
          title: t.title.trim().slice(0, 150),
          completed: false,
          priority: t.priority,
          category: t.category,
          dueDate: t.dueDate || undefined,
          recurrence: t.recurrence || undefined,
          estimatedTime: t.estimatedTime || undefined,
          notes: t.notes || undefined,
          createdAt: now - i,
        }));
      if (created.length) {
        const next = [...created, ...todosRef.current];
        todosRef.current = next;
        setTodos(next);
      }
    },
    []
  );

  const toggleTodo = useCallback(
    (id: string) => {
      const list = todosRef.current;
      const target = list.find(t => t.id === id);
      if (!target) return;

      const now = Date.now();
      if (!target.completed && target.recurrence) {
        recordUndo({
          label: 'Completed recurring task',
          mode: 'replace',
          snapshot: list,
        });
        const nextTodo: Todo = {
          ...target,
          id: uid(),
          completed: false,
          completedAt: undefined,
          dueDate: nextRecurrenceDate(target.dueDate, target.recurrence),
          subtasks: target.subtasks?.map(s => ({ ...s, id: uid(), completed: false })),
          createdAt: now,
          updatedAt: undefined,
        };
        const updated = list.map(t =>
          t.id === id ? { ...t, completed: true, completedAt: now, updatedAt: now } : t
        );
        const next = [nextTodo, ...updated];
        todosRef.current = next;
        setTodos(next);
        return;
      }

      const next = list.map(t =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: t.completed ? undefined : now,
              updatedAt: now,
            }
          : t
      );
      todosRef.current = next;
      setTodos(next);
    },
    [recordUndo]
  );

  const updateTodo = useCallback((id: string, patch: Partial<Todo>) => {
    const next = todosRef.current.map(t =>
      t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t
    );
    todosRef.current = next;
    setTodos(next);
  }, []);

  const deleteTodo = useCallback(
    (id: string) => {
      const list = todosRef.current;
      const index = list.findIndex(t => t.id === id);
      const target = list[index];
      if (index === -1 || !target) return;
      recordUndo({ label: 'Task deleted', mode: 'insert', snapshot: list, items: [{ todo: target, index }] });
      const next = list.filter(t => t.id !== id);
      todosRef.current = next;
      setTodos(next);
    },
    [recordUndo]
  );

  const clearCompleted = useCallback(() => {
    const list = todosRef.current;
    const items = list.flatMap((todo, index) => (todo.completed ? [{ todo, index }] : []));
    if (!items.length) return;
    recordUndo({ label: 'Completed tasks cleared', mode: 'insert', snapshot: list, items });
    const next = list.filter(t => !t.completed);
    todosRef.current = next;
    setTodos(next);
  }, [recordUndo]);

  const replaceTodos = useCallback(
    (next: Todo[], label: string) => {
      const at = recordUndo({ label, mode: 'replace', snapshot: todosRef.current });
      todosRef.current = next;
      setTodos(next);
      return at;
    },
    [recordUndo]
  );

  const reorderTodos = useCallback((nextVisible: Todo[]) => {
    const ids = new Set(nextVisible.map(t => t.id));
    let i = 0;
    const next = todosRef.current.map(t => (ids.has(t.id) ? (nextVisible[i++] ?? t) : t));
    todosRef.current = next;
    setTodos(next);
  }, []);

  const duplicateTodo = useCallback(
    (id: string): Todo | null => {
      const list = todosRef.current;
      const index = list.findIndex(t => t.id === id);
      const target = list[index];
      if (index === -1 || !target) return null;
      const now = Date.now();
      const suffix = ' (copy)';
      const title =
        target.title.length + suffix.length <= 150
          ? `${target.title}${suffix}`
          : `${target.title.slice(0, 150 - suffix.length).trimEnd()}${suffix}`;
      const copy: Todo = {
        ...target,
        id: uid(),
        title,
        completed: false,
        completedAt: undefined,
        subtasks: target.subtasks?.map(s => ({ ...s, id: uid(), completed: false })),
        createdAt: now,
        updatedAt: undefined,
      };
      const next = [...list.slice(0, index + 1), copy, ...list.slice(index + 1)];
      recordUndo({ label: 'Task duplicated', mode: 'replace', snapshot: list });
      todosRef.current = next;
      setTodos(next);
      return copy;
    },
    [recordUndo]
  );

  const rescheduleOverdueToToday = useCallback(
    (today = todayISO()): number => {
      const list = todosRef.current;
      const count = list.filter(t => !t.completed && !!t.dueDate && t.dueDate < today).length;
      if (!count) return 0;
      const now = Date.now();
      const next = list.map(t =>
        !t.completed && !!t.dueDate && t.dueDate < today
          ? { ...t, dueDate: today, updatedAt: now }
          : t
      );
      recordUndo({
        label: `Moved ${count} overdue ${count === 1 ? 'task' : 'tasks'} to Today`,
        mode: 'replace',
        snapshot: list,
      });
      todosRef.current = next;
      setTodos(next);
      return count;
    },
    [recordUndo]
  );

  const loadSamples = useCallback(() => {
    const samples = sampleTodos();
    todosRef.current = samples;
    setTodos(samples);
  }, []);

  return {
    todos,
    storageError,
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
    canUndo: !!undoState,
    undoLabel: undoState?.label ?? '',
    undoAt: undoState?.at ?? 0,
    undo,
    expireUndo,
  };
}
