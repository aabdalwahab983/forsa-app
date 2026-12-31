import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Link2, MapPin, Phone, Video, X } from 'lucide-react';
import { EGYPT_CITIES_BY_GOVERNORATE, GOVERNORATES, type EgyptGovernorate } from '../data/constants';
import { isSafeVideoUrl } from '../services/mediaUpload';
import type { SocialPost } from '../types/forsa';
import { UserAvatar } from './UserAvatar';

export interface PostSubmitPayload {
  content: string;
  postType: 'general' | 'seller';
  governorate: string;
  city?: string;
  mediaFile: File | null;
  mediaFiles?: File[];
  videoUrl?: string;
  priceEgp?: number;
  contactPhone?: string;
}

interface SellerPostComposerProps {
  isSignedIn: boolean;
  isSeller: boolean;
  userPhotoUrl?: string | null;
  userName?: string;
  defaultPhone?: string;
  forceSellerMode?: boolean;
  onSubmitPost: (payload: PostSubmitPayload) => Promise<boolean>;
  onRequireSignIn: () => void;
}

export const SellerPostComposer: React.FC<SellerPostComposerProps> = ({
  isSignedIn,
  isSeller,
  userPhotoUrl,
  userName,
  defaultPhone = '',
  forceSellerMode = false,
  onSubmitPost,
  onRequireSignIn,
}) => {
  const showSellerFields = forceSellerMode || isSeller;
  const [content, setContent] = useState('');
  const [selectedGovernorate, setSelectedGovernorate] = useState<EgyptGovernorate>('القاهرة');
  const [selectedCity, setSelectedCity] = useState<string>('مدينة نصر');
  const [priceInput, setPriceInput] = useState('');
  const [phoneInput, setPhoneInput] = useState(defaultPhone);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [showVideoInput, setShowVideoInput] = useState(false);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!phoneInput && defaultPhone) {
      setPhoneInput(defaultPhone);
    }
  }, [defaultPhone, phoneInput]);

  useEffect(() => {
    if (mediaFiles.length === 0) {
      setPreviewUrls([]);
      return;
    }
    const urls = mediaFiles.map((f) => URL.createObjectURL(f));
    setPreviewUrls(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [mediaFiles]);

  const handleFilesChange = (incomingFiles: FileList | null) => {
    setError('');
    if (!incomingFiles || incomingFiles.length === 0) return;
    const valid: File[] = [];
    for (const file of Array.from(incomingFiles)) {
      if (file.type && !file.type.startsWith('image/')) {
        setError('لإضافة فيديو، استخدم زر «رابط فيديو» والصق رابط https:// مباشر أو رابط يوتيوب.');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError('حجم كل صورة يجب ألا يتجاوز 10 ميجابايت.');
        return;
      }
      valid.push(file);
    }
    setShowVideoInput(false);
    setVideoUrlInput('');
    setMediaFiles((prev) => {
      const combined = [...prev, ...valid];
      if (combined.length > 4) {
        setError('يمكنك إرفاق 4 صور كحد أقصى في المنشور الواحد.');
      }
      return combined.slice(0, 4);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    setError('');
    const cleanContent = content.trim();
    if (cleanContent.length < 5) {
      setError('اكتب وصفاً واضحاً للمنشور (5 أحرف على الأقل).');
      return;
    }

    const cleanVideoUrl = videoUrlInput.trim();
    if (cleanVideoUrl && !isSafeVideoUrl(cleanVideoUrl)) {
      setError('رابط الفيديو يجب أن يبدأ بـ https:// وألا يتجاوز 600 حرف.');
      return;
    }

    let priceEgp: number | undefined;
    let contactPhone: string | undefined;

    if (showSellerFields) {
      const parsedPrice = Number(priceInput.trim());
      if (!priceInput.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        setError('اكتب السعر بالجنيه المصري (أكبر من صفر).');
        return;
      }
      priceEgp = Math.round(parsedPrice);

      const cleanPhone = phoneInput.replace(/\s+/g, '').trim();
      if (!/^[0-9+]{8,15}$/.test(cleanPhone)) {
        setError('اكتب رقم تواصل صحيح.');
        return;
      }
      contactPhone = cleanPhone;
    }

    setSubmitting(true);
    try {
      const selectedImages = cleanVideoUrl ? [] : mediaFiles;
      const ok = await onSubmitPost({
        content: cleanContent,
        postType: showSellerFields ? 'seller' : 'general',
        governorate: selectedGovernorate,
        city: selectedCity.trim() || undefined,
        mediaFile: selectedImages[0] ?? null,
        mediaFiles: selectedImages,
        videoUrl: cleanVideoUrl || undefined,
        priceEgp,
        contactPhone,
      });
      if (ok) {
        setContent('');
        setPriceInput('');
        setMediaFiles([]);
        setVideoUrlInput('');
        setShowVideoInput(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="bg-white rounded-3xl border border-[#E5D7C4] shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] p-4 space-y-3"
    >
      <div className="flex items-start gap-3">
        <UserAvatar
          src={isSignedIn ? userPhotoUrl : null}
          name={userName}
          sizeClass="w-10 h-10"
          iconClass="w-5 h-5"
        />
        <div className="flex-1 space-y-1">
          {showSellerFields && (
            <p className="text-xs font-bold text-[#8B5E3C]">
              نشر إعلان متجر / بائع (صورة أو رابط فيديو + السعر + رقم التواصل)
            </p>
          )}
          <textarea
            rows={showSellerFields ? 3 : 2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={1500}
            placeholder={
              !isSignedIn
                ? 'سجّل الدخول بالإيميل لنشر منشور...'
                : showSellerFields
                ? 'اكتب تفاصيل المنتج أو العرض، الحالة، والمقاسات أو المميزات...'
                : 'شارك خبراً أو إعلاناً أو عرضاً مع مجتمع فرصة...'
            }
            className="w-full rounded-xl border border-[#E5D7C4] bg-[#F5EFE6] p-3 text-sm text-[#3E2A1E] placeholder:text-[#9A7B5F] focus:bg-white focus:border-[#D4A017] focus:outline-none"
          />
        </div>
      </div>

      {isSignedIn && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-bold text-[#8B5E3C] mb-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#1F7A6D]" />
              <span>المحافظة (إجباري من جميع محافظات مصر) *</span>
            </label>
            <select
              value={selectedGovernorate}
              onChange={(e) => {
                const g = e.target.value as EgyptGovernorate;
                setSelectedGovernorate(g);
                const firstCity = EGYPT_CITIES_BY_GOVERNORATE[g]?.[0] || '';
                setSelectedCity(firstCity);
              }}
              className="w-full min-h-[42px] rounded-xl border border-[#E5D7C4] bg-[#F5EFE6] px-3 text-sm text-[#3E2A1E] focus:bg-white focus:outline-none focus:border-[#D4A017] cursor-pointer"
            >
              {GOVERNORATES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#8B5E3C] mb-1">
              المدينة / المركز (اختياري)
            </label>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#E5D7C4] bg-[#F5EFE6] px-3 text-sm text-[#3E2A1E] focus:bg-white focus:outline-none focus:border-[#D4A017] cursor-pointer"
            >
              <option value="">(الكل / بدون تحديد مركز)</option>
              {(EGYPT_CITIES_BY_GOVERNORATE[selectedGovernorate] || []).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {showSellerFields && isSignedIn && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#8B5E3C] mb-1">
              السعر بالجنيه المصري (ج.م) *
            </label>
            <input
              type="number"
              min="1"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="مثال: 450"
              className="w-full min-h-[42px] rounded-xl border border-[#E4C295] bg-[#FBF4E9] px-3 text-sm font-bold tabular-nums text-[#3E2A1E] focus:outline-none focus:border-[#D4A017]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#8B5E3C] mb-1">
              رقم التواصل (اتصال / واتساب) *
            </label>
            <div className="relative flex items-center">
              <Phone className="w-4 h-4 text-[#9A7B5F] absolute right-3 pointer-events-none" />
              <input
                type="tel"
                dir="ltr"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="01012345678"
                className="w-full min-h-[42px] rounded-xl border border-[#E5D7C4] bg-[#F5EFE6] pr-9 pl-3 text-sm text-[#3E2A1E] text-left focus:bg-white focus:outline-none focus:border-[#D4A017]"
              />
            </div>
          </div>
        </div>
      )}

      {showVideoInput && isSignedIn && (
        <div className="rounded-xl border border-[#EBD38A] bg-[#FBF4DC]/70 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="seller-video-url"
              className="text-xs font-bold text-[#8B5E3C] inline-flex items-center gap-1.5"
            >
              <Link2 className="w-4 h-4 text-[#8C6708]" />
              <span>رابط الفيديو (يوتيوب أو رابط mp4 مباشر)</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setShowVideoInput(false);
                setVideoUrlInput('');
              }}
              className="text-xs font-semibold text-[#7D5E44] hover:text-rose-600 cursor-pointer"
            >
              إلغاء
            </button>
          </div>
          <input
            id="seller-video-url"
            type="url"
            dir="ltr"
            value={videoUrlInput}
            onChange={(e) => setVideoUrlInput(e.target.value)}
            placeholder="https://youtube.com/watch?v=... أو https://.../video.mp4"
            className="w-full min-h-[40px] rounded-xl border border-[#EBD38A] bg-white px-3 text-xs text-[#3E2A1E] text-left focus:outline-none focus:border-[#D4A017]"
          />
        </div>
      )}

      {previewUrls.length > 0 && (
        <div className="space-y-2">
          <div className={`grid gap-2 ${previewUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {previewUrls.map((url, index) => (
              <div
                key={url}
                className="relative rounded-[18px] overflow-hidden border border-[#E5D7C4] bg-[#F2E7D8] aspect-[16/10] w-full"
              >
                <img
                  src={url}
                  alt={`معاينة الصورة ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMediaFiles((prev) => prev.filter((_, i) => i !== index))
                  }
                  aria-label="إزالة الصورة"
                  className="absolute top-2 left-2 w-7 h-7 rounded-full bg-[#3E2A1E]/80 text-white flex items-center justify-center hover:bg-[#3E2A1E] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          {previewUrls.length > 1 && (
            <p className="text-[11px] font-semibold text-[#1F7A6D]">
              تم اختيار {previewUrls.length} صور — ستظهر الصورة الأولى كبيرة والباقي بالتقليب بالسحب.
            </p>
          )}
        </div>
      )}

      {error && (
        <p className="text-xs font-semibold text-rose-700" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#EFE4D6]">
        <div className="flex flex-wrap items-center gap-2">
          {isSignedIn && (
            <>
              <label className="min-h-[36px] px-3 rounded-lg bg-[#F2E7D8] hover:bg-[#E7D5BC] text-[#5C3D25] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <ImageIcon className="w-4 h-4 text-[#8C6708]" />
                <span>{mediaFiles.length > 0 ? `صور (${mediaFiles.length}/4)` : 'صور'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    const files = e.target.files;
                    handleFilesChange(files);
                    e.currentTarget.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMediaFiles([]);
                  setShowVideoInput((prev) => !prev);
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showVideoInput
                    ? 'bg-[#F5E0C3] text-[#8C6708]'
                    : 'bg-[#F2E7D8] hover:bg-[#E7D5BC] text-[#5C3D25]'
                }`}
              >
                <Video className="w-4 h-4 text-[#8C6708]" />
                <span>رابط فيديو</span>
              </button>
            </>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || (isSignedIn && content.trim().length < 5)}
          className="min-h-[38px] px-5 rounded-xl bg-[#1F7A6D] hover:bg-[#176156] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
        >
          {isSignedIn ? (submitting ? 'جاري النشر...' : 'نشر المنشور') : 'تسجيل الدخول للنشر'}
        </button>
      </div>
    </form>
  );
};

export function toWhatsAppHref(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('20')) return `https://wa.me/${digits}`;
  if (digits.startsWith('0')) return `https://wa.me/2${digits}`;
  return `https://wa.me/${digits}`;
}

export type { SocialPost };
