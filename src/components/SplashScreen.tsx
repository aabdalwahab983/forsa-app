import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ForsaLogo } from './ForsaLogo';

interface SplashScreenProps {
  onDismiss: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#0B2545] text-white px-6 py-12 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="شاشة بداية تطبيق فرصة"
    >
      <div className="h-6" />

      <div className="flex flex-col items-center text-center animate-forsa-logo-pop">
        <div className="rounded-3xl shadow-2xl shadow-sky-950/60 p-1 bg-white/10">
          <ForsaLogo size={96} />
        </div>

        <h1 className="mt-7 font-display text-5xl font-extrabold tracking-tight text-white">
          فرصة
        </h1>
        <p className="mt-1 text-lg font-semibold tracking-[0.22em] text-sky-300" dir="ltr">
          FORSA
        </p>

        <p className="mt-5 text-base text-slate-200 max-w-xs leading-relaxed">
          الوظائف وسوق البيع والشراء والتوصيل بالموتوسيكلات في منصة واحدة
        </p>
        <p className="mt-2 text-xs text-sky-200/80">
          ننطلق من طور سيناء وجنوب سيناء نحو جميع محافظات مصر
        </p>
      </div>

      <div className="w-full max-w-xs flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={onDismiss}
          className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer"
        >
          <span>ابدأ الآن</span>
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="text-[11px] text-slate-300/80">
          المرحلة الأولى — نسخة تجريبية تفاعلية
        </span>
      </div>
    </div>
  );
};
