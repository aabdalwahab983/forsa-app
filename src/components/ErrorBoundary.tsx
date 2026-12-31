import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMessage = 'حدث خطأ غير متوقع أثناء عرض الصفحة.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed?.error) {
        displayMessage = parsed.error.includes('permission')
          ? 'ليس لديك صلاحية للوصول إلى هذا العنصر أو تعديله.'
          : 'تعذر إتمام العملية على قاعدة البيانات حالياً.';
      }
    } catch {
      // Non-JSON error message, keep safe Arabic fallback.
    }
    return { hasError: true, message: displayMessage };
  }

  componentDidCatch(error: Error) {
    console.error('FORSA UI ErrorBoundary caught:', error);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F4F9FF] flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-white border border-[#DCE7F5] rounded-3xl shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-6 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#DBEAFE] text-[#EA580C] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-lg font-bold text-[#0A2463]">
              تعذر تحميل هذا الجزء
            </h1>
            <p className="text-sm text-[#6B7A90] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[44px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
