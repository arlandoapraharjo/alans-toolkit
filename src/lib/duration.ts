import type { Todo } from '../types/todo';

export function parseMinutes(value?: string): number {
  if (!value) return 0;
  const str = value.toLowerCase().trim();
  let total = 0;
  for (const match of str.matchAll(
    /(\d+(?:\.\d+)?)\s*(d|day|days|h|hr|hrs|hour|hours|m|min|mins|minute|minutes)/g
  )) {
    const raw = match[1];
    const unitStr = match[2];
    if (!raw || !unitStr) continue;
    const n = parseFloat(raw);
    const unit = unitStr[0];
    total += Math.round(unit === 'd' ? n * 1440 : unit === 'h' ? n * 60 : n);
  }
  if (total === 0 && /^\d+(?:\.\d+)?$/.test(str)) total = Math.round(parseFloat(str));
  return total;
}

export function formatMinutes(total: number): string {
  if (total <= 0) return '';
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const mins = total % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (mins) parts.push(`${mins}m`);
  return parts.join(' ');
}

export function sumMinutes(todos: Todo[]): number {
  return todos.reduce((acc, t) => (t.completed ? acc : acc + parseMinutes(t.estimatedTime)), 0);
}
