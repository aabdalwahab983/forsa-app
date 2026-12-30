import React from 'react';
import { Bell, Plus, Search } from 'lucide-react';
import type { AppTab } from '../types/forsa';
import { ForsaLogo } from './ForsaLogo';
import { UserAvatar } from './UserAvatar';

interface AppHeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  unreadNotifications: number;
  userPhotoUrl?: string | null;
  userName?: string;
  isSignedIn?: boolean;
  onOpenNotifications: () => void;
  onQuickSearch: () => void;
  onQuickPostJob: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'jobs', label: 'الوظائف' },
  { id: 'market', label: 'السوق' },
  { id: 'delivery', label: 'التوصيل' },
  { id: 'account', label: 'حسابي' },
];

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeTab,
  onSelectTab,
  unreadNotifications,
  userPhotoUrl,
  userName,
  isSignedIn = false,
  onOpenNotifications,
  onQuickSearch,
  onQuickPostJob,
}) => {
  return (
    <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto h-full px-4 lg:px-6 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Clean single-line brand mark */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 rounded-lg cursor-pointer"
          aria-label="العودة إلى الرئيسية - فرصة FORSA"
        >
          <ForsaLogo size={32} />
          <span className="font-display text-lg font-extrabold text-[#0B2545] whitespace-nowrap shrink-0">
            فرصة
          </span>
        </button>

        {/* Zone 2: Desktop single-line nav links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-2 ${
                  isActive
                    ? 'text-[#0B2545] font-semibold'
                    : 'text-slate-600 hover:text-[#0B2545]'
                }`}
              >
                {item.id === 'account' && isSignedIn && userPhotoUrl && (
                  <UserAvatar src={userPhotoUrl} name={userName} sizeClass="w-5 h-5" iconClass="w-3 h-3" />
                )}
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 right-0 left-0 h-0.5 rounded-full bg-[#0EA5E9]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action on desktop / compact utility triggers on mobile */}
        <div className="flex items-center gap-1 lg:gap-3 shrink-0">
          <button
            type="button"
            onClick={onQuickSearch}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#0B2545] transition-colors cursor-pointer"
            aria-label="بحث سريع"
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#0B2545] transition-colors cursor-pointer"
            aria-label={`الإشعارات${unreadNotifications > 0 ? ` (${unreadNotifications} غير مقروءة)` : ''}`}
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-2.5 left-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#16A34A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('account')}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#0B2545] hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="حسابي"
          >
            <UserAvatar
              src={isSignedIn ? userPhotoUrl : null}
              name={userName}
              sizeClass="w-8 h-8"
              iconClass="w-4 h-4"
            />
          </button>

          <button
            type="button"
            onClick={onQuickPostJob}
            className="hidden lg:inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[#0B2545] hover:bg-[#133B6B] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>نشر وظيفة</span>
          </button>
        </div>
      </div>
    </header>
  );
};
