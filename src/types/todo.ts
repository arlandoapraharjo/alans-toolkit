export type Priority = 'low' | 'medium' | 'high';

export type RecurrenceRule = 'daily' | 'weekly' | 'weekdays' | 'monthly';

export type Category = string;

export type CollectionIcon =
  | 'folder'
  | 'briefcase'
  | 'user'
  | 'palette'
  | 'flame'
  | 'code'
  | 'book'
  | 'star'
  | 'bucket'
  | 'lightbulb'
  | 'cart'
  | 'heart'
  | 'dumbbell'
  | 'plane'
  | 'wallet'
  | 'home'
  | 'utensils'
  | 'music'
  | 'film'
  | 'gamepad'
  | 'graduation'
  | 'rocket'
  | 'target'
  | 'gift'
  | 'wrench'
  | 'coffee';

export interface CollectionItem {
  name: string;
  icon: CollectionIcon;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Todo {
  id: string;
  title: string;
  notes?: string;
  subtasks?: Subtask[];
  completed: boolean;
  priority: Priority;
  category: Category;
  dueDate?: string; // YYYY-MM-DD
  recurrence?: RecurrenceRule;
  estimatedTime?: string; // "15m", "1h 30m"
  createdAt: number;
  updatedAt?: number;
  completedAt?: number;
}

export type View =
  | 'inbox'
  | 'today'
  | 'upcoming'
  | 'all'
  | 'completed'
  | `category:${Category}`;
