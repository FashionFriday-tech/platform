'use client';

import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  name?: string;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

function detectDomMutators(): string[] {
  if (typeof document === 'undefined') {
    return [];
  }
  const clues: string[] = [];
  const html = document.documentElement;
  if (html.classList.contains('translated-ltr') || html.classList.contains('translated-rtl')) {
    clues.push('browser-translate');
  }
  if (document.querySelector('grammarly-desktop-integration, [data-gr-ext-installed]')) {
    clues.push('grammarly-extension');
  }
  if (document.querySelector('style.darkreader, meta[name="darkreader"]')) {
    clues.push('darkreader-extension');
  }
  return clues;
}

/**
 * Reusable React Error Boundary that logs component stack, route, and DOM/extension clues
 * without crashing the entire storefront shell.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const route = typeof window !== 'undefined' ? window.location.pathname : 'unknown';
    const domClues = detectDomMutators();

    console.error(`[AppErrorBoundary:${this.props.name || 'root'}]`, {
      message: error.message,
      name: error.name,
      route,
      domClues,
      componentStack: info.componentStack,
    });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="bg-background text-foreground flex min-h-[50vh] flex-col items-center justify-center px-6 py-16 text-center">
          <h2 className="text-xl font-black tracking-tight uppercase italic">
            Something went wrong
          </h2>
          <p className="text-foreground-subtle mt-2 max-w-md text-xs">
            A display error occurred while updating this view. Reload or try again to continue
            shopping.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={this.handleReset}
              className="border-border bg-background hover:bg-background-muted border px-5 py-2.5 text-xs font-bold tracking-widest uppercase"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.reload();
                }
              }}
              className="bg-foreground text-background px-5 py-2.5 text-xs font-bold tracking-widest uppercase"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
