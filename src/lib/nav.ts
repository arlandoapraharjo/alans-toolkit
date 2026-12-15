import type { Category, Priority, Todo, View } from '../types/todo';
import { CATEGORIES } from './tasks';
import { addDaysISO, todayISO } from './date';

export type SortMode = 'manual' | 'dueDate' | 'priority' | 'created';

export interface DueGroup {
  key: string;
  label: string;
  todos: Todo[];
}

export interface ViewCounts {
  inbox: number;
  today: number;
  upcoming: number;
  all: number;
  completed: number;
  categories: Record<Category, number>;
}

export function viewTodos(todos: Todo[], view: View, query = '', today = todayISO()): Todo[] {
  const q = query.trim().toLowerCase();

  let list = todos.filter(t => {
    if (view === 'inbox') return !t.completed;
    if (view === 'completed') return t.completed;
    if (view === 'today') return !t.completed && !!t.dueDate && t.dueDate <= today;
    if (view === 'upcoming') return !t.completed && !!t.dueDate && t.dueDate > today;
    if (view.startsWith('category:')) return !t.completed && t.category === view.slice(9);
    return true;
  });

  if (q) {
    list = list.filter(
      t =>
        t.title.toLowerCase().includes(q) ||
        (t.notes ?? '').toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }

  if (view === 'completed') {
    return [...list].sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  }
  return list;
}

/** Incomplete tasks remaining in a view; null for views that have no "finished" state. */
export function unfinishedInView(todos: Todo[], view: View, today = todayISO()): number | null {
  if (view === 'completed') return null;
  if (view === 'all') return todos.filter(t => !t.completed).length;
  return viewTodos(todos, view, '', today).length;
}

const SMART_VIEW_ORDER: View[] = ['inbox', 'today', 'upcoming', 'all', 'completed'];

/** Position of a view in sidebar order: smart lists first, then collections in display order. */
export function viewIndex(view: View, categoryNames: readonly string[]): number {
  const smart = SMART_VIEW_ORDER.indexOf(view);
  if (smart !== -1) return smart;
  if (view.startsWith('category:')) {
    const i = categoryNames.indexOf(view.slice(9));
    return SMART_VIEW_ORDER.length + (i === -1 ? categoryNames.length : i);
  }
  return 0;
}

export type ViewDirection = 'forward' | 'back';

export function viewDirection(
  from: View,
  to: View,
  categoryNames: readonly string[]
): ViewDirection {
  return viewIndex(to, categoryNames) >= viewIndex(from, categoryNames) ? 'forward' : 'back';
}

export function viewTitle(view: View): string {
  if (view === 'inbox') return 'Inbox';
  if (view === 'today') return 'Today';
  if (view === 'upcoming') return 'Upcoming';
  if (view === 'all') return 'All tasks';
  if (view === 'completed') return 'Completed';
  return view.slice(9);
}

export function countViews(
  todos: Todo[],
  categoryNames: Category[] = CATEGORIES,
  today = todayISO()
): ViewCounts {
  const categories = Object.fromEntries(categoryNames.map(c => [c, 0])) as Record<Category, number>;
  const counts: ViewCounts = { inbox: 0, today: 0, upcoming: 0, all: todos.length, completed: 0, categories };

  for (const t of todos) {
    if (t.completed) {
      counts.completed += 1;
      continue;
    }
    counts.inbox += 1;
    categories[t.category] = (categories[t.category] ?? 0) + 1;
    if (t.dueDate && t.dueDate <= today) counts.today += 1;
    else if (t.dueDate) counts.upcoming += 1;
  }
  return counts;
}

const PRIORITY_WEIGHT: Record<Priority, number> = { high: 3, medium: 2, low: 1 };

export function sortTodos(todos: Todo[], sort: SortMode): Todo[] {
  if (sort === 'manual') return todos;
  const copy = [...todos];
  if (sort === 'priority') {
    return copy.sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
  }
  if (sort === 'created') {
    return copy.sort((a, b) => b.createdAt - a.createdAt);
  }
  // dueDate: tasks with a due date first (earliest to latest), then undated tasks
  return copy.sort((a, b) => {
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return 0;
  });
}

export function groupByDueDate(todos: Todo[], today = todayISO()): DueGroup[] {
  const tomorrow = addDaysISO(1);
  const weekEnd = addDaysISO(7);

  const buckets = {
    overdue: [] as Todo[],
    today: [] as Todo[],
    tomorrow: [] as Todo[],
    week: [] as Todo[],
    later: [] as Todo[],
    none: [] as Todo[],
  };

  for (const todo of todos) {
    if (!todo.dueDate) buckets.none.push(todo);
    else if (todo.dueDate < today) buckets.overdue.push(todo);
    else if (todo.dueDate === today) buckets.today.push(todo);
    else if (todo.dueDate === tomorrow) buckets.tomorrow.push(todo);
    else if (todo.dueDate <= weekEnd) buckets.week.push(todo);
    else buckets.later.push(todo);
  }

  const order: [keyof typeof buckets, string][] = [
    ['overdue', 'Overdue'],
    ['today', 'Today'],
    ['tomorrow', 'Tomorrow'],
    ['week', 'This week'],
    ['later', 'Later'],
    ['none', 'No date'],
  ];

  return order
    .filter(([key]) => buckets[key].length > 0)
    .map(([key, label]) => ({ key, label, todos: buckets[key] }));
}
