import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Something went wrong while rendering this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        message = parsed.error.includes('Missing or insufficient permissions')
          ? 'You do not have permission to access this record. Please check your account sign-in.'
          : parsed.error;
      }
    } catch {
      if (error.message && error.message.length < 180) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#E7E5E0] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-red-50 text-red-700 flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-semibold">Unable to load view</h1>
            <p className="mt-2 text-sm text-[#57534E] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-[#292524] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
