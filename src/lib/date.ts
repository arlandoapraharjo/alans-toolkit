import type { RecurrenceRule } from '../types/todo';

const pad = (n: number) => String(n).padStart(2, '0');

const WEEKDAYS: Record<string, number> = {
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thur: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
};

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return addDaysISO(0);
}

export function nextWeekdayISO(word: string): string | undefined {
  const target = WEEKDAYS[word.toLowerCase()];
  if (target === undefined) return undefined;
  const current = new Date().getDay();
  const diff = (target - current + 7) % 7 || 7;
  return addDaysISO(diff);
}

export function nextRecurrenceDate(dueDate: string | undefined, rule: RecurrenceRule): string {
  const today = todayISO();
  const baseISO = dueDate && dueDate > today ? dueDate : today;
  const [y = 0, m = 1, d = 1] = baseISO.split('-').map(Number);
  const next = new Date(y, m - 1, d);

  if (rule === 'daily') {
    next.setDate(next.getDate() + 1);
  } else if (rule === 'weekly') {
    next.setDate(next.getDate() + 7);
  } else if (rule === 'weekdays') {
    do {
      next.setDate(next.getDate() + 1);
    } while (next.getDay() === 0 || next.getDay() === 6);
  } else if (rule === 'monthly') {
    const targetMonth = next.getMonth() + 1;
    const targetYear = next.getFullYear() + Math.floor(targetMonth / 12);
    const normalizedMonth = targetMonth % 12;
    const maxDay = new Date(targetYear, normalizedMonth + 1, 0).getDate();
    next.setFullYear(targetYear, normalizedMonth, Math.min(d, maxDay));
  }

  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
}

export function isOverdue(iso?: string): boolean {
  return !!iso && iso < todayISO();
}

export function formatDue(iso: string): string {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number);
  const due = Date.UTC(y, m - 1, d);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((due - today) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return new Date(due).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
