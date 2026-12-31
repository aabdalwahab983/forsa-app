import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Star, X } from 'lucide-react';
import { createUserRating } from '../services/forsaFirestore';
import type { UserRatingRecord } from '../types/forsa';

interface TransactionRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  transactionId: string;
  transactionType: 'order' | 'delivery';
  toUserId: string;
  toUserName: string;
  toRole: 'seller' | 'buyer' | 'courier';
  onSuccess: (rating: UserRatingRecord) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'تجربة سيئة',
  2: 'مقبول',
  3: 'جيد',
  4: 'جيد جداً',
  5: 'ممتاز وفوق التوقعات ⭐',
};

const ROLE_LABELS: Record<'seller' | 'buyer' | 'courier', string> = {
  seller: 'البائع',
  buyer: 'المشتري',
  courier: 'المندوب',
};

export const TransactionRatingModal: React.FC<TransactionRatingModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  transactionId,
  transactionType,
  toUserId,
  toUserName,
  toRole,
  onSuccess,
}) => {
  const [stars, setStars] = useState<number>(5);
  const [hoverStars, setHoverStars] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!currentUser) {
      setError('يرجى تسجيل الدخول لتقييم هذا التعامل.');
      return;
    }

    if (!toUserId) {
      setError('تعذر تحديد الطرف الآخر للتعامل.');
      return;
    }

    try {
      setSubmitting(true);
      const record = await createUserRating(currentUser, {
        transactionId,
        transactionType,
        toUserId,
        toUserName: toUserName || 'عضو فرصة',
        toRole,
        rating: stars,
        comment: comment.trim() || undefined,
      });

      setSuccess(true);
      setTimeout(() => {
        onSuccess(record);
        onClose();
        setSuccess(false);
        setComment('');
      }, 1100);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء حفظ التقييم';
      if (msg.includes('already') || msg.includes('مسبقاً') || msg.includes('permission')) {
        setError('لقد قمت بتقييم هذا التعامل من قبل ولا يمكن التقييم مرتين.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeStars = hoverStars ?? stars;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rating-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-forsa-fade-in"
    >
      <div className="bg-[#F4F9FF] rounded-3xl border border-[#DCE7F5] shadow-2xl max-w-md w-full p-6 space-y-5 text-right">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#DCE7F5]">
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-9 h-9 rounded-full bg-white border border-[#DCE7F5] flex items-center justify-center text-[#0A2463] hover:bg-[#DBEAFE] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div>
            <h2 id="rating-modal-title" className="font-display text-lg font-bold text-[#0A2463]">
              قيّم التعامل
            </h2>
            <p className="text-xs text-[#6B7A90]">
              تقييم {ROLE_LABELS[toRole]}: <strong className="text-[#0A2463]">{toUserName || 'عضو فرصة'}</strong>
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="p-6 text-center space-y-2 bg-emerald-50 border border-emerald-200 rounded-2xl animate-forsa-fade-up">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h3 className="font-bold text-emerald-800 text-sm">تم تسجيل تقييمك بنجاح!</h3>
            <p className="text-xs text-emerald-700">شكراً لمساهمتك في بناء مجتمع فرصة الموثوق.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Star Selector */}
            <div className="text-center py-2 space-y-2 bg-white rounded-2xl border border-[#DCE7F5] p-4">
              <span className="text-xs font-semibold text-[#6B7A90] block">درجة التقييم (من 1 إلى 5 نجوم)</span>
              <div className="flex items-center justify-center gap-2 pt-1" dir="ltr">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setStars(starVal)}
                    onMouseEnter={() => setHoverStars(starVal)}
                    onMouseLeave={() => setHoverStars(null)}
                    aria-label={`${starVal} نجوم`}
                    className="p-1 cursor-pointer transition-transform hover:scale-115 active:scale-95"
                  >
                    <Star
                      className={`w-8 h-8 transition-colors ${
                        starVal <= activeStars
                          ? 'fill-[#FF8A00] text-[#FF8A00]'
                          : 'fill-transparent text-[#CBD5E1]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-xs font-bold text-[#0A2463] mt-1 h-5">
                {RATING_LABELS[activeStars] || ''}
              </p>
            </div>

            {/* Comment */}
            <div>
              <label htmlFor="rating-comment" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
                رأيك في التعامل (اختياري)
              </label>
              <textarea
                id="rating-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={400}
                placeholder="اكتب ملاحظاتك عن جودة السلعة، دقة الموعد، أو حسن المعاملة..."
                className="w-full rounded-xl border border-[#DCE7F5] bg-white p-3 text-xs sm:text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
              />
              <span className="text-[10px] text-[#6B7A90] block text-left tabular-nums mt-0.5">
                {comment.length} / 400
              </span>
            </div>

            {/* Submit */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="min-h-[42px] px-4 rounded-xl border border-[#DCE7F5] bg-white text-xs font-semibold text-[#0A2463] hover:bg-[#DBEAFE] cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[42px] px-6 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-sm transition-colors flex items-center gap-1.5"
              >
                {submitting ? 'جاري الحفظ...' : 'تأكيد التقييم'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
