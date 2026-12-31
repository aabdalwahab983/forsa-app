import React, { useMemo, useState } from 'react';
import { Check, MapPin, Navigation, Search, X } from 'lucide-react';
import {
  ALL_EGYPT_GOVERNORATES_LABEL,
  EGYPT_CITIES_BY_GOVERNORATE,
  GOVERNORATES,
  type EgyptGovernorate,
} from '../data/constants';

interface LocationPickerModalProps {
  open: boolean;
  selectedGovernorate: string;
  selectedCity: string;
  onSelectLocation: (governorate: string, city: string) => void;
  onClose: () => void;
}

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  open,
  selectedGovernorate,
  selectedCity,
  onSelectLocation,
  onClose,
}) => {
  const [draftGov, setDraftGov] = useState<string>(selectedGovernorate);
  const [draftCity, setDraftCity] = useState<string>(selectedCity);
  const [query, setQuery] = useState('');

  React.useEffect(() => {
    if (open) {
      setDraftGov(selectedGovernorate);
      setDraftCity(selectedCity);
      setQuery('');
    }
  }, [open, selectedGovernorate, selectedCity]);

  const q = query.trim().toLowerCase();
  const filteredGovs = useMemo(() => {
    if (!q) return GOVERNORATES;
    return GOVERNORATES.filter((gov) => {
      if (gov.toLowerCase().includes(q)) return true;
      const cities = EGYPT_CITIES_BY_GOVERNORATE[gov] ?? [];
      return cities.some((c) => c.toLowerCase().includes(q));
    });
  }, [q]);

  if (!open) return null;

  const isAllEgypt = draftGov === ALL_EGYPT_GOVERNORATES_LABEL;
  const availableCities = !isAllEgypt
    ? EGYPT_CITIES_BY_GOVERNORATE[draftGov as EgyptGovernorate] ?? []
    : [];

  const handleChooseGov = (gov: string) => {
    setDraftGov(gov);
    setDraftCity('');
  };

  const handleConfirm = () => {
    onSelectLocation(draftGov, draftCity);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تحديد الموقع في مصر"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#F4F9FF] rounded-t-3xl sm:rounded-3xl border border-[#DCE7F5] shadow-2xl p-5 pb-7 sm:pb-5 space-y-4 max-h-[86vh] flex flex-col animate-forsa-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-[#C5D7EE] mx-auto sm:hidden shrink-0" />

        <div className="flex items-center justify-between border-b border-[#DCE7F5] pb-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-full bg-[#0FA3A3]/12 text-[#0FA3A3] flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0A2463]">
                حدد موقعك
              </h2>
              <p className="text-[11px] text-[#6B7A90]">
                اختر المحافظة والمدينة من 27 محافظة مصرية
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-white border border-[#DCE7F5] flex items-center justify-center text-[#0A2463] cursor-pointer hover:bg-[#F4F9FF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search input inside picker */}
        <div className="relative shrink-0">
          <Search className="w-4 h-4 text-[#0A2463] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم المحافظة أو المدينة..."
            className="w-full min-h-[42px] rounded-2xl bg-white border border-[#DCE7F5] pr-10 pl-4 text-sm text-[#0A2463] placeholder:text-[#6B7A90] focus:outline-none focus:border-[#0FA3A3]"
          />
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto space-y-4 pl-0.5 flex-1">
          {/* All Egypt option */}
          <button
            type="button"
            onClick={() => {
              onSelectLocation(ALL_EGYPT_GOVERNORATES_LABEL, '');
              onClose();
            }}
            className={`w-full min-h-[44px] px-4 rounded-2xl text-sm font-extrabold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              isAllEgypt
                ? 'bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white shadow-sm'
                : 'bg-white border border-[#DCE7F5] text-[#0A2463] hover:border-[#0FA3A3]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Navigation className="w-4 h-4" />
              <span>{ALL_EGYPT_GOVERNORATES_LABEL} (الكل)</span>
            </span>
            {isAllEgypt && <Check className="w-4 h-4" />}
          </button>

          {/* 27 Governorates Grid */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold text-[#0A2463] px-1">
              المحافظات ({filteredGovs.length})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {filteredGovs.map((gov) => {
                const isSelected = draftGov === gov;
                return (
                  <button
                    key={gov}
                    type="button"
                    onClick={() => handleChooseGov(gov)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-1 text-right cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#0A2463] text-white shadow-xs'
                        : 'bg-white border border-[#DCE7F5] text-[#0A2463] hover:bg-[#F4F9FF]'
                    }`}
                  >
                    <span className="truncate">{gov}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cities / Centers inside selected Governorate */}
          {!isAllEgypt && availableCities.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#DCE7F5]">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-extrabold text-[#0FA3A3]">
                  المدينة / المركز في {draftGov} (اختياري)
                </h3>
                {draftCity && (
                  <button
                    type="button"
                    onClick={() => setDraftCity('')}
                    className="text-[11px] font-bold text-[#0A2463] hover:underline cursor-pointer"
                  >
                    كل مدن {draftGov}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setDraftCity('')}
                  className={`min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    !draftCity
                      ? 'bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white'
                      : 'bg-white border border-[#DCE7F5] text-[#0A2463] hover:bg-[#F4F9FF]'
                  }`}
                >
                  كل مدن {draftGov}
                </button>
                {availableCities.map((city) => {
                  const active = draftCity === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setDraftCity(city)}
                      className={`min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white'
                          : 'bg-white border border-[#DCE7F5] text-[#0A2463] hover:bg-[#F4F9FF]'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Confirm Footer */}
        <div className="pt-2 border-t border-[#DCE7F5] flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 min-h-[46px] px-5 rounded-2xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white font-display text-sm font-extrabold shadow-sm cursor-pointer transition-colors"
          >
            {isAllEgypt
              ? 'عرض جميع محافظات مصر'
              : draftCity
              ? `تأكيد: ${draftGov} · ${draftCity}`
              : `تأكيد: ${draftGov}`}
          </button>
        </div>
      </div>
    </div>
  );
};
