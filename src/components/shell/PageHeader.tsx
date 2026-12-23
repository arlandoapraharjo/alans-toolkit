import type { ReactNode } from 'react';
import { ArrowUpDown, Filter, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { SortMode } from '../../lib/nav';
import type { Priority } from '../../types/todo';
import { ChipSelect, type ChipOption } from '../ui/ChipSelect';

export type PriorityFilter = 'all' | Priority;

interface PageHeaderProps {
  title: string;
  meta: ReactNode;
  percent: number | null;
  sort: SortMode;
  onSortChange: (sort: SortMode) => void;
  priorityFilter?: PriorityFilter;
  onPriorityFilterChange?: (filter: PriorityFilter) => void;
  onClearCompleted?: () => void;
}

const SORT_OPTIONS: ChipOption<SortMode>[] = [
  { value: 'manual', label: 'Manual' },
  { value: 'dueDate', label: 'Due date' },
  { value: 'priority', label: 'Priority' },
  { value: 'created', label: 'Created' },
];

const PRIORITY_FILTER_OPTIONS: ChipOption<PriorityFilter>[] = [
  { value: 'all', label: 'All priorities' },
  { value: 'high', label: 'High', dotClass: 'bg-danger' },
  { value: 'medium', label: 'Medium', dotClass: 'bg-warning' },
  { value: 'low', label: 'Low', dotClass: 'bg-subtle' },
];

export function PageHeader({
  title,
  meta,
  percent,
  sort,
  onSortChange,
  priorityFilter = 'all',
  onPriorityFilterChange,
  onClearCompleted,
}: PageHeaderProps) {
  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-[-0.02em]">{title}</h1>
          <p className="mt-1 text-xs text-muted" aria-live="polite">
            {meta}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {onClearCompleted && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-bg px-2.5 text-xs text-muted transition-colors hover:border-danger/40 hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 className="h-3 w-3" strokeWidth={1.75} />
              Clear completed
            </button>
          )}
          {onPriorityFilterChange && (
            <ChipSelect
              value={priorityFilter}
              options={PRIORITY_FILTER_OPTIONS}
              onChange={onPriorityFilterChange}
              ariaLabel="Filter by priority"
              icon={<Filter className="h-3 w-3 text-subtle" strokeWidth={1.75} />}
            />
          )}
          <ChipSelect
            value={sort}
            options={SORT_OPTIONS}
            onChange={onSortChange}
            ariaLabel="Sort tasks"
            icon={<ArrowUpDown className="h-3 w-3 text-subtle" strokeWidth={1.75} />}
          />
        </div>
      </div>
      {percent !== null && (
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="All tasks completed"
          className="h-[3px] w-full overflow-hidden rounded-full bg-border"
        >
          <motion.div
            initial={false}
            animate={{ width: `${percent}%` }}
            transition={{ type: 'spring', stiffness: 140, damping: 22 }}
            className="h-full rounded-full bg-accent-strong"
          />
        </div>
      )}
    </header>
  );
}
