import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || '알 수 없는 오류가 발생했습니다.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[ChronoAtlas ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen bg-[#050811] text-slate-100 flex items-center justify-center p-6">
          <div className="atlas-glass rounded-2xl max-w-md w-full p-6 border border-rose-500/35 text-center space-y-4">
            <div className="text-base font-bold text-rose-300">화면 렌더링 중 오류가 발생했습니다</div>
            <p className="text-xs text-slate-300 leading-relaxed break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer transition"
            >
              페이지 새로고침
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
