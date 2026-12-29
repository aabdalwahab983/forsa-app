import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { sendEmailVerification, type User } from 'firebase/auth';
import { ADMIN_EMAIL, getAccountTypeLabel } from '../data/constants';
import {
  fetchVerificationRequestsForAdmin,
  reviewVerificationRequest,
} from '../services/forsaFirestore';
import { isSafeVerificationImageSrc } from '../services/verificationDocs';
import type { VerificationRequestRecord, VerificationStatus } from '../types/forsa';

interface AdminPageProps {
  user: User | null;
  onBack: () => void;
  onToast: (text: string, tone?: 'success' | 'info') => void;
}

type AdminFilter = 'pending' | 'approved' | 'rejected' | 'all';

const FILTER_LABELS: { id: AdminFilter; label: string }[] = [
  { id: 'pending', label: 'قيد المراجعة' },
  { id: 'approved', label: 'تمت الموافقة' },
  { id: 'rejected', label: 'مرفوض' },
  { id: 'all', label: 'الكل' },
];

export const AdminPage: React.FC<AdminPageProps> = ({ user, onBack, onToast }) => {
  const [filter, setFilter] = useState<AdminFilter>('pending');
  const [requests, setRequests] = useState<VerificationRequestRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});
  const [previewImage, setPreviewImage] = useState<{ title: string; src: string } | null>(null);
  const [verificationEmailSent, setVerificationEmailSent] = useState(false);
  const [emailVerifiedState, setEmailVerifiedState] = useState(Boolean(user?.emailVerified));

  const isAdminEmail = Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);

  useEffect(() => {
    setEmailVerifiedState(Boolean(user?.emailVerified));
  }, [user]);

  const loadRequests = useCallback(async () => {
    if (!user || !isAdminEmail || !emailVerifiedState) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchVerificationRequestsForAdmin(filter);
      setRequests(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('permission')) {
        setError('تم رفض القراءة من Firestore. تأكد من نشر قواعد firestore.rules وتأكيد بريد الإدارة.');
      } else {
        setError('تعذر تحميل طلبات التوثيق الآن. تأكد من الاتصال وحاول مجدداً.');
      }
    } finally {
      setLoading(false);
    }
  }, [user, isAdminEmail, emailVerifiedState, filter]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleSendVerifyEmail = async () => {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      setVerificationEmailSent(true);
      onToast('تم إرسال رابط تأكيد الإيميل إلى بريدك الإلكتروني', 'info');
    } catch {
      onToast('تعذر إرسال رابط التأكيد الآن. انتظر قليلاً ثم أعد المحاولة.', 'info');
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    try {
      await user.reload();
      await user.getIdToken(true);
      setEmailVerifiedState(Boolean(user.emailVerified));
      if (user.emailVerified) {
        onToast('تم التحقق من بريد الإدارة بنجاح');
      } else {
        onToast('الإيميل لم يُؤكَّد بعد. اضغط على الرابط المرسل في بريدك أولاً.', 'info');
      }
    } catch {
      onToast('تعذر تحديث حالة التحقق الآن.', 'info');
    }
  };

  const handleDecision = async (uid: string, decision: 'approved' | 'rejected') => {
    if (!user || !isAdminEmail) return;
    const reason = (reasonDrafts[uid] ?? '').trim();
    setBusyUid(uid);
    try {
      await reviewVerificationRequest(user, uid, decision, reason);
      onToast(
        decision === 'approved' ? 'تمت الموافقة على المستخدم بنجاح' : 'تم رفض طلب المستخدم بنجاح'
      );
      setRequests((prev) => {
        if (filter === 'all') {
          return prev.map((r) =>
            r.uid === uid
              ? { ...r, status: decision as VerificationStatus, rejectionReason: decision === 'rejected' ? reason : '' }
              : r
          );
        }
        return prev.filter((r) => r.uid !== uid);
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('permission')) {
        onToast('تعذر الحفظ بسبب الصلاحيات. تأكد من تأكيد بريد الإدارة ونشر firestore.rules.', 'info');
      } else {
        onToast('تعذر حفظ القرار الآن. حاول مرة أخرى.', 'info');
      }
    } finally {
      setBusyUid(null);
    }
  };

  // Strict access gate for non-admin accounts
  if (!user || !isAdminEmail) {
    return (
      <div className="max-w-xl mx-auto py-10 space-y-4 animate-forsa-fade-up">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-[#0B2545]">
            صفحة مخصصة للإدارة فقط
          </h1>
          <p className="text-sm text-slate-600">
            هذه الصفحة متاحة فقط لحساب مدير منصة فرصة لمراجعة مستندات المستخدمين الجدد.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] px-5 rounded-xl bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
          >
            رجوع إلى حسابي
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-forsa-fade-up">
      {/* Header */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:underline mb-1 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع إلى حسابي</span>
          </button>
          <h1 className="font-display text-2xl font-extrabold text-[#0B2545] flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#0284C7]" />
            <span>صفحة الإدارة — مراجعة المستخدمين</span>
          </h1>
          <p className="text-xs text-slate-600">
            راجع صور البطاقة الشخصية والفيش الجنائي للمستخدمين الجدد ثم اضغط موافقة أو رفض.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || !emailVerifiedState}
          onClick={() => void loadRequests()}
          className="min-h-[42px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث القائمة</span>
        </button>
      </section>

      {/* Admin email verification prompt if needed by Firestore Rules */}
      {!emailVerifiedState && (
        <section className="bg-white rounded-2xl border border-amber-300 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <MailCheck className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-[#0B2545]">
                تأكيد بريد الإدارة مطلوب لعرض المستندات الحساسة
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                لأمان صور البطاقات والفيش، قواعد Firestore تتحقق من أن بريد الإدارة{' '}
                <span dir="ltr" className="font-semibold text-[#0B2545]">{ADMIN_EMAIL}</span>{' '}
                مؤكد. اضغط الزر لإرسال رابط التأكيد ثم حدّث الحالة.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleSendVerifyEmail()}
              className="min-h-[40px] px-4 rounded-xl bg-[#0B2545] hover:bg-[#133b6e] text-white text-xs font-semibold cursor-pointer"
            >
              إرسال رابط تأكيد الإيميل
            </button>
            <button
              type="button"
              onClick={() => void handleRefreshVerification()}
              className="min-h-[40px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              تحديث حالة التأكيد
            </button>
          </div>
          {verificationEmailSent && (
            <p className="text-xs font-semibold text-emerald-700">
              تم إرسال رابط التأكيد. افتح بريدك واضغط الرابط ثم اضغط "تحديث حالة التأكيد".
            </p>
          )}
        </section>
      )}

      {/* Filter tabs */}
      {emailVerifiedState && (
        <>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {FILTER_LABELS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0B2545] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-2 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="font-semibold">{error}</span>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              جاري تحميل طلبات التوثيق...
            </div>
          ) : requests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <p className="font-display text-base font-bold text-[#0B2545]">
                لا توجد طلبات في هذا القسم حالياً
              </p>
              <p className="text-xs text-slate-500">
                سيظهر هنا كل مستخدم جديد يرفع صورة البطاقة الشخصية والفيش الجنائي.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5">
              {requests.map((req) => {
                const idSrc = req.nationalIdUrl || req.nationalIdData;
                const fishSrc = req.criminalRecordUrl || req.criminalRecordData;
                const safeIdSrc = isSafeVerificationImageSrc(idSrc) ? idSrc : null;
                const safeFishSrc = isSafeVerificationImageSrc(fishSrc) ? fishSrc : null;
                const needsFish = req.accountType === 'worker' || req.accountType === 'delivery';
                const isBusy = busyUid === req.uid;

                return (
                  <article
                    key={req.uid}
                    className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-lg font-bold text-[#0B2545]">
                            {req.fullName}
                          </h2>
                          <span className="px-2.5 py-0.5 rounded-lg bg-sky-50 text-[#0284C7] text-xs font-semibold">
                            {getAccountTypeLabel(req.accountType)}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                              req.status === 'approved'
                                ? 'bg-emerald-50 text-[#15803D]'
                                : req.status === 'rejected'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {req.status === 'approved'
                              ? 'مقبول'
                              : req.status === 'rejected'
                              ? 'مرفوض'
                              : 'قيد المراجعة'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          <span dir="ltr" className="inline-block font-medium text-slate-700">
                            {req.email || req.uid}
                          </span>
                          {req.city ? ` · المدينة: ${req.city}` : ''}
                          {req.jobSpecialty && req.accountType === 'worker'
                            ? ` · نوع الوظيفة: ${req.jobSpecialty}`
                            : ''}
                          {` · ${req.submittedAt}`}
                        </p>
                      </div>
                    </div>

                    {/* Documents side by side */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                        <p className="text-xs font-bold text-[#0B2545]">
                          صورة البطاقة الشخصية ({req.nationalIdFileName})
                        </p>
                        {safeIdSrc ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                title: `البطاقة الشخصية — ${req.fullName}`,
                                src: safeIdSrc,
                              })
                            }
                            className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white cursor-pointer"
                          >
                            <img
                              src={safeIdSrc}
                              alt={`البطاقة الشخصية للمستخدم ${req.fullName}`}
                              className="w-full h-44 object-contain bg-slate-100"
                            />
                          </button>
                        ) : (
                          <p className="text-xs text-rose-600 py-6 text-center">
                            لا توجد صورة صالحة مرفقة
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                        <p className="text-xs font-bold text-[#0B2545]">
                          صورة الفيش الجنائي {needsFish ? '(إجباري)' : '(اختياري لهذا الدور)'}
                        </p>
                        {safeFishSrc ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                title: `الفيش الجنائي — ${req.fullName}`,
                                src: safeFishSrc,
                              })
                            }
                            className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white cursor-pointer"
                          >
                            <img
                              src={safeFishSrc}
                              alt={`الفيش الجنائي للمستخدم ${req.fullName}`}
                              className="w-full h-44 object-contain bg-slate-100"
                            />
                          </button>
                        ) : (
                          <p className="text-xs text-slate-500 py-16 text-center">
                            {needsFish ? 'لم يُرفق الفيش بعد' : 'غير مطلوب لهذا النوع من الحسابات'}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Approve / Reject controls */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-slate-100">
                      <input
                        type="text"
                        value={reasonDrafts[req.uid] ?? req.rejectionReason ?? ''}
                        onChange={(e) =>
                          setReasonDrafts((prev) => ({ ...prev, [req.uid]: e.target.value }))
                        }
                        placeholder="سبب الرفض (اختياري — يظهر للمستخدم عند الرفض)"
                        className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-slate-200 text-xs text-slate-900 bg-slate-50 focus:bg-white focus:border-[#0EA5E9] focus:outline-none"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecision(req.uid, 'approved')}
                          className="min-h-[42px] px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>موافقة</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecision(req.uid, 'rejected')}
                          className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>رفض</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Lightbox modal for full-size document review */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 p-4 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#0B2545]">{previewImage.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="إغلاق المعاينة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewImage.src}
              alt={previewImage.title}
              className="w-full max-h-[75vh] object-contain rounded-xl bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
};
