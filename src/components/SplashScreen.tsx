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
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-gradient-to-b from-[#F5EFE6] via-[#FBF5EC] to-[#EEDFC8] text-[#3E2A1E] px-6 py-12 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="شاشة بداية تطبيق فرصة"
    >
      <div className="h-6" />

      <div className="flex flex-col items-center text-center animate-forsa-logo-pop">
        <div className="rounded-[28px] shadow-[0_18px_40px_-14px_rgba(139,94,60,0.45)] p-1.5 bg-white border border-[#E5D7C4]">
          <ForsaLogo size={96} />
        </div>

        <h1 className="mt-7 font-display text-5xl font-extrabold tracking-tight text-[#8B5E3C]">
          فرصة
        </h1>
        <p className="mt-1.5 text-base font-bold tracking-[0.14em] text-[#8C6708]">
          السوق المصري الأصيل
        </p>

        <p className="mt-5 text-[16px] text-[#5C3D25] max-w-xs leading-relaxed font-medium">
          الوظائف وسوق البيع والشراء والتوصيل بالموتوسيكلات في منصة واحدة
        </p>
        <p className="mt-2 text-xs text-[#7D5E44]">
          من دمنهور وجنوب سيناء إلى جميع محافظات مصر
        </p>
      </div>

      <div className="w-full max-w-xs flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={onDismiss}
          className="w-full min-h-[50px] px-6 py-3 rounded-full bg-[#1F7A6D] hover:bg-[#176156] text-white font-bold text-base flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(31,122,109,0.5)] transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A017] cursor-pointer"
        >
          <span>ابدأ الآن</span>
          <ArrowLeft className="w-4.5 h-4.5" />
        </button>
        <span className="text-xs text-[#7D5E44]">
          منصة فرص العمل والسوق والتوصيل في مصر
        </span>
      </div>
    </div>
  );
};
