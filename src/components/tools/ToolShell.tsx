import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, House, ShieldCheck } from 'lucide-react';
import type { ToolMeta } from '../../tools/types';
import { navigateWithMorph, shouldInterceptLinkClick } from '../ui/MorphTransition';

export function ToolShell({ tool, children }: { tool: ToolMeta; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-8 sm:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted">
        <Link
          to="/"
          onClick={event => {
            if (!shouldInterceptLinkClick(event)) return;
            event.preventDefault();
            navigateWithMorph('/', navigate, { direction: 'back' });
          }}
          className="group inline-flex min-h-11 items-center gap-1.5 rounded-full transition-colors hover:text-fg sm:min-h-0"
        >
          <House
            aria-hidden
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-105"
            strokeWidth={1.75}
          />
          Home
        </Link>
        <span aria-hidden className="text-subtle">
          /
        </span>
        <Link
          to="/tools"
          className="group inline-flex min-h-11 items-center gap-1.5 rounded-full transition-colors hover:text-fg sm:min-h-0"
        >
          <ArrowLeft
            aria-hidden
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
            strokeWidth={1.75}
          />
          All tools
        </Link>
      </nav>
      <header className="mt-4 space-y-2">
        <h1 className="text-xl font-semibold tracking-[-0.02em]">{tool.title}</h1>
        <p className="max-w-[60ch] text-sm text-muted">{tool.description}</p>
      </header>
      <section
        aria-labelledby="tool-notes-heading"
        className="mt-6 rounded-md border border-border bg-surface p-4"
      >
        <h2 id="tool-notes-heading" className="flex items-center gap-2 text-xs font-medium text-fg">
          <ShieldCheck aria-hidden className="h-4 w-4 text-muted" strokeWidth={1.75} />
          Good to know
        </h2>
        <ul className="mt-2 space-y-1.5 text-xs text-muted">
          {tool.notes.map(note => (
            <li key={note} className="flex gap-2">
              <span aria-hidden className="text-subtle">
                ·
              </span>
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="mt-6">{children}</div>
    </div>
  );
}
