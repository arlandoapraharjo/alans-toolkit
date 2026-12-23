import type { RefObject } from 'react';
import { Link, useNavigate } from 'react-router';
import { Command, House, Keyboard, Menu, Search, Sparkles, X } from 'lucide-react';
import { navigateWithMorph, shouldInterceptLinkClick } from '../ui/MorphTransition';

interface TopBarProps {
  title: string;
  query: string;
  onQueryChange: (query: string) => void;
  onOpenPalette: () => void;
  onOpenSidebar: () => void;
  onOpenGallery?: () => void;
  onOpenShortcuts?: () => void;
  searchRef: RefObject<HTMLInputElement | null>;
}

export function TopBar({
  title,
  query,
  onQueryChange,
  onOpenPalette,
  onOpenSidebar,
  onOpenGallery,
  onOpenShortcuts,
  searchRef,
}: TopBarProps) {
  const navigateTo = useNavigate();
  return (
    <header className="flex h-11 shrink-0 items-center gap-2 border-b border-border bg-panel px-3">
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Open sidebar"
        className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:h-8 sm:w-8 min-[900px]:hidden"
      >
        <Menu className="h-4 w-4" strokeWidth={1.75} />
      </button>

      <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
        <Link
          to="/"
          onClick={event => {
            if (!shouldInterceptLinkClick(event)) return;
            event.preventDefault();
            navigateWithMorph('/', navigateTo, { direction: 'back' });
          }}
          aria-label="Back to home"
          title="Back to home"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:h-7 sm:w-7"
        >
          <House className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Link>
        <span className="hidden text-subtle sm:inline">/</span>
        <span className="hidden text-muted sm:inline">Tasks</span>
        <span className="hidden text-subtle sm:inline">/</span>
        <span className="truncate font-medium">{title}</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <div className="group/search relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-subtle"
            strokeWidth={1.75}
          />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={e => onQueryChange(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                onQueryChange('');
                e.currentTarget.blur();
              }
            }}
            placeholder="Search"
            aria-label="Search tasks"
            className="h-7 w-32 rounded-full border border-border bg-bg pl-7 pr-6 text-xs text-fg placeholder:text-subtle transition-[width] focus:w-48 sm:w-40 sm:focus:w-60 [&::-webkit-search-cancel-button]:hidden"
          />
          {!query && (
            <kbd
              aria-hidden
              className="pointer-events-none absolute right-2 hidden rounded-xs border border-border bg-surface px-1 font-mono text-[10px] text-subtle group-focus-within/search:hidden sm:inline"
            >
              /
            </kbd>
          )}
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
              className="absolute right-1.5 flex h-4 w-4 items-center justify-center rounded-full text-subtle hover:text-fg"
            >
              <X className="h-3 w-3" strokeWidth={2} />
            </button>
          )}
        </div>

        {onOpenGallery && (
          <button
            type="button"
            onClick={onOpenGallery}
            aria-label="Open ASCII gallery"
            className="flex h-7 items-center gap-1.5 rounded-full border border-border px-2.5 text-[11px] text-muted transition-colors hover:bg-surface-hover hover:text-fg"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">ASCII</span>
          </button>
        )}

        {onOpenShortcuts && (
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="hidden h-7 w-7 items-center justify-center rounded-full border border-border text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:flex"
          >
            <Keyboard className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Open command palette"
          title="Command palette (Ctrl+K)"
          className="hidden h-7 items-center gap-1.5 rounded-full border border-border px-2.5 text-[11px] text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:flex"
        >
          <Command className="h-3 w-3" strokeWidth={2} />
          <span className="font-mono">K</span>
        </button>
      </div>
    </header>
  );
}
