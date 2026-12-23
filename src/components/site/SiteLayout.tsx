import { Check } from 'lucide-react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { cn } from '../../lib/utils';

function SiteNavLink({ to, children }: { to: string; children: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'inline-flex min-h-11 items-center rounded-full px-3 text-[13px] transition-colors sm:min-h-8',
          isActive ? 'bg-surface-hover text-fg' : 'text-muted hover:bg-surface-hover hover:text-fg'
        )
      }
    >
      {children}
    </NavLink>
  );
}

export default function SiteLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <ScrollRestoration />
      <header className="border-b border-border bg-panel">
        <div className="mx-auto flex h-12 w-full max-w-[960px] items-center gap-3 px-5 sm:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-full text-[13px] font-semibold tracking-tight"
          >
            <span
              aria-hidden
              className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-fg"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
            Overclocked
          </Link>
          <nav aria-label="Primary" className="ml-auto flex items-center gap-1">
            <SiteNavLink to="/tasks">Tasks</SiteNavLink>
            <SiteNavLink to="/tools">Tools</SiteNavLink>
          </nav>
        </div>
      </header>
      <div className="flex-1">
        <Outlet />
      </div>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2 px-5 py-4 text-[11px] text-muted sm:px-8">
          <p>Files stay on this device. No accounts, no uploads, no tracking.</p>
          <Link
            to="/privacy"
            className="rounded-full px-1 underline-offset-2 hover:text-fg hover:underline"
          >
            Privacy
          </Link>
        </div>
      </footer>
    </div>
  );
}
