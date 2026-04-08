import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Đã xảy ra lỗi. Vui lòng thử lại.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="px-4 py-1.5 rounded-xl text-xs font-medium"
              style={{
                backgroundColor: 'var(--btn-bg)',
                border: '1px solid var(--btn-border)',
                color: 'var(--btn-text)',
              }}
            >
              Thử lại
            </button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
