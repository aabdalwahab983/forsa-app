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
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#F4F9FF] text-[#0A2463] px-6 py-10 sm:py-12 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="شاشة الترحيب - تطبيق فرصة FORSA"
    >
      <div className="h-4" />

      <div className="flex flex-col items-center text-center animate-forsa-logo-pop w-full max-w-sm">
        <div className="rounded-[34px] shadow-[0_18px_42px_-14px_rgba(10,36,99,0.22)] overflow-hidden">
          <ForsaLogo size={148} />
        </div>

        <p className="mt-6 text-base sm:text-lg text-[#0A2463] leading-relaxed font-semibold max-w-xs">
          كل فرص العمل والتسوق والخدمات في مكان واحد
        </p>

        {/* 3 quick category buttons: وظائف، سوق، خدمات */}
        <div className="mt-6 w-full grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onDismiss('jobs')}
            className="min-h-[82px] px-2 py-3 rounded-2xl bg-gradient-to-br from-[#38BDF8] to-[#1D4ED8] hover:opacity-95 text-white flex flex-col items-center justify-center gap-1.5 shadow-[0_8px_20px_-6px_rgba(29,78,216,0.42)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <Briefcase className="w-5 h-5" />
            <span className="font-display text-sm font-bold">وظائف</span>
          </button>

          <button
            type="button"
            onClick={() => onDismiss('market')}
            className="min-h-[82px] px-2 py-3 rounded-2xl bg-gradient-to-br from-[#14B8A6] to-[#10B981] hover:opacity-95 text-white flex flex-col items-center justify-center gap-1.5 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.42)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="font-display text-sm font-bold">سوق</span>
          </button>

          <button
            type="button"
            onClick={() => onDismiss('delivery')}
            className="min-h-[82px] px-2 py-3 rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] hover:opacity-95 text-white flex flex-col items-center justify-center gap-1.5 shadow-[0_8px_20px_-6px_rgba(109,40,217,0.42)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <Bike className="w-5 h-5" />
            <span className="font-display text-sm font-bold">خدمات</span>
          </button>
        </div>
      </div>

      <div className="w-full max-w-xs flex flex-col items-center gap-3.5">
        <button
          type="button"
          onClick={() => onDismiss()}
          className="w-full min-h-[52px] px-6 py-3 rounded-full bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white font-display font-bold text-base flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(37,99,235,0.45)] transition-all active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8A00] cursor-pointer"
        >
          <span>ابدأ الآن</span>
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-xs text-[#6B7A90]">
          منصة فرص العمل والسوق والخدمات في مصر
        </span>
      </div>
    </div>
  );
};
