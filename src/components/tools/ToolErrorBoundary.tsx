import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ToolErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Tool error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="rounded-md border border-danger/30 bg-danger/10 p-4 text-[13px] text-danger">
        <p className="font-medium">This tool could not run.</p>
        <p className="mt-1">Reload the page to try again. Your files were not uploaded or stored.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 inline-flex min-h-11 items-center rounded-full border border-danger/40 bg-bg px-3.5 text-xs font-medium text-danger transition-colors hover:bg-danger/10 sm:min-h-8"
        >
          Reload
        </button>
      </div>
    );
  }
}
