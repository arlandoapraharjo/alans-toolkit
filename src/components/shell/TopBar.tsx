import type { RefObject } from 'react';
import { Command, Menu, Search, X } from 'lucide-react';

interface TopBarProps {
  title: string;
  query: string;
  onQueryChange: (query: string) => void;
  onOpenPalette: () => void;
  onOpenSidebar: () => void;
  searchRef: RefObject<HTMLInputElement | null>;
}

export function TopBar({
  title,
  query,
  onQueryChange,
  onOpenPalette,
  onOpenSidebar,
  searchRef,
}: TopBarProps) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-2 border-b border-border bg-panel px-3">
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Open sidebar"
        className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:h-8 sm:w-8 min-[900px]:hidden"
      >
        <Menu className="h-4 w-4" strokeWidth={1.75} />
      </button>

      <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
        <span className="hidden text-muted sm:inline">Tasks</span>
        <span className="hidden text-subtle sm:inline">/</span>
        <span className="truncate font-medium">{title}</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <div className="relative flex items-center">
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
            className="h-7 w-32 rounded-md border border-border bg-bg pl-7 pr-6 text-xs text-fg placeholder:text-subtle transition-[width] focus:w-48 sm:w-40 sm:focus:w-60 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
              className="absolute right-1.5 flex h-4 w-4 items-center justify-center rounded text-subtle hover:text-fg"
            >
              <X className="h-3 w-3" strokeWidth={2} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenPalette}
          className="hidden h-7 items-center gap-1.5 rounded-md border border-border px-2 text-[11px] text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:flex"
        >
          <Command className="h-3 w-3" strokeWidth={2} />
          <span className="font-mono">K</span>
        </button>
      </div>
    </header>
  );
}
