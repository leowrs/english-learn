/**
 * ErrorBoundary — catches React render errors and displays fallback UI.
 */

import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[ErrorBoundary] Caught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div
          className="flex-1 flex flex-col items-center justify-center gap-5 px-6 py-12 min-h-screen"
          style={{ backgroundColor: 'var(--color-academy-bg)' }}
        >
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-3xl"
            style={{
              backgroundColor: 'rgba(231, 76, 60, 0.15)',
              color: '#e74c3c',
              border: '2px solid rgba(231, 76, 60, 0.3)',
            }}
          >
            !
          </div>

          <h3
            className="text-xl font-bold"
            style={{ color: 'var(--color-academy-text)' }}
          >
            Something went wrong
          </h3>

          <p
            className="text-sm text-center max-w-md"
            style={{ color: 'var(--color-academy-muted)' }}
          >
            {this.state.error?.message ?? 'An unexpected error occurred. Please try again.'}
          </p>

          <div className="flex gap-3 mt-2">
            <button
              className="px-5 py-2 rounded-lg text-sm font-medium cursor-pointer transition-transform hover:scale-105"
              style={{
                backgroundColor: 'var(--color-academy-primary)',
                color: '#1a1a2e',
              }}
              onClick={this.handleReset}
            >
              Try Again
            </button>
            <button
              className="px-5 py-2 rounded-lg text-sm font-medium cursor-pointer transition-transform hover:scale-105"
              style={{
                backgroundColor: 'rgba(26, 26, 46, 0.8)',
                color: 'var(--color-academy-muted)',
                border: '1px solid rgba(100, 100, 100, 0.3)',
              }}
              onClick={this.handleGoHome}
            >
              Restart App
            </button>
          </div>

          <p
            className="text-[10px] mt-4 text-center max-w-sm"
            style={{ color: 'rgba(160, 160, 176, 0.6)' }}
          >
            If this problem persists, try clearing your browser data or restarting the application.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}
