import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Phone, Video, X } from 'lucide-react';
import type { SocialPost } from '../types/forsa';
import { UserAvatar } from './UserAvatar';

export interface PostSubmitPayload {
  content: string;
  postType: 'general' | 'seller';
  mediaFile: File | null;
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
  const [priceInput, setPriceInput] = useState('');
  const [phoneInput, setPhoneInput] = useState(defaultPhone);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!phoneInput && defaultPhone) {
      setPhoneInput(defaultPhone);
    }
  }, [defaultPhone, phoneInput]);

  useEffect(() => {
    if (!mediaFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(mediaFile);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [mediaFile]);

  const handleFileChange = (file: File | undefined) => {
    setError('');
    if (!file) return;
    const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
    const isVideo = ['video/mp4', 'video/webm', 'video/quicktime', 'video/3gpp'].includes(file.type);
    if (!isImage && !isVideo) {
      setError('اختر صورة (JPG/PNG/WebP) أو فيديو (MP4/WebM/MOV).');
      return;
    }
    if (isImage && file.size > 10 * 1024 * 1024) {
      setError('حجم الصورة يجب ألا يتجاوز 10 ميجابايت.');
      return;
    }
    if (isVideo && file.size > 25 * 1024 * 1024) {
      setError('حجم الفيديو يجب ألا يتجاوز 25 ميجابايت.');
      return;
    }
    setMediaFile(file);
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
      const ok = await onSubmitPost({
        content: cleanContent,
        postType: showSellerFields ? 'seller' : 'general',
        mediaFile,
        priceEgp,
        contactPhone,
      });
      if (ok) {
        setContent('');
        setPriceInput('');
        setMediaFile(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isVideoSelected = Boolean(mediaFile?.type.startsWith('video/'));

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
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
            <p className="text-xs font-bold text-[#15803D]">
              نشر إعلان متجر / بائع (صورة أو فيديو + السعر + رقم التواصل)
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
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0EA5E9] focus:outline-none"
          />
        </div>
      </div>

      {showSellerFields && isSignedIn && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#15803D] mb-1">
              السعر بالجنيه المصري (ج.م) *
            </label>
            <input
              type="number"
              min="1"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="مثال: 450"
              className="w-full min-h-[42px] rounded-xl border border-emerald-300 bg-emerald-50/40 px-3 text-sm font-bold tabular-nums text-slate-900 focus:outline-none focus:border-[#16A34A]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              رقم التواصل (اتصال / واتساب) *
            </label>
            <div className="relative flex items-center">
              <Phone className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
              <input
                type="tel"
                dir="ltr"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="01012345678"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-sm text-slate-900 text-left focus:bg-white focus:outline-none focus:border-[#0EA5E9]"
              />
            </div>
          </div>
        </div>
      )}

      {previewUrl && mediaFile && (
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-950/5">
          {isVideoSelected ? (
            <video
              src={previewUrl}
              controls
              playsInline
              className="w-full max-h-72 object-contain bg-black"
            />
          ) : (
            <img
              src={previewUrl}
              alt="معاينة الصورة"
              className="w-full max-h-72 object-contain bg-slate-100"
            />
          )}
          <button
            type="button"
            onClick={() => setMediaFile(null)}
            aria-label="إزالة الملف"
            className="absolute top-2 left-2 w-8 h-8 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <p className="text-xs font-semibold text-rose-700" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          {isSignedIn && (
            <>
              <label className="min-h-[36px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <ImageIcon className="w-4 h-4 text-[#16A34A]" />
                <span>صورة</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.currentTarget.value = '';
                    handleFileChange(file);
                  }}
                />
              </label>
              {showSellerFields && (
                <label className="min-h-[36px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Video className="w-4 h-4 text-[#0284C7]" />
                  <span>فيديو</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/3gpp"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.currentTarget.value = '';
                      handleFileChange(file);
                    }}
                  />
                </label>
              )}
            </>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || (isSignedIn && content.trim().length < 5)}
          className="min-h-[38px] px-5 rounded-xl bg-[#0B2545] hover:bg-[#133B6B] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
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
