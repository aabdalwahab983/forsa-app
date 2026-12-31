import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  MessageSquareHeart,
  Send,
  Star,
} from 'lucide-react';
import { UserAvatar } from '../components/UserAvatar';
import { fetchFeedbacks, submitFeedback } from '../services/forsaFirestore';
import type { FeedbackCategory, FeedbackRecord } from '../types/forsa';

interface FeedbackPageProps {
  user: User | null;
  userName: string;
  userPhotoUrl?: string | null;
  onBack: () => void;
  onRequireSignIn: () => void;
  onToast: (text: string, tone?: 'success' | 'info') => void;
}

const CATEGORIES: FeedbackCategory[] = ['رأي', 'اقتراح', 'إبلاغ عن مشكلة', 'أخرى'];
const RATING_LABELS: Record<number, string> = {
  1: 'ضعيف',
  2: 'مقبول',
  3: 'جيد',
  4: 'جيد جداً',
  5: 'ممتاز',
};

export const FeedbackPage: React.FC<FeedbackPageProps> = ({
  user,
  userName,
  userPhotoUrl = null,
  onBack,
  onRequireSignIn,
  onToast,
}) => {
  const [feedbacks, setFeedbacks] = useState<FeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [category, setCategory] = useState<FeedbackCategory>('رأي');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadList = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const items = await fetchFeedbacks();
      setFeedbacks(items);
    } catch {
      setLoadError('تعذر تحميل الآراء والاقتراحات حالياً.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const averageRating = useMemo(() => {
    if (feedbacks.length === 0) return 0;
    const sum = feedbacks.reduce((acc, item) => acc + item.rating, 0);
    return sum / feedbacks.length;
  }, [feedbacks]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!user) {
      onRequireSignIn();
      return;
    }
    const clean = message.trim();
    if (clean.length < 5) {
      setFormError('اكتب رأيك أو اقتراحك (5 أحرف على الأقل).');
      return;
    }
    setSubmitting(true);
    try {
      const saved = await submitFeedback(user, {
        authorName: userName || user.displayName || 'مستخدم فرصة',
        authorAvatar: userPhotoUrl,
        rating,
        category,
        message: clean,
      });
      setFeedbacks((prev) => [saved, ...prev]);
      setMessage('');
      setRating(5);
      setCategory('رأي');
      onToast('شكراً لك! تم حفظ رأيك وتقييمك بنجاح');
    } catch (err) {
      const msg =
        err instanceof Error && /[\u0600-\u06FF]/.test(err.message)
          ? err.message
          : 'تعذر حفظ رأيك الآن. حاول مرة أخرى.';
      setFormError(msg);
      onToast(msg, 'info');
    } finally {
      setSubmitting(false);
    }
  };

  const activeStars = hoveredRating ?? rating;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-forsa-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8B5E3C] hover:text-[#8C6708] cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>رجوع</span>
      </button>

      <section className="bg-white rounded-3xl border border-[#E5D7C4] shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8C6708]">
            <MessageSquareHeart className="w-4 h-4" />
            <span>رأيك يفرق معانا</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#8B5E3C]">
            آراء واقتراحات المستخدمين
          </h1>
          <p className="text-sm text-[#6E4E34]">
            قيّم تجربتك في تطبيق فرصة وشاركنا أي اقتراح لتطوير التطبيق.
          </p>
        </div>

        <div className="bg-[#F5EFE6] border border-[#E5D7C4] rounded-2xl px-5 py-3 text-center shrink-0">
          <div className="flex items-center justify-center gap-1.5">
            <Star className="w-5 h-5 fill-[#D4A017] text-[#D4A017]" />
            <span className="font-display text-2xl font-extrabold text-[#8B5E3C] tabular-nums">
              {feedbacks.length > 0 ? averageRating.toFixed(1) : '—'}
            </span>
          </div>
          <p className="text-xs text-[#7D5E44] mt-0.5 tabular-nums">
            من {feedbacks.length} تقييم
          </p>
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-[#E5D7C4] shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-[#8B5E3C]">أضف تقييمك أو اقتراحك</h2>

        {user ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#5C3D25]">تقييمك للتطبيق</span>
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex items-center gap-1"
                  onMouseLeave={() => setHoveredRating(null)}
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      aria-label={`تقييم ${star} من 5`}
                      className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-[#FBF4DC] cursor-pointer transition-colors"
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          star <= activeStars
                            ? 'fill-[#D4A017] text-[#D4A017]'
                            : 'text-[#D4BDA2]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-sm font-bold text-[#8B5E3C]">
                  {RATING_LABELS[activeStars]} ({activeStars}/5)
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#5C3D25]">نوع المشاركة</span>
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                      category === cat
                        ? 'bg-[#8B5E3C] text-white'
                        : 'bg-[#F2E7D8] text-[#5C3D25] hover:bg-[#E7D5BC]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="feedback-message"
                className="block text-xs font-semibold text-[#5C3D25] mb-1.5"
              >
                رأيك أو اقتراحك *
              </label>
              <textarea
                id="feedback-message"
                rows={4}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="اكتب رأيك بصراحة أو الميزة التي تتمنى إضافتها..."
                className="w-full rounded-xl border border-[#E5D7C4] bg-[#F5EFE6] focus:bg-white p-3.5 text-sm text-[#3E2A1E] focus:outline-none focus:border-[#D4A017]"
              />
            </div>

            {formError && (
              <div
                className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-center gap-2 text-xs text-rose-700"
                role="alert"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-6 rounded-xl bg-[#1F7A6D] hover:bg-[#176156] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{submitting ? 'جاري الإرسال...' : 'إرسال الرأي والتقييم'}</span>
            </button>
          </form>
        ) : (
          <div className="rounded-xl bg-[#FBF4DC] border border-[#EBD38A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#5C3D25]">
              سجّل الدخول بحسابك لإرسال رأيك وتقييم التطبيق بالنجوم.
            </p>
            <button
              type="button"
              onClick={onRequireSignIn}
              className="min-h-[40px] px-5 rounded-xl bg-[#8B5E3C] hover:bg-[#6D472B] text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              تسجيل الدخول
            </button>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-lg font-bold text-[#8B5E3C]">
            أحدث الآراء والتقييمات ({feedbacks.length})
          </h2>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl border border-[#E5D7C4] shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] p-8 flex items-center justify-center gap-2 text-sm text-[#7D5E44]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>جاري تحميل التقييمات...</span>
          </div>
        ) : loadError ? (
          <div className="bg-[#FBF4DC] border border-[#EBD38A] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#5C4304]">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadList()}
              className="font-semibold text-[#8B5E3C] hover:underline cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : feedbacks.length > 0 ? (
          <div className="space-y-3">
            {feedbacks.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-3xl border border-[#E5D7C4] shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      src={item.authorAvatar}
                      name={item.authorName}
                      sizeClass="w-10 h-10"
                      iconClass="w-5 h-5"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-[#8B5E3C] truncate">
                        {item.authorName}
                      </p>
                      <p className="text-xs text-[#7D5E44]">
                        {item.category} · {item.createdAt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" aria-label={`${item.rating} من 5 نجوم`}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= item.rating
                            ? 'fill-[#D4A017] text-[#D4A017]'
                            : 'text-[#EFE4D6]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#5C3D25] leading-relaxed whitespace-pre-line break-words">
                  {item.message}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#E5D7C4] shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] p-8 text-center text-sm text-[#6E4E34]">
            لا توجد آراء أو تقييمات بعد. كن أول من يشاركنا رأيه في تطبيق فرصة!
          </div>
        )}
      </section>
    </div>
  );
};
