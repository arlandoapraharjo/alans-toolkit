import type { Todo } from '../types/todo';
import { normalizeTodo } from './tasks';
import { todayISO } from './date';

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const MAX_BACKUP_ITEMS = 5000;

export function exportTodos(todos: Todo[]): void {
  const blob = new Blob([JSON.stringify(todos, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `oc-tasks-${todayISO()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Throws a user-facing Error when the file is not a task backup. */
export function parseBackup(text: string): Todo[] {
  if (
    text.length > MAX_BACKUP_BYTES ||
    new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES
  ) {
    throw new Error('That backup is too large. The limit is 5 MB.');
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }

  const arr = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { todos?: unknown }).todos)
      ? ((data as { todos: unknown[] }).todos)
      : null;
  if (!arr) throw new Error('Expected an array of tasks.');

  const todos = arr.slice(0, MAX_BACKUP_ITEMS).map(normalizeTodo).filter((t): t is Todo => t !== null);
  if (arr.length > 0 && todos.length === 0) throw new Error('No valid tasks found in that file.');
  return todos;
}
