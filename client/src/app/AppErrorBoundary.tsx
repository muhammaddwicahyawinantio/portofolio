import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Prevent unhandled render crash from leaving a blank white screen
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-bg text-ink flex flex-col items-center justify-center px-6 text-center gap-4">
          <span className="type-mono-sm uppercase tracking-widest text-gray-700">
            500 / RENDER ERROR
          </span>
          <h1 className="type-display-sm">Something went wrong.</h1>
          <p className="max-w-md text-sm text-gray-700">
            An unexpected error occurred while rendering this view. Please reload to continue.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 bg-ink text-bg text-xs font-medium uppercase tracking-wider hover:opacity-90 transition-opacity"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
