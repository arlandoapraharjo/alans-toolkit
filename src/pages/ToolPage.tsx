import { Suspense } from 'react';
import { useParams } from 'react-router';
import { LoaderCircle } from 'lucide-react';
import { ToolErrorBoundary } from '../components/tools/ToolErrorBoundary';
import { ToolShell } from '../components/tools/ToolShell';
import { usePageTitle } from '../hooks/usePageTitle';
import { TOOL_COMPONENTS, findTool } from '../tools/registry';
import NotFoundPage from './NotFoundPage';

function ToolLoading() {
  return (
    <p role="status" className="flex items-center gap-2 text-xs text-muted">
      <LoaderCircle aria-hidden className="h-4 w-4 animate-spin" strokeWidth={1.75} />
      Loading tool…
    </p>
  );
}

export default function ToolPage() {
  const params = useParams<{ category: string; tool: string }>();
  const meta = findTool(params.category, params.tool);
  const Component = meta ? (TOOL_COMPONENTS[`${meta.category}/${meta.slug}`] ?? null) : null;
  usePageTitle(meta ? `${meta.title} — Overclocked` : 'Not found — Overclocked');

  if (!meta || !Component) return <NotFoundPage />;

  return (
    <ToolShell tool={meta}>
      <ToolErrorBoundary key={`${meta.category}/${meta.slug}`}>
        <Suspense fallback={<ToolLoading />}>
          <Component />
        </Suspense>
      </ToolErrorBoundary>
    </ToolShell>
  );
}
