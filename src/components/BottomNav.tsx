import React from 'react';
import { Bike, Briefcase, Home, ShoppingBag, User } from 'lucide-react';
import type { AppTab } from '../types/forsa';

interface BottomNavProps {
  activeTab: AppTab;
  cartCount?: number;
  onSelectTab: (tab: AppTab) => void;
}

const TABS: {
  id: AppTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'الرئيسية', Icon: Home },
  { id: 'jobs', label: 'الوظائف', Icon: Briefcase },
  { id: 'market', label: 'السوق', Icon: ShoppingBag },
  { id: 'delivery', label: 'التوصيل', Icon: Bike },
  { id: 'account', label: 'حسابي', Icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  cartCount = 0,
  onSelectTab,
}) => {
  return (
    <nav
      aria-label="شريط التنقل السفلي"
      className="lg:hidden fixed bottom-0 right-0 left-0 z-40 bg-[#FFFBF5]/95 backdrop-blur-md border-t border-[#E5D7C4] shadow-[0_-4px_18px_-8px_rgba(139,94,60,0.16)] pb-safe"
    >
      <div className="grid grid-cols-5 h-[64px]">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isActive ? 'text-[#1F7A6D]' : 'text-[#7D5E44] hover:text-[#3E2A1E]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="relative flex items-center justify-center">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} />
                {id === 'market' && cartCount > 0 && (
                  <span className="absolute -top-1.5 -left-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D4A017] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </span>
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  isActive ? 'font-extrabold text-[#1F7A6D]' : 'font-medium'
                }`}
              >
                {label}
              </span>
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4A017]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
