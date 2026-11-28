import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error.includes('Missing or insufficient permissions')
          ? 'Access was denied for this family record. Please verify your family membership or reload.'
          : parsed.error;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen app-canvas flex items-center justify-center p-6">
          <div className="max-w-md w-full bento-card squircle-card p-8 text-center">
            <div className="w-12 h-12 squircle-icon liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center mx-auto mb-4 text-lg font-semibold">
              !
            </div>
            <h1 className="font-display text-xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-2">
              Something went out of sync
            </h1>
            <p className="text-sm text-[#6E6E73] dark:text-[#98989D] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] px-5 py-2.5 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Reload OurCircle
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
