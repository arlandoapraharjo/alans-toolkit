import type { ReactNode } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { motion } from 'motion/react';
import type { SortMode } from '../../lib/nav';
import { ChipSelect, type ChipOption } from '../ui/ChipSelect';

interface PageHeaderProps {
  title: string;
  meta: ReactNode;
  percent: number | null;
  sort: SortMode;
  onSortChange: (sort: SortMode) => void;
}

const SORT_OPTIONS: ChipOption<SortMode>[] = [
  { value: 'manual', label: 'Manual' },
  { value: 'dueDate', label: 'Due date' },
  { value: 'priority', label: 'Priority' },
  { value: 'created', label: 'Created' },
];

export function PageHeader({ title, meta, percent, sort, onSortChange }: PageHeaderProps) {
  return (
    <header className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-[-0.02em]">{title}</h1>
          <p className="mt-1 text-xs text-muted" aria-live="polite">
            {meta}
          </p>
        </div>
        <ChipSelect
          value={sort}
          options={SORT_OPTIONS}
          onChange={onSortChange}
          ariaLabel="Sort tasks"
          icon={<ArrowUpDown className="h-3 w-3 text-subtle" strokeWidth={1.75} />}
        />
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
