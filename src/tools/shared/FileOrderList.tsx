import { ArrowDown, ArrowUp, X } from 'lucide-react';

export interface OrderedFileItem {
  id: string;
  name: string;
  detail: string;
}

interface FileOrderListProps {
  items: OrderedFileItem[];
  disabled?: boolean;
  label?: string;
  onMove: (id: string, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
}

const iconButton =
  'flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8';

export function FileOrderList({
  items,
  disabled = false,
  label = 'Selected files',
  onMove,
  onRemove,
}: FileOrderListProps) {
  if (items.length === 0) return null;
  return (
    <ul aria-label={label} className="mt-4 space-y-2">
      {items.map((item, index) => (
        <li
          key={item.id}
          className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2"
        >
          <span className="w-5 shrink-0 font-mono text-[11px] tabular-nums text-subtle">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-fg">{item.name}</p>
            <p className="text-[11px] text-muted">{item.detail}</p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              disabled={disabled || index === 0}
              onClick={() => onMove(item.id, -1)}
              aria-label={`Move ${item.name} up`}
              className={iconButton}
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              disabled={disabled || index === items.length - 1}
              onClick={() => onMove(item.id, 1)}
              aria-label={`Move ${item.name} down`}
              className={iconButton}
            >
              <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.name}`}
              className={iconButton}
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
