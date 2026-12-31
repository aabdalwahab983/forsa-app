import React from 'react';
import { Bell, Plus, Search, Share2 } from 'lucide-react';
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
  onShareApp: () => void;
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
  onShareApp,
}) => {
  return (
    <header className="sticky top-0 z-30 h-16 lg:h-[70px] bg-[#FFFBF5]/95 backdrop-blur-md border-b border-[#E5D7C4] shadow-[0_2px_14px_-8px_rgba(139,94,60,0.18)]">
      <div className="max-w-7xl mx-auto h-full px-4 lg:px-6 flex items-center justify-between gap-3 lg:gap-6">
        {/* Zone 1: Brand mark with authentic Egyptian market logo */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F7A6D] rounded-2xl cursor-pointer"
          aria-label="العودة إلى الرئيسية - فرصة السوق المصري الأصيل"
        >
          <ForsaLogo size={38} className="shadow-sm rounded-[11px]" />
          <div className="flex flex-col items-start leading-tight">
            <span className="font-display text-xl font-extrabold text-[#8B5E3C] whitespace-nowrap shrink-0">
              فرصة
            </span>
            <span className="hidden sm:block text-[11px] font-semibold text-[#A07855] whitespace-nowrap">
              السوق المصري الأصيل
            </span>
          </div>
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
                className={`relative py-2 text-[15px] whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-2 ${
                  isActive
                    ? 'text-[#8B5E3C] font-bold'
                    : 'text-[#6E4E34] hover:text-[#8B5E3C] font-medium'
                }`}
              >
                {item.id === 'account' && isSignedIn && userPhotoUrl && (
                  <UserAvatar src={userPhotoUrl} name={userName} sizeClass="w-5 h-5" iconClass="w-3 h-3" />
                )}
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 right-0 left-0 h-[3px] rounded-full bg-[#D4A017]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Visible Search button, Notifications, Profile, Share, Primary Action */}
        <div className="flex items-center gap-1.5 lg:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onQuickSearch}
            className="min-w-[44px] min-h-[42px] lg:min-w-0 lg:px-3.5 flex items-center justify-center gap-1.5 rounded-full bg-[#F5EFE6] border border-[#E5D7C4] text-[#8B5E3C] hover:bg-[#EDE1D0] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            aria-label="بحث سريع"
            title="بحث"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline">بحث</span>
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full text-[#6E4E34] hover:bg-[#F5EFE6] hover:text-[#8B5E3C] transition-colors cursor-pointer"
            aria-label={`الإشعارات${unreadNotifications > 0 ? ` (${unreadNotifications} غير مقروءة)` : ''}`}
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 left-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D4A017] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('account')}
            className="lg:hidden min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full text-[#8B5E3C] hover:bg-[#F5EFE6] transition-colors cursor-pointer"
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
            onClick={onShareApp}
            className="min-w-[42px] min-h-[42px] lg:min-w-0 lg:min-h-[40px] lg:px-3.5 flex items-center justify-center gap-1.5 rounded-full text-[#6E4E34] lg:border lg:border-[#E5D7C4] lg:bg-white hover:bg-[#F5EFE6] hover:text-[#8B5E3C] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            aria-label="مشاركة التطبيق"
            title="مشاركة التطبيق"
          >
            <Share2 className="w-4.5 h-4.5 lg:w-4 lg:h-4" />
            <span className="hidden lg:inline">مشاركة</span>
          </button>

          <button
            type="button"
            onClick={onQuickPostJob}
            className="hidden lg:inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-full bg-[#1F7A6D] hover:bg-[#176156] text-white text-sm font-bold whitespace-nowrap shrink-0 shadow-[0_4px_12px_-4px_rgba(31,122,109,0.45)] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>نشر وظيفة</span>
          </button>
        </div>
      </div>
    </header>
  );
};
