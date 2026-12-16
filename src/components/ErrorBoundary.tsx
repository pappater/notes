import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-[#FFFFFF] text-[#0A0C08] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border-2 border-[#0A0C08] p-6 sm:p-8 space-y-5 bg-[#FFFFFF]">
            <p className="font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
              Temporary Issue
            </p>
            <h2 className="font-display italic font-black text-3xl text-[#0A0C08]">
              Something went wrong while loading this page.
            </h2>
            <p className="font-sans-ui text-sm text-[#0A0C08]/75 leading-relaxed">
              {this.state.message.trim().startsWith('{')
                ? 'Please try again in a moment.'
                : this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onReset?.();
              }}
              className="px-5 py-2.5 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
