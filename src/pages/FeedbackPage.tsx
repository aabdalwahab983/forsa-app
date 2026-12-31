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
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2463] hover:text-[#1D4ED8] cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>رجوع</span>
      </button>

      <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
            <MessageSquareHeart className="w-4 h-4" />
            <span>رأيك يفرق معانا</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A2463]">
            آراء واقتراحات المستخدمين
          </h1>
          <p className="text-sm text-[#6B7A90]">
            قيّم تجربتك في تطبيق فرصة وشاركنا أي اقتراح لتطوير التطبيق.
          </p>
        </div>

        <div className="bg-[#F4F9FF] border border-[#DCE7F5] rounded-2xl px-5 py-3 text-center shrink-0">
          <div className="flex items-center justify-center gap-1.5">
            <Star className="w-5 h-5 fill-[#FF8A00] text-[#FF8A00]" />
            <span className="font-display text-2xl font-extrabold text-[#0A2463] tabular-nums">
              {feedbacks.length > 0 ? averageRating.toFixed(1) : '—'}
            </span>
          </div>
          <p className="text-xs text-[#6B7A90] mt-0.5 tabular-nums">
            من {feedbacks.length} تقييم
          </p>
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-[#0A2463]">أضف تقييمك أو اقتراحك</h2>

        {user ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#0A2463]">تقييمك للتطبيق</span>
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
                      className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-[#DBEAFE] cursor-pointer transition-colors"
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          star <= activeStars
                            ? 'fill-[#FF8A00] text-[#FF8A00]'
                            : 'text-[#CBD5E1]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-sm font-bold text-[#0A2463]">
                  {RATING_LABELS[activeStars]} ({activeStars}/5)
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#0A2463]">نوع المشاركة</span>
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                      category === cat
                        ? 'bg-[#0A2463] text-white'
                        : 'bg-[#DBEAFE] text-[#0A2463] hover:bg-[#BFDBFE]'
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
                className="block text-xs font-semibold text-[#0A2463] mb-1.5"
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
                className="w-full rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] focus:bg-white p-3.5 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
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
              className="min-h-[44px] px-6 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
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
          <div className="rounded-xl bg-[#DBEAFE] border border-[#BFDBFE] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#0A2463]">
              سجّل الدخول بحسابك لإرسال رأيك وتقييم التطبيق بالنجوم.
            </p>
            <button
              type="button"
              onClick={onRequireSignIn}
              className="min-h-[40px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              تسجيل الدخول
            </button>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-lg font-bold text-[#0A2463]">
            أحدث الآراء والتقييمات ({feedbacks.length})
          </h2>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-8 flex items-center justify-center gap-2 text-sm text-[#6B7A90]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>جاري تحميل التقييمات...</span>
          </div>
        ) : loadError ? (
          <div className="bg-[#DBEAFE] border border-[#BFDBFE] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#0A2463]">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadList()}
              className="font-semibold text-[#0A2463] hover:underline cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : feedbacks.length > 0 ? (
          <div className="space-y-3">
            {feedbacks.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-2.5"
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
                      <p className="font-display text-sm font-bold text-[#0A2463] truncate">
                        {item.authorName}
                      </p>
                      <p className="text-xs text-[#6B7A90]">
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
                            ? 'fill-[#FF8A00] text-[#FF8A00]'
                            : 'text-[#DCE7F5]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#0A2463] leading-relaxed whitespace-pre-line break-words">
                  {item.message}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-8 text-center text-sm text-[#6B7A90]">
            لا توجد آراء أو تقييمات بعد. كن أول من يشاركنا رأيه في تطبيق فرصة!
          </div>
        )}
      </section>
    </div>
  );
};
