import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { getTheme, THEMES, type ThemeId, type ThemePreset } from '../../lib/themes';
import { cn } from '../../lib/utils';
import { usePopover } from './usePopover';

export type ThemeChangeEvent = MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>;

interface ThemePickerProps {
  value: ThemeId;
  onChange: (value: ThemeId, event: ThemeChangeEvent) => void;
}

interface ThemeListProps extends ThemePickerProps {
  variant: 'inline' | 'popover';
  id?: string;
  listRef?: RefObject<HTMLDivElement | null>;
  focusOnMount?: boolean;
  onDismiss?: () => void;
}

function ThemeSwatch({ theme, className }: { theme: ThemePreset; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('flex shrink-0 overflow-hidden border border-border', className)}
    >
      <span className="flex-1" style={{ backgroundColor: theme.tokens.light.bg }} />
      <span className="flex-1" style={{ backgroundColor: theme.tokens.dark.bg }} />
      <span className="w-1.5 shrink-0" style={{ backgroundColor: theme.tokens.dark.accent }} />
    </span>
  );
}

function ThemeList({
  value,
  onChange,
  variant,
  id,
  listRef,
  focusOnMount = false,
  onDismiss,
}: ThemeListProps) {
  const generatedId = useId();
  const listId = id ?? generatedId;
  const localRef = useRef<HTMLDivElement>(null);
  const ref = listRef ?? localRef;
  const selectedIndex = Math.max(
    0,
    THEMES.findIndex(theme => theme.id === value)
  );
  const [navIndex, setNavIndex] = useState<number | null>(null);
  const activeIndex = navIndex ?? selectedIndex;

  useEffect(() => {
    if (focusOnMount) ref.current?.focus();
  }, [focusOnMount, ref]);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const last = THEMES.length - 1;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        e.preventDefault();
        setNavIndex(activeIndex === last ? 0 : activeIndex + 1);
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        e.preventDefault();
        setNavIndex(activeIndex === 0 ? last : activeIndex - 1);
        break;
      case 'Home':
        e.preventDefault();
        setNavIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setNavIndex(last);
        break;
      case 'Enter':
      case ' ': {
        e.preventDefault();
        const theme = THEMES[activeIndex];
        if (theme) {
          setNavIndex(null);
          onChange(theme.id, e);
        }
        break;
      }
      case 'Escape':
        if (onDismiss) {
          e.preventDefault();
          e.stopPropagation();
          onDismiss();
        }
        break;
      case 'Tab':
        if (onDismiss) {
          e.preventDefault();
          onDismiss();
        }
        break;
    }
  }

  return (
    <div
      ref={ref}
      id={listId}
      role="listbox"
      aria-label="Theme"
      tabIndex={0}
      aria-activedescendant={`${listId}-opt-${activeIndex}`}
      onKeyDown={handleKeyDown}
      className={cn(variant === 'inline' ? 'space-y-1 rounded-md' : 'space-y-0.5 outline-none')}
    >
      {THEMES.map((theme, index) => {
        const selected = value === theme.id;
        const active = index === activeIndex;
        return (
          <button
            key={theme.id}
            id={`${listId}-opt-${index}`}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={selected}
            onMouseEnter={() => setNavIndex(index)}
            onClick={event => {
              setNavIndex(null);
              onChange(theme.id, event);
            }}
            className={cn(
              'flex w-full items-center gap-2.5 text-left transition-colors',
              variant === 'inline'
                ? cn(
                    'rounded-md border px-2.5 py-2',
                    selected
                      ? 'border-accent-strong bg-surface ring-1 ring-accent-strong'
                      : 'border-border bg-bg hover:border-border-strong',
                    active && !selected && 'bg-surface-hover'
                  )
                : cn(
                    'rounded-md px-2 py-1.5',
                    active ? 'bg-surface-hover text-fg' : 'text-muted hover:bg-surface-hover'
                  )
            )}
          >
            <ThemeSwatch
              theme={theme}
              className={variant === 'inline' ? 'h-7 w-7 rounded-sm' : 'h-6 w-6 rounded-xs'}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium">{theme.name}</span>
              <span className="block truncate text-[11px] text-muted">{theme.tagline}</span>
            </span>
            {selected && (
              <Check className="h-3.5 w-3.5 shrink-0 text-accent-strong" strokeWidth={2} />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ThemePicker({ value, onChange }: ThemePickerProps) {
  return <ThemeList variant="inline" value={value} onChange={onChange} />;
}

export function ThemeMenuButton({ value, onChange }: ThemePickerProps) {
  const listId = useId();
  const { open, pos, triggerRef, menuRef, openMenu, closeMenu } = usePopover({
    menuWidth: 240,
    menuHeight: 156,
  });
  const current = getTheme(value);

  function handleDismiss() {
    closeMenu(true);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Theme: ${current.name}`}
        title={`Theme: ${current.name}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) openMenu();
          }
        }}
        className={cn(
          'flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-surface-hover hover:text-fg sm:h-8 sm:w-8',
          open ? 'bg-surface-hover text-fg' : 'text-muted'
        )}
      >
        <ThemeSwatch theme={current} className="h-4 w-4 rounded-xs" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: pos.top, left: pos.left }}
            className="fixed z-50 w-60 rounded-lg border border-border bg-surface p-1 text-fg shadow-[0_8px_24px_rgb(0_0_0/0.16)]"
          >
            <ThemeList
              variant="popover"
              id={listId}
              value={value}
              focusOnMount
              onDismiss={handleDismiss}
              onChange={(next, event) => {
                closeMenu(true);
                onChange(next, event);
              }}
            />
          </div>,
          document.body
        )}
    </>
  );
}
