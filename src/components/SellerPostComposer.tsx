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
  editingPost?: SocialPost | null;
  onCancelEdit?: () => void;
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
  editingPost = null,
  onCancelEdit,
  onSubmitPost,
  onRequireSignIn,
}) => {
  const isEditing = Boolean(editingPost);
  const showSellerFields = isEditing
    ? Boolean(
        editingPost &&
          (editingPost.postType === 'seller' ||
            editingPost.priceEgp ||
            editingPost.contactPhone)
      )
    : forceSellerMode || isSeller;

  const initialGov = (() => {
    const raw = editingPost?.governorate;
    if (raw && (GOVERNORATES as readonly string[]).includes(raw)) {
      return raw as EgyptGovernorate;
    }
    return 'القاهرة';
  })();

  const [content, setContent] = useState(editingPost?.content ?? '');
  const [selectedGovernorate, setSelectedGovernorate] = useState<EgyptGovernorate>(initialGov);
  const [selectedCity, setSelectedCity] = useState<string>(
    editingPost ? editingPost.city ?? '' : 'مدينة نصر'
  );
  const [priceInput, setPriceInput] = useState(
    editingPost?.priceEgp ? String(editingPost.priceEgp) : ''
  );
  const [phoneInput, setPhoneInput] = useState(
    editingPost?.contactPhone ?? defaultPhone
  );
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
      if (ok && !isEditing) {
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
      className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-4 space-y-3"
    >
      <div className="flex items-start gap-3">
        <UserAvatar
          src={isSignedIn ? userPhotoUrl : null}
          name={userName}
          sizeClass="w-10 h-10"
          iconClass="w-5 h-5"
        />
        <div className="flex-1 space-y-1">
          {(showSellerFields || isEditing) && (
            <p className="text-xs font-bold text-[#0A2463]">
              {isEditing
                ? 'تعديل المنشور'
                : 'نشر إعلان متجر / بائع (صورة أو رابط فيديو + السعر + رقم التواصل)'}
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
            className="w-full rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] p-3 text-sm text-[#0A2463] placeholder:text-[#6B7A90] focus:bg-white focus:border-[#2563EB] focus:outline-none"
          />
        </div>
      </div>

      {isSignedIn && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-bold text-[#0A2463] mb-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#0FA3A3]" />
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
              className="w-full min-h-[42px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3 text-sm text-[#0A2463] focus:bg-white focus:outline-none focus:border-[#2563EB] cursor-pointer"
            >
              {GOVERNORATES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0A2463] mb-1">
              المدينة / المركز (اختياري)
            </label>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3 text-sm text-[#0A2463] focus:bg-white focus:outline-none focus:border-[#2563EB] cursor-pointer"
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
            <label className="block text-[11px] font-bold text-[#0A2463] mb-1">
              السعر بالجنيه المصري (ج.م) *
            </label>
            <input
              type="number"
              min="1"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="مثال: 450"
              className="w-full min-h-[42px] rounded-xl border border-[#93C5FD] bg-[#EEF6FF] px-3 text-sm font-bold tabular-nums text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0A2463] mb-1">
              رقم التواصل (اتصال / واتساب) *
            </label>
            <div className="relative flex items-center">
              <Phone className="w-4 h-4 text-[#6B7A90] absolute right-3 pointer-events-none" />
              <input
                type="tel"
                dir="ltr"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="01012345678"
                className="w-full min-h-[42px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] pr-9 pl-3 text-sm text-[#0A2463] text-left focus:bg-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>
        </div>
      )}

      {showVideoInput && isSignedIn && (
        <div className="rounded-xl border border-[#BFDBFE] bg-[#DBEAFE]/70 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="seller-video-url"
              className="text-xs font-bold text-[#0A2463] inline-flex items-center gap-1.5"
            >
              <Link2 className="w-4 h-4 text-[#1D4ED8]" />
              <span>رابط الفيديو (يوتيوب أو رابط mp4 مباشر)</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setShowVideoInput(false);
                setVideoUrlInput('');
              }}
              className="text-xs font-semibold text-[#6B7A90] hover:text-rose-600 cursor-pointer"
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
            className="w-full min-h-[40px] rounded-xl border border-[#BFDBFE] bg-white px-3 text-xs text-[#0A2463] text-left focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      )}

      {previewUrls.length > 0 && (
        <div className="space-y-2">
          <div className={`grid gap-2 ${previewUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {previewUrls.map((url, index) => (
              <div
                key={url}
                className="relative rounded-[18px] overflow-hidden border border-[#DCE7F5] bg-[#DBEAFE] aspect-[16/10] w-full"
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
                  className="absolute top-2 left-2 w-7 h-7 rounded-full bg-[#0A2463]/80 text-white flex items-center justify-center hover:bg-[#0A2463] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          {previewUrls.length > 1 && (
            <p className="text-[11px] font-semibold text-[#0FA3A3]">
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

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#DCE7F5]">
        <div className="flex flex-wrap items-center gap-2">
          {isSignedIn && !isEditing && (
            <>
              <label className="min-h-[36px] px-3 rounded-lg bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#1D4ED8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <ImageIcon className="w-4 h-4 text-[#1D4ED8]" />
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
                    ? 'bg-[#CCFBF1] text-[#1D4ED8]'
                    : 'bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#1D4ED8]'
                }`}
              >
                <Video className="w-4 h-4 text-[#1D4ED8]" />
                <span>رابط فيديو</span>
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isEditing && onCancelEdit && (
            <button
              type="button"
              disabled={submitting}
              onClick={onCancelEdit}
              className="min-h-[38px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
            >
              إلغاء
            </button>
          )}
          <button
            type="submit"
            disabled={submitting || (isSignedIn && content.trim().length < 5)}
            className="min-h-[38px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
          >
            {isSignedIn
              ? isEditing
                ? submitting
                  ? 'جاري الحفظ...'
                  : 'حفظ التعديلات'
                : submitting
                ? 'جاري النشر...'
                : 'نشر المنشور'
              : 'تسجيل الدخول للنشر'}
          </button>
        </div>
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
