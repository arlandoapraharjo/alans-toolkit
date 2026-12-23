import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '../../lib/utils';

export interface DropdownNavSubItem {
  label: string;
  description: string;
  icon: LucideIcon;
  to?: string;
  onSelect?: () => void;
  active?: boolean;
  swatch?: { light: string; dark: string; accent: string };
}

export interface DropdownNavGroup {
  title: string;
  items: DropdownNavSubItem[];
}

export interface DropdownNavItem {
  id: number | string;
  label: string;
  to?: string;
  subMenus?: DropdownNavGroup[];
}

interface DropdownNavigationProps {
  items: DropdownNavItem[];
  className?: string;
}

/**
 * Multi-column dropdown navigation inspired by @ln-dev7's `dorpdown-navigation` on 21st.dev.
 * Uses pure CSS transitions and repo design tokens to keep the entry bundle small.
 */
export function DropdownNavigation({ items, className }: DropdownNavigationProps) {
  const [openId, setOpenId] = useState<number | string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (openId === null) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenId(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenId(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openId]);

  const close = () => setOpenId(null);

  return (
    <div ref={rootRef} className={cn('relative flex items-center gap-1', className)}>
      <ul className="flex items-center gap-1">
        {items.map(item => {
          const hasMenu = !!item.subMenus?.length;
          const isOpen = openId === item.id;

          return (
            <li
              key={item.id}
              className="relative"
              onMouseEnter={() => {
                if (hasMenu) setOpenId(item.id);
              }}
              onMouseLeave={() => {
                if (hasMenu && openId === item.id) setOpenId(null);
              }}
            >
              {hasMenu ? (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className={cn(
                    'flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors sm:min-h-8',
                    isOpen
                      ? 'bg-surface-hover text-fg'
                      : 'text-muted hover:bg-surface-hover hover:text-fg'
                  )}
                >
                  <span>{item.label}</span>
                  <ChevronDown
                    aria-hidden
                    className={cn(
                      'h-3.5 w-3.5 transition-transform duration-200',
                      isOpen && 'rotate-180'
                    )}
                    strokeWidth={1.75}
                  />
                </button>
              ) : (
                <Link
                  to={item.to ?? '/'}
                  onClick={close}
                  className="flex min-h-11 items-center rounded-full px-3 text-[13px] font-medium text-muted transition-colors hover:bg-surface-hover hover:text-fg sm:min-h-8"
                >
                  {item.label}
                </Link>
              )}

              {hasMenu && isOpen && (
                <div className="panel-in absolute right-0 top-full z-50 pt-2">
                  <div
                    className={cn(
                      'grid gap-5 rounded-xl border border-border bg-surface p-4 shadow-[0_16px_40px_rgb(0_0_0/0.18)]',
                      item.subMenus!.length >= 2
                        ? 'w-[min(92vw,440px)] sm:grid-cols-2'
                        : 'w-[min(90vw,280px)]'
                    )}
                  >
                    {item.subMenus!.map(group => (
                      <div key={group.title} className="space-y-2">
                        <p className="px-2 text-[11px] font-medium text-subtle">{group.title}</p>
                        <ul className="space-y-0.5">
                          {group.items.map(sub => {
                            const Icon = sub.icon;
                            const content = (
                              <>
                                <span
                                  aria-hidden
                                  className={cn(
                                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
                                    sub.active
                                      ? 'border-accent-strong/50 bg-surface-hover text-accent-strong'
                                      : 'border-border bg-bg text-muted group-hover/item:border-border-strong group-hover/item:text-fg'
                                  )}
                                >
                                  {sub.swatch ? (
                                    <span className="flex h-4 w-4 overflow-hidden rounded-xs border border-border">
                                      <span
                                        className="flex-1"
                                        style={{ backgroundColor: sub.swatch.light }}
                                      />
                                      <span
                                        className="flex-1"
                                        style={{ backgroundColor: sub.swatch.dark }}
                                      />
                                      <span
                                        className="w-1 shrink-0"
                                        style={{ backgroundColor: sub.swatch.accent }}
                                      />
                                    </span>
                                  ) : (
                                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                                  )}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-center gap-1.5 text-xs font-medium text-fg">
                                    <span className="truncate">{sub.label}</span>
                                    {sub.active && (
                                      <Check
                                        aria-hidden
                                        className="h-3 w-3 shrink-0 text-accent-strong"
                                        strokeWidth={2.25}
                                      />
                                    )}
                                  </span>
                                  <span className="block truncate text-[11px] text-muted">
                                    {sub.description}
                                  </span>
                                </span>
                              </>
                            );

                            const rowClass =
                              'group/item flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

                            return (
                              <li key={sub.label}>
                                {sub.to ? (
                                  <Link to={sub.to} onClick={close} className={rowClass}>
                                    {content}
                                  </Link>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sub.onSelect?.();
                                      close();
                                    }}
                                    className={rowClass}
                                  >
                                    {content}
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
