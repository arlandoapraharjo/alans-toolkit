import { Component, type ErrorInfo, type ReactNode } from 'react';
import { exportTodos } from '../../lib/backup';
import { normalizeTodo } from '../../lib/tasks';
import type { Todo } from '../../types/todo';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

function readStoredTodos(): Todo[] {
  try {
    const raw = localStorage.getItem('oc.tasks.v2');
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeTodo).filter((t): t is Todo => t !== null);
  } catch {
    return [];
  }
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled workspace error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg p-6 text-fg">
        <div className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-surface p-5">
          <div className="space-y-1">
            <h1 className="text-sm font-semibold">Something broke</h1>
            <p className="text-xs text-muted">
              Your tasks are still in this browser. Export a backup or reload to continue.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportTodos(readStoredTodos())}
              className="h-8 rounded-full border border-border bg-bg px-3.5 text-xs font-medium text-fg transition-colors hover:bg-surface-hover"
            >
              Export JSON
            </button>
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
}
