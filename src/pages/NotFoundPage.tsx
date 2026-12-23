import { Link } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Not found — Overclocked');
  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-16 sm:px-8">
      <p className="font-mono text-xs text-subtle">404</p>
      <h1 className="mt-2 text-xl font-semibold tracking-[-0.02em]">Page not found</h1>
      <p className="mt-2 max-w-[52ch] text-sm text-muted">
        That address does not match a page or tool. Head back to the folders or browse the full
        tool list.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-full bg-accent px-4 text-[13px] font-medium text-accent-fg transition-colors hover:bg-accent-hover sm:min-h-8"
        >
          Home
        </Link>
        <Link
          to="/tools"
          className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-[13px] font-medium text-fg transition-colors hover:bg-surface-hover sm:min-h-8"
        >
          All tools
        </Link>
      </div>
    </div>
  );
}
