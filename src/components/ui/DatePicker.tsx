import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Calendar, Check } from 'lucide-react';
import { addDaysISO, formatDue } from '../../lib/date';
import { cn } from '../../lib/utils';
import { usePopover } from './usePopover';

interface DatePickerProps {
  value?: string;
  onChange: (value: string | undefined) => void;
  ariaLabel?: string;
  className?: string;
}

export function DatePicker({ value, onChange, ariaLabel = 'Due date', className }: DatePickerProps) {
  const { open, pos, triggerRef, menuRef, openMenu, closeMenu } = usePopover({
    menuWidth: 208,
    menuHeight: 220,
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const listboxRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const quickPicks = [
    { label: 'Today', value: addDaysISO(0) },
    { label: 'Tomorrow', value: addDaysISO(1) },
    { label: 'Next week', value: addDaysISO(7) },
    { label: 'No date', value: '' },
  ];

  function handleOpen() {
    setActiveIndex(0);
    openMenu();
  }

  useEffect(() => {
    if (open) listboxRef.current?.focus();
  }, [open]);

  function pick(nextValue: string) {
    onChange(nextValue || undefined);
    closeMenu(true);
  }

  function onMenuKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).tagName === 'INPUT') {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeMenu(true);
      } else if (e.key === 'Tab') {
        closeMenu();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex(i => (i + 1) % quickPicks.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex(i => (i - 1 + quickPicks.length) % quickPicks.length);
        break;
      case 'Enter':
      case ' ': {
        e.preventDefault();
        const picked = quickPicks[activeIndex];
        if (picked) pick(picked.value);
        break;
      }
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        closeMenu(true);
        break;
      case 'Tab':
        closeMenu();
        break;
    }
  }

  return (
    <div className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? closeMenu() : handleOpen())}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            handleOpen();
          }
        }}
        className={cn(
          'inline-flex h-7 items-center gap-1.5 rounded-full border border-border-strong bg-surface px-2.5 text-xs transition-colors hover:border-subtle hover:text-fg',
          value ? 'text-fg' : 'text-muted',
          className
        )}
      >
        <Calendar className="h-3 w-3 text-muted" strokeWidth={1.75} />
        <span>{value ? formatDue(value) : 'Due date'}</span>
      </button>

      {open && (
        <div
          ref={menuRef}
          id={listId}
          role="dialog"
          aria-label="Choose due date"
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-50 w-48 rounded-lg border border-border bg-surface p-1 shadow-[0_8px_24px_rgb(0_0_0/0.16)]"
        >
          <div
            ref={listboxRef}
            role="listbox"
            tabIndex={-1}
            aria-label="Quick date picks"
            onKeyDown={onMenuKeyDown}
            className="outline-none"
          >
            {quickPicks.map((item, idx) => {
              const isSelected = (value ?? '') === item.value;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.label}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => pick(item.value)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors',
                    isActive ? 'bg-surface-hover text-fg' : 'text-muted hover:bg-surface-hover hover:text-fg'
                  )}
                >
                  <span>{item.label}</span>
                  {isSelected && <Check className="h-3 w-3 text-accent-strong" strokeWidth={2} />}
                </button>
              );
            })}
          </div>
          <div className="mt-1 border-t border-border p-1 pt-1.5">
            <input
              type="date"
              value={value ?? ''}
              aria-label="Custom date"
              onChange={e => pick(e.target.value)}
              onKeyDown={onMenuKeyDown}
              className="h-7 w-full rounded-md border border-border bg-bg px-2 text-xs text-fg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
