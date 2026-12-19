import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info.componentStack);
    }
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section className="notfound-wrap" role="alert">
          <div className="container">
            <p className="eyebrow">Recovery</p>
            <h1 className="section-title">Something went wrong</h1>
            <p className="section-subtitle" style={{ margin: '0 auto 28px' }}>
              This page ran into an unexpected error. Head back home or reload to try again.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12 }}>
              <a href="#/" className="btn-primary">
                Back to Home
              </a>
              <button type="button" className="btn-secondary" onClick={this.handleReload}>
                Reload page
              </button>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
