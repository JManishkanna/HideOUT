import React from 'react';
import { RefreshCw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-obsidian flex items-center justify-center p-6">
          <div className="sanctuary-panel max-w-md w-full p-8 text-center">
            <h1 className="text-3xl text-ivory mb-3">A quiet pause</h1>
            <p className="text-sm text-ivory-muted mb-6">
              Something unexpected interrupted this view. Refreshing should restore your HideOUT right away.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary w-full"
            >
              <RefreshCw className="w-4 h-4" />
              Reload HideOUT
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
