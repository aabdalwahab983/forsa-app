import React, { useEffect } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onClose, 3200);
    return () => window.clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md animate-forsa-sheet-up"
      role="status"
      aria-live="polite"
    >
      <div className="bg-[#8B5E3C] text-white rounded-xl px-4 py-3 shadow-[0_12px_32px_-8px_rgba(74,48,28,0.24)] flex items-center gap-3">
        {toast.tone === 'info' ? (
          <Info className="w-5 h-5 text-[#F0C697] shrink-0" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-[#4ADE80] shrink-0" />
        )}
        <p className="text-sm font-medium flex-1 leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onClose}
          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#D4BDA2] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="إغلاق التنبيه"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
