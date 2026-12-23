import { Link } from 'react-router';

export default function RouteError() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-6 text-fg">
      <div className="w-full max-w-sm space-y-3 rounded-xl border border-border bg-surface p-5">
        <h1 className="text-sm font-semibold">This page could not load</h1>
        <p className="text-xs text-muted">
          Check your connection and try again, or return to the home page.
        </p>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="inline-flex h-8 items-center rounded-full border border-border bg-bg px-3.5 text-xs font-medium text-fg transition-colors hover:bg-surface-hover"
          >
            Home
          </Link>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-8 rounded-full bg-accent px-3.5 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover"
          >
            Reload
          </button>
        </div>
      </div>
    </div>
  );
}
