import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { cn } from '../../lib/utils';

export interface SegmentedOption<T extends string> {
  id: T;
  label: ReactNode;
  disabled?: boolean;
}

interface SegmentedProps<T extends string> {
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T, event: MouseEvent<HTMLButtonElement> | null) => void;
  ariaLabel: string;
  /** Whether the control is visible; a closed <dialog> has no layout to measure. */
  active?: boolean;
  tabs?: boolean;
  idPrefix?: string;
  equal?: boolean;
  small?: boolean;
  accent?: boolean;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  active = true,
  tabs = false,
  idPrefix,
  equal = false,
  small = false,
  accent = false,
}: SegmentedProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = Math.max(
    0,
    options.findIndex(o => o.id === value)
  );
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    const button = buttonsRef.current[selectedIndex];
    if (!container || !button) return;
    const measure = () => {
      // offsetLeft/offsetWidth ignore the dialog's scale() transform, unlike getBoundingClientRect.
      if (button.offsetWidth === 0) return;
      const next = { left: button.offsetLeft, width: button.offsetWidth };
      setThumb(prev =>
        prev && prev.left === next.left && prev.width === next.width ? prev : next
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(button);
    return () => observer.disconnect();
  }, [active, selectedIndex, options]);

  function selectAt(index: number, event: MouseEvent<HTMLButtonElement> | null) {
    const next = options[index];
    if (next && !next.disabled) onChange(next.id, event);
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLButtonElement>) {
    if (!tabs || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + delta + options.length) % options.length;
    selectAt(next, null);
    buttonsRef.current[next]?.focus();
  }

  return (
    <div
      ref={containerRef}
      role={tabs ? 'tablist' : 'group'}
      aria-label={ariaLabel}
      className={cn(
        'relative rounded-full border border-border p-0.5',
        accent ? 'bg-bg' : 'bg-panel',
        equal ? 'grid' : 'inline-flex'
      )}
      style={equal ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
    >
      {active && thumb && (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-full transition-[transform,width] duration-[160ms] ease-[cubic-bezier(0.2,0,0,1)]',
            accent ? 'bg-accent' : 'bg-surface'
          )}
          style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }}
        />
      )}
      {options.map((opt, index) => {
        const selected = index === selectedIndex;
        return (
          <button
            key={opt.id}
            ref={el => {
              buttonsRef.current[index] = el;
            }}
            id={tabs && idPrefix ? `${idPrefix}-tab-${opt.id}` : undefined}
            type="button"
            role={tabs ? 'tab' : undefined}
            aria-selected={tabs ? selected : undefined}
            aria-pressed={tabs ? undefined : selected}
            aria-controls={tabs && idPrefix ? `${idPrefix}-panel-${opt.id}` : undefined}
            tabIndex={tabs ? (selected ? 0 : -1) : undefined}
            disabled={opt.disabled}
            onClick={event => selectAt(index, event)}
            onKeyDown={event => onKeyDown(index, event)}
            className={cn(
              'relative rounded-full text-xs font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-40',
              small ? 'h-6 px-2.5' : 'h-7 px-2.5',
              selected
                ? accent
                  ? 'text-accent-fg'
                  : 'text-fg'
                : 'text-muted hover:text-fg'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
