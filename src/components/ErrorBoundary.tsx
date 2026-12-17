import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = `Catalog operation failed (${parsed.operationType}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F9F8F6] text-[#1A1816] flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-white border border-[#E4DFD7] p-8">
            <p className="text-xs uppercase tracking-[0.14em] text-[#6B655E] mb-3">
              Catalog Notice
            </p>
            <h1 className="font-serif text-3xl font-semibold mb-3">
              Something interrupted your session
            </h1>
            <p className="text-sm text-[#6B655E] leading-relaxed mb-6">
              {this.state.message || 'An unexpected error occurred while loading your catalog.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] transition-colors cursor-pointer"
            >
              Reload Catalog
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
