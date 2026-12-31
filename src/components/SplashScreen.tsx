import React, { useEffect } from 'react';
import { ArrowLeft, Bike, Briefcase, ShoppingBag } from 'lucide-react';
import type { AppTab } from '../types/forsa';
import { ForsaLogo } from './ForsaLogo';

interface SplashScreenProps {
  onDismiss: (targetTab?: AppTab) => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#F5EFE6] text-[#3E2A1E] px-6 py-10 sm:py-12 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="شاشة الترحيب - تطبيق فرصة FORSA"
    >
      <div className="h-4" />

      <div className="flex flex-col items-center text-center animate-forsa-logo-pop w-full max-w-sm">
        <div className="rounded-[34px] shadow-[0_18px_42px_-16px_rgba(139,94,60,0.38)] p-2 bg-white border border-[#E5D7C4]">
          <ForsaLogo size={136} className="border-0" />
        </div>

        <p className="mt-6 text-base sm:text-lg text-[#5C3D25] leading-relaxed font-semibold max-w-xs">
          كل فرص العمل والتسوق والخدمات في مكان واحد
        </p>

        {/* 3 quick category buttons: وظائف، سوق، خدمات */}
        <div className="mt-6 w-full grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onDismiss('jobs')}
            className="min-h-[78px] px-2 py-3 rounded-2xl bg-[#8B5E3C] hover:bg-[#6D472B] text-white flex flex-col items-center justify-center gap-1.5 shadow-[0_6px_16px_-6px_rgba(139,94,60,0.45)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <Briefcase className="w-5 h-5" />
            <span className="font-display text-sm font-bold">وظائف</span>
          </button>

          <button
            type="button"
            onClick={() => onDismiss('market')}
            className="min-h-[78px] px-2 py-3 rounded-2xl bg-[#D4A017] hover:bg-[#B58710] text-white flex flex-col items-center justify-center gap-1.5 shadow-[0_6px_16px_-6px_rgba(212,160,23,0.45)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="font-display text-sm font-bold">سوق</span>
          </button>

          <button
            type="button"
            onClick={() => onDismiss('delivery')}
            className="min-h-[78px] px-2 py-3 rounded-2xl bg-white hover:bg-[#FBF4E9] text-[#8B5E3C] border border-[#E5D7C4] flex flex-col items-center justify-center gap-1.5 shadow-[0_4px_14px_-6px_rgba(139,94,60,0.18)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <Bike className="w-5 h-5 text-[#1F7A6D]" />
            <span className="font-display text-sm font-bold">خدمات</span>
          </button>
        </div>
      </div>

      <div className="w-full max-w-xs flex flex-col items-center gap-3.5">
        <button
          type="button"
          onClick={() => onDismiss()}
          className="w-full min-h-[52px] px-6 py-3 rounded-full bg-[#1F7A6D] hover:bg-[#176156] text-white font-display font-bold text-base flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(31,122,109,0.5)] transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A017] cursor-pointer"
        >
          <span>ابدأ الآن</span>
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-xs text-[#7D5E44]">
          منصة فرص العمل والسوق والخدمات في مصر
        </span>
      </div>
    </div>
  );
};
