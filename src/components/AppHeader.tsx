import React from 'react';
import { Bell, ChevronDown, MapPin, Search } from 'lucide-react';
import { ALL_EGYPT_GOVERNORATES_LABEL } from '../data/constants';
import type { AppTab } from '../types/forsa';
import { ForsaLogo } from './ForsaLogo';
import { UserAvatar } from './UserAvatar';

interface AppHeaderProps {
  activeTab: AppTab;
  hideOnMobileHome?: boolean;
  onSelectTab: (tab: AppTab) => void;
  unreadNotifications: number;
  selectedGovernorate: string;
  selectedCity?: string;
  onOpenLocationPicker: () => void;
  userPhotoUrl?: string | null;
  userName?: string;
  isSignedIn?: boolean;
  onOpenNotifications: () => void;
  onQuickSearch: () => void;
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
  hideOnMobileHome = false,
  onSelectTab,
  unreadNotifications,
  selectedGovernorate,
  selectedCity = '',
  onOpenLocationPicker,
  userPhotoUrl,
  userName,
  isSignedIn = false,
  onOpenNotifications,
  onQuickSearch,
}) => {
  const locationLabel =
    selectedGovernorate === ALL_EGYPT_GOVERNORATES_LABEL
      ? 'حدد موقعك'
      : selectedCity
      ? `${selectedGovernorate} · ${selectedCity}`
      : selectedGovernorate;

  return (
    <header
      className={`${
        hideOnMobileHome ? 'hidden lg:block' : 'block'
      } sticky top-0 z-30 h-16 lg:h-[70px] bg-white/95 backdrop-blur-md border-b border-[#DCE7F5] shadow-[0_2px_14px_-8px_rgba(10,36,99,0.12)]`}
    >
      <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Zone 1 (Right in RTL): Forsa Logo */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] rounded-2xl cursor-pointer text-right"
          aria-label="العودة إلى الرئيسية - Forsa سوق مصر فرصة"
        >
          <ForsaLogo size={38} className="shadow-sm rounded-[11px]" />
          <div className="flex flex-col items-start leading-tight">
            <span className="font-display text-lg sm:text-xl font-extrabold text-[#0A2463] tracking-tight whitespace-nowrap shrink-0">
              Forsa
            </span>
            <span className="text-[11px] font-bold text-[#0FA3A3] whitespace-nowrap">
              فرصة
            </span>
          </div>
        </button>

        {/* Zone 2 (Center on Desktop): Clean single-line nav links */}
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
                    ? 'text-[#1D4ED8] font-bold'
                    : 'text-[#6B7A90] hover:text-[#0A2463] font-medium'
                }`}
              >
                {item.id === 'account' && isSignedIn && userPhotoUrl && (
                  <UserAvatar
                    src={userPhotoUrl}
                    name={userName}
                    sizeClass="w-5 h-5"
                    iconClass="w-3 h-3"
                  />
                )}
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 right-0 left-0 h-[3px] rounded-full bg-gradient-to-l from-[#2563EB] to-[#00BFA6]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3 (Left in RTL): Location Pin Button + Bell + Search */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLocationPicker}
            aria-label="تحديد الموقع من محافظات ومدن مصر"
            className="min-h-[40px] px-3 rounded-full bg-[#F4F9FF] hover:bg-[#DBEAFE] border border-[#DCE7F5] text-[#0A2463] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <MapPin className="w-4 h-4 text-[#FF8A00] shrink-0" />
            <span className="max-w-[115px] sm:max-w-[160px] truncate">{locationLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#6B7A90] shrink-0" />
          </button>

          {/* Notification Bell */}
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-[#F4F9FF] border border-[#DCE7F5] text-[#0A2463] hover:bg-[#DBEAFE] transition-colors cursor-pointer"
            aria-label={`الإشعارات${unreadNotifications > 0 ? ` (${unreadNotifications} غير مقروءة)` : ''}`}
            title="الإشعارات"
          >
            <Bell className="w-4.5 h-4.5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 rounded-full bg-[#FF8A00] ring-2 ring-white" />
            )}
          </button>

          {/* Search Icon */}
          <button
            type="button"
            onClick={onQuickSearch}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#00BFA6] text-white hover:opacity-95 shadow-sm transition-opacity cursor-pointer"
            aria-label="البحث السريع"
            title="بحث"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
