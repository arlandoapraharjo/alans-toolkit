import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight, House, Search, X } from 'lucide-react';
import { TOOL_CATEGORIES, searchTools, toolPath } from '../tools/registry';
import { usePageTitle } from '../hooks/usePageTitle';
import { textInput } from '../tools/shared/ui';
import { navigateWithMorph, shouldInterceptLinkClick } from '../components/ui/MorphTransition';

export default function ToolsPage() {
  usePageTitle('Tools — Overclocked');
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const searchId = useId();
  const matches = searchTools(query);
  const groups = TOOL_CATEGORIES.map(category => ({
    category,
    tools: matches.filter(tool => tool.category === category.id),
  })).filter(group => group.tools.length > 0);
  const trimmed = query.trim();

  return (
    <div className="mx-auto w-full max-w-[960px] px-5 pb-12 pt-10 sm:px-8">
      <Link
        to="/"
        onClick={event => {
          if (!shouldInterceptLinkClick(event)) return;
          event.preventDefault();
          navigateWithMorph('/', navigate, { direction: 'back' });
        }}
        className="group mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-full text-xs text-muted transition-colors hover:text-fg sm:min-h-0"
      >
        <ArrowLeft
          aria-hidden
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
          strokeWidth={1.75}
        />
        <House
          aria-hidden
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-105"
          strokeWidth={1.75}
        />
        Home
      </Link>
      <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">Tools</h1>
      <p className="mt-2 max-w-[60ch] text-sm text-muted">
        Small utilities that run entirely in this tab. Pick a tool or search by name and format.
      </p>

      <div className="mt-6 max-w-md">
        <label htmlFor={searchId} className="block text-xs font-medium text-fg">
          Search tools
        </label>
        <div className="relative mt-1.5">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
            strokeWidth={1.75}
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Merge, split, JPG…"
            autoComplete="off"
            className={`${textInput} mt-0 pl-9 pr-9`}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-subtle hover:text-fg"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 space-y-8">
        {groups.map(({ category, tools }) => (
          <section key={category.id} aria-labelledby={`category-${category.id}`}>
            <h2 id={`category-${category.id}`} className="text-[15px] font-semibold">
              {category.title}
            </h2>
            <p className="mt-1 text-xs text-muted">{category.description}</p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {tools.map(tool => {
                const Icon = tool.icon;
                return (
                  <li key={tool.slug}>
                    <Link
                      to={toolPath(tool)}
                      className="flex h-full min-h-11 items-start gap-3 rounded-lg border border-border bg-surface p-4 transition-colors hover:bg-surface-hover"
                    >
                      <span
                        aria-hidden
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-bg text-muted"
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-fg">{tool.title}</span>
                          <ArrowRight
                            aria-hidden
                            className="h-4 w-4 shrink-0 text-subtle"
                            strokeWidth={1.75}
                          />
                        </span>
                        <span className="mt-1 block text-xs text-muted">{tool.description}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {groups.length === 0 && (
          <div className="rounded-md border border-border bg-surface p-4">
            <p className="text-sm text-fg">No tools match “{trimmed}”.</p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-2 text-xs font-medium text-accent-strong hover:underline"
            >
              Clear search
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
