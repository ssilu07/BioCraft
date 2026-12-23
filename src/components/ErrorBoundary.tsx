/**
 * ErrorBoundary.tsx
 * Theme-aware React ErrorBoundary for isolating runtime and WebGL/3D crashes.
 */

import React from 'react';
import { AlertTriangle, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  theme?: 'dark' | 'light';
  scopeLabel?: string;
  compact?: boolean;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string | null;
  showDetails: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    componentStack: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.setState({
      error,
      componentStack: errorInfo.componentStack ?? null,
    });
    console.error(`[BioCraft ErrorBoundary:${this.props.scopeLabel ?? 'root'}]`, error, errorInfo);
  }

  private handleRetry = (): void => {
    this.setState({
      hasError: false,
      error: null,
      componentStack: null,
      showDetails: false,
    });
    this.props.onReset?.();
  };

  private handleReloadPage = (): void => {
    window.location.reload();
  };

  private toggleDetails = (): void => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isDark = (this.props.theme ?? 'dark') === 'dark';
    const compact = Boolean(this.props.compact);
    const scope = this.props.scopeLabel ?? 'BioCraft Lab';

    return (
      <div
        role="alert"
        className={`${
          compact ? 'w-full h-full min-h-[240px]' : 'w-screen h-screen'
        } flex items-center justify-center p-4 sm:p-6 transition-colors ${
          isDark ? 'bg-[#030712] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
        }`}
      >
        <div
          className={`w-full ${
            compact ? 'max-w-md p-5' : 'max-w-lg p-6 sm:p-8'
          } rounded-3xl border shadow-2xl backdrop-blur-xl ${
            isDark
              ? 'bg-slate-950/90 border-rose-500/40'
              : 'bg-white/95 border-rose-400/60'
          }`}
        >
          <div className="flex items-start gap-3 mb-4">
            <div
              className={`p-2.5 rounded-2xl border shrink-0 ${
                isDark
                  ? 'bg-rose-500/15 border-rose-500/35 text-rose-400'
                  : 'bg-rose-50 border-rose-200 text-rose-600'
              }`}
            >
              <AlertTriangle size={22} />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider font-bold text-rose-400">
                {scope} Recovery Mode
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold leading-tight mt-0.5">
                Something interrupted this view
              </h2>
              <p className={`text-xs sm:text-sm mt-1.5 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {this.state.error?.message || 'An unexpected runtime error occurred inside the simulation viewport.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mt-4">
            <button
              type="button"
              onClick={this.handleRetry}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 font-extrabold text-xs sm:text-sm hover:brightness-110 active:scale-95 transition-all"
            >
              <RotateCcw size={15} />
              <span>Retry View</span>
            </button>
            <button
              type="button"
              onClick={this.handleReloadPage}
              className={`px-4 py-2 rounded-xl border font-bold text-xs sm:text-sm transition-all active:scale-95 ${
                isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400/60'
                  : 'bg-slate-100 border-slate-300 text-slate-800 hover:border-cyan-500'
              }`}
            >
              Reload Lab
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-500/20">
            <button
              type="button"
              onClick={this.toggleDetails}
              className={`flex items-center gap-1.5 text-[11px] font-mono font-semibold ${
                isDark ? 'text-slate-400 hover:text-cyan-300' : 'text-slate-500 hover:text-cyan-700'
              }`}
            >
              {this.state.showDetails ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              <span>{this.state.showDetails ? 'Hide' : 'Show'} technical details</span>
            </button>

            {this.state.showDetails && (
              <pre
                className={`mt-2 p-3 rounded-xl border text-[10px] font-mono overflow-auto max-h-40 whitespace-pre-wrap break-words ${
                  isDark
                    ? 'bg-slate-900/90 border-slate-800 text-rose-200'
                    : 'bg-slate-50 border-slate-200 text-rose-800'
                }`}
              >
                {this.state.error?.stack || this.state.error?.message || 'No stack trace available.'}
                {this.state.componentStack ? `\n${this.state.componentStack}` : ''}
              </pre>
            )}
          </div>
        </div>
      </div>
    );
  }
}
