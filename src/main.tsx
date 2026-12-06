import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface BoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Unknown error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Misete Zimare UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            backgroundColor: '#450917',
            color: '#FBF5E8',
          }}
        >
          <img
            src="/logo-misete-zimare.svg"
            alt="ምሴተ ዝማሬ"
            style={{ width: 88, height: 88, marginBottom: 16 }}
          />
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#F6D57A', marginBottom: 8 }}>
            ምሴተ ዝማሬ — ችግር ተከስቷል
          </h1>
          <p style={{ fontSize: 13, color: '#E8D8BC', maxWidth: 420, marginBottom: 16 }}>
            እባክዎ ገጹን እንደገና ይጫኑ ({this.state.errorMessage})
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 20px',
              borderRadius: 8,
              backgroundColor: '#D4A843',
              color: '#24040C',
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            እንደገና ክፈት
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

(window as unknown as { __miseteMounted?: boolean }).__miseteMounted = true;

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
