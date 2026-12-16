'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';

interface Props {
  children: ReactNode;
  title?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class WebglErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'The 3D graphics context encountered an unexpected error.'
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully in fallback UI
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="rounded-4 p-5 text-center d-flex flex-column align-items-center justify-content-center gap-3"
          style={{
            minHeight: 460,
            background: 'linear-gradient(135deg, #0b1120, #172554)',
            border: '1px solid rgba(248, 113, 113, 0.35)',
            color: '#f8fafc'
          }}
        >
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-circle"
            style={{
              width: 60,
              height: 60,
              background: 'rgba(239, 68, 68, 0.18)',
              color: '#fca5a5'
            }}
          >
            <AlertTriangle size={28} />
          </div>
          <h4 className="mb-0 fw-bold">{this.props.title ?? '3D Graphics Context Paused'}</h4>
          <p className="mb-0" style={{ maxWidth: 460, color: '#cbd5e1', fontSize: '0.9rem' }}>
            {this.state.errorMessage} Your browser or GPU may have briefly reset WebGL. Click below to restart the 3D engine safely.
          </p>
          <button
            type="button"
            className="btn btn-primary d-inline-flex align-items-center gap-2 fw-semibold"
            onClick={this.handleReset}
          >
            <RefreshCw size={16} /> Restart 3D Studio
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function StudioLoadingSkeleton({ label = 'Booting 3D WebGL Engine...' }: { label?: string }) {
  return (
    <div
      className="rounded-4 p-5 d-flex flex-column align-items-center justify-content-center gap-3"
      style={{
        minHeight: 620,
        background: 'radial-gradient(circle at 50% 35%, #111c36 0%, #070b14 78%)',
        border: '1px solid rgba(56, 189, 248, 0.22)',
        color: '#e2e8f0'
      }}
    >
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-4"
        style={{
          width: 58,
          height: 58,
          background: 'linear-gradient(135deg, #2563eb, #06b6d4)',
          boxShadow: '0 0 28px rgba(6, 182, 212, 0.45)'
        }}
      >
        <Sparkles size={26} color="#ffffff" />
      </div>
      <div className="fw-bold" style={{ fontSize: '1.05rem', color: '#7dd3fc' }}>
        {label}
      </div>
      <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
        Loading Three.js shaders, lighting rig, and interactive 3D controls...
      </div>
    </div>
  );
}
