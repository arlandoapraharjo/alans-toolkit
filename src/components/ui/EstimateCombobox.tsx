import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Clock } from 'lucide-react';
import { ESTIMATES } from '../../lib/tasks';
import { cn } from '../../lib/utils';
import { usePopover } from './usePopover';

interface EstimateComboboxProps {
  value?: string;
  onChange: (value: string | undefined) => void;
  ariaLabel?: string;
  className?: string;
}

export function EstimateCombobox({
  value,
  onChange,
  ariaLabel = 'Estimate',
  className,
}: EstimateComboboxProps) {
  const { open, pos, triggerRef, menuRef, openMenu, closeMenu } = usePopover({
    menuWidth: 184,
    menuHeight: 260,
  });
  const [draft, setDraft] = useState(value ?? '');
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const options = ['', ...ESTIMATES];

  function handleOpen() {
    setDraft(value ?? '');
    setActiveIndex(-1);
    openMenu();
  }

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function commit(next: string) {
    const trimmed = next.trim().slice(0, 20);
    onChange(trimmed || undefined);
    closeMenu(true);
  }

  function onInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex(i => (i + 1) % options.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex(i => (i <= 0 ? options.length - 1 : i - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (activeIndex >= 0 && options[activeIndex] !== undefined) {
          commit(options[activeIndex]);
        } else {
          commit(draft);
        }
        break;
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
          value ? 'font-mono text-fg' : 'text-muted',
          className
        )}
      >
        <Clock className="h-3 w-3 text-muted" strokeWidth={1.75} />
        <span>{value || 'Estimate'}</span>
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-50 w-44 rounded-lg border border-border bg-surface p-1 shadow-[0_8px_24px_rgb(0_0_0/0.16)]"
        >
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Custom estimate"
            aria-expanded={true}
            aria-controls={listId}
            aria-activedescendant={activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined}
            value={draft}
            maxLength={20}
            placeholder="e.g. 1h 30m"
            onChange={e => {
              setDraft(e.target.value);
              setActiveIndex(-1);
            }}
            onKeyDown={onInputKeyDown}
            className="mb-1 h-7 w-full rounded-md border border-border bg-bg px-2 font-mono text-xs text-fg placeholder:font-sans placeholder:text-subtle"
          />

          <div id={listId} role="listbox" aria-label="Estimate presets" className="max-h-44 overflow-y-auto">
            {options.map((opt, idx) => {
              const isSelected = (value ?? '') === opt;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={opt || 'none'}
                  id={`${listId}-opt-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => commit(opt)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-xs transition-colors',
                    opt ? 'font-mono' : '',
                    isActive ? 'bg-surface-hover text-fg' : 'text-muted hover:bg-surface-hover hover:text-fg'
                  )}
                >
                  <span>{opt || 'No estimate'}</span>
                  {isSelected && <Check className="h-3 w-3 text-accent-strong" strokeWidth={2} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
