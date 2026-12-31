import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  UserCog,
  X,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ADMIN_EMAIL, getAccountTypeLabel } from '../data/constants';
import {
  fetchRoleChangeRequestsForAdmin,
  fetchVerificationRequestsForAdmin,
  reviewRoleChangeRequest,
  reviewVerificationRequest,
} from '../services/forsaFirestore';
import { isSafeVerificationImageSrc } from '../services/verificationDocs';
import type {
  RoleChangeRequestRecord,
  VerificationRequestRecord,
  VerificationStatus,
} from '../types/forsa';

interface AdminPageProps {
  user: User | null;
  onBack: () => void;
  onToast: (text: string, tone?: 'success' | 'info') => void;
}

type AdminSection = 'users' | 'role_changes';
type AdminFilter = 'pending' | 'approved' | 'rejected' | 'all';

const FILTER_LABELS: { id: AdminFilter; label: string }[] = [
  { id: 'pending', label: 'قيد المراجعة' },
  { id: 'approved', label: 'تمت الموافقة' },
  { id: 'rejected', label: 'مرفوض' },
  { id: 'all', label: 'الكل' },
];

export const AdminPage: React.FC<AdminPageProps> = ({ user, onBack, onToast }) => {
  const [section, setSection] = useState<AdminSection>('users');
  const [filter, setFilter] = useState<AdminFilter>('pending');
  const [requests, setRequests] = useState<VerificationRequestRecord[]>([]);
  const [roleRequests, setRoleRequests] = useState<RoleChangeRequestRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});
  const [roleNoteDrafts, setRoleNoteDrafts] = useState<Record<string, string>>({});
  const [previewImage, setPreviewImage] = useState<{ title: string; src: string } | null>(null);

  const isAdminEmail = Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);

  const loadData = useCallback(async () => {
    if (!user || !isAdminEmail) return;
    setLoading(true);
    setError(null);
    try {
      if (section === 'users') {
        const list = await fetchVerificationRequestsForAdmin(filter);
        setRequests(list);
      } else {
        const list = await fetchRoleChangeRequestsForAdmin(filter);
        setRoleRequests(list);
      }
    } catch {
      if (section === 'users') {
        setRequests([]);
      } else {
        setRoleRequests([]);
      }
      setError('لم تتوفر بيانات حالياً. إذا استمر الأمر تأكد من نشر ملف قواعد Firestore المحدّث في Firebase Console.');
    } finally {
      setLoading(false);
    }
  }, [user, isAdminEmail, section, filter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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
              ? {
                  ...r,
                  status: decision as VerificationStatus,
                  rejectionReason: decision === 'rejected' ? reason : '',
                }
              : r
          );
        }
        return prev.filter((r) => r.uid !== uid);
      });
    } catch {
      onToast('تعذر حفظ القرار الآن. تأكد من الاتصال وحاول مرة أخرى.', 'info');
    } finally {
      setBusyUid(null);
    }
  };

  const handleRoleDecision = async (
    req: RoleChangeRequestRecord,
    decision: 'approved' | 'rejected'
  ) => {
    if (!user || !isAdminEmail) return;
    const note = (roleNoteDrafts[req.uid] ?? '').trim();
    setBusyUid(req.uid);
    try {
      await reviewRoleChangeRequest(user, req, decision, note);
      onToast(
        decision === 'approved'
          ? `تم تغيير فئة ${req.fullName} إلى ${getAccountTypeLabel(req.requestedType)}`
          : 'تم رفض طلب تغيير الفئة'
      );
      setRoleRequests((prev) => {
        if (filter === 'all') {
          return prev.map((r) =>
            r.uid === req.uid
              ? { ...r, status: decision, adminNote: note }
              : r
          );
        }
        return prev.filter((r) => r.uid !== req.uid);
      });
    } catch {
      onToast('تعذر حفظ القرار الآن. تأكد من الاتصال وحاول مرة أخرى.', 'info');
    } finally {
      setBusyUid(null);
    }
  };

  // Strict access gate for non-admin accounts
  if (!user || !isAdminEmail) {
    return (
      <div className="max-w-xl mx-auto py-10 space-y-4 animate-forsa-fade-up">
        <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-[#0A2463]">
            صفحة مخصصة للإدارة فقط
          </h1>
          <p className="text-sm text-[#6B7A90]">
            هذه الصفحة متاحة فقط لحساب مدير منصة فرصة لمراجعة مستندات المستخدمين الجدد.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] px-5 rounded-xl bg-[#0A2463] text-white text-xs font-semibold cursor-pointer"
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
      <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline mb-1 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع إلى حسابي</span>
          </button>
          <h1 className="font-display text-2xl font-extrabold text-[#0A2463] flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#1D4ED8]" />
            <span>صفحة الإدارة — مراجعة المستخدمين</span>
          </h1>
          <p className="text-xs text-[#6B7A90]">
            راجع صورة البطاقة الشخصية للمستخدمين الجدد أو طلبات تغيير الفئة ثم اضغط موافقة أو رفض.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadData()}
          className="min-h-[42px] px-4 rounded-xl bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#0A2463] text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث القائمة</span>
        </button>
      </section>

      {/* Main section switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#DCE7F5] pb-3">
        <button
          type="button"
          onClick={() => setSection('users')}
          className={`min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
            section === 'users'
              ? 'bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white'
              : 'bg-white border border-[#DCE7F5] text-[#0A2463] hover:bg-[#F4F9FF]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>مراجعة المستخدمين</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('role_changes')}
          className={`min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
            section === 'role_changes'
              ? 'bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white'
              : 'bg-white border border-[#DCE7F5] text-[#0A2463] hover:bg-[#F4F9FF]'
          }`}
        >
          <UserCog className="w-4 h-4" />
          <span>طلبات تغيير الفئة</span>
        </button>
      </div>

      {/* Status filter tabs */}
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
                  ? 'bg-[#0A2463] text-white'
                  : 'bg-white border border-[#DCE7F5] text-[#0A2463] hover:bg-[#F4F9FF]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl bg-[#DBEAFE] border border-[#BFDBFE] p-4 flex items-start gap-2 text-xs text-[#0A2463]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="font-semibold">{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-10 text-center text-sm text-[#6B7A90]">
          جاري التحميل...
        </div>
      ) : section === 'users' ? (
        requests.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-10 text-center space-y-2">
            <p className="font-display text-base font-bold text-[#0A2463]">
              لا توجد طلبات في هذا القسم حالياً
            </p>
            <p className="text-xs text-[#6B7A90]">
              سيظهر هنا كل مستخدم جديد يرفع صورة البطاقة الشخصية للمراجعة.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5">
            {requests.map((req) => {
              const idSrc = req.nationalIdUrl || req.nationalIdData;
              const safeIdSrc = isSafeVerificationImageSrc(idSrc) ? idSrc : null;
              const isBusy = busyUid === req.uid;

              return (
                <article
                  key={req.uid}
                  className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#DCE7F5] pb-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-[#0A2463]">
                          {req.fullName}
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold">
                          {getAccountTypeLabel(req.accountType)}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                            req.status === 'approved'
                              ? 'bg-[#DBEAFE] text-[#0A2463]'
                              : req.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-[#DBEAFE] text-[#1D4ED8]'
                          }`}
                        >
                          {req.status === 'approved'
                            ? 'مقبول'
                            : req.status === 'rejected'
                            ? 'مرفوض'
                            : 'قيد المراجعة'}
                        </span>
                      </div>
                      <p className="text-xs text-[#6B7A90]">
                        <span dir="ltr" className="inline-block font-medium text-[#0A2463]">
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

                  {/* Single National ID card preview */}
                  <div className="rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] p-3 space-y-2 max-w-xl">
                    <p className="text-xs font-bold text-[#0A2463]">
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
                        className="w-full overflow-hidden rounded-lg border border-[#DCE7F5] bg-white cursor-pointer"
                      >
                        <img
                          src={safeIdSrc}
                          alt={`البطاقة الشخصية للمستخدم ${req.fullName}`}
                          className="w-full h-48 object-contain bg-[#DBEAFE]"
                        />
                      </button>
                    ) : (
                      <p className="text-xs text-[#6B7A90] py-8 text-center">
                        لم يتم رفع صورة البطاقة بعد
                      </p>
                    )}
                  </div>

                  {/* Approve / Reject controls */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-[#DCE7F5]">
                    <input
                      type="text"
                      value={reasonDrafts[req.uid] ?? req.rejectionReason ?? ''}
                      onChange={(e) =>
                        setReasonDrafts((prev) => ({ ...prev, [req.uid]: e.target.value }))
                      }
                      placeholder="سبب الرفض (اختياري — يظهر للمستخدم عند الرفض)"
                      className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-[#DCE7F5] text-xs text-[#0A2463] bg-[#F4F9FF] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDecision(req.uid, 'approved')}
                        className="min-h-[42px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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
        )
      ) : roleRequests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-10 text-center space-y-2">
          <p className="font-display text-base font-bold text-[#0A2463]">
            لا توجد طلبات تغيير فئة حالياً
          </p>
          <p className="text-xs text-[#6B7A90]">
            عندما يرسل مستخدم طلب تغيير فئته لفريق الدعم سيظهر هنا للموافقة أو الرفض.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {roleRequests.map((req) => {
            const isBusy = busyUid === req.uid;
            return (
              <article
                key={req.uid}
                className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-bold text-[#0A2463]">{req.fullName}</h2>
                    <p className="text-xs text-[#6B7A90]">
                      <span dir="ltr" className="inline-block font-medium text-[#0A2463]">
                        {req.email || req.uid}
                      </span>
                      {` · ${req.submittedAt}`}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                      req.status === 'approved'
                        ? 'bg-[#DBEAFE] text-[#0A2463]'
                        : req.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-[#DBEAFE] text-[#1D4ED8]'
                    }`}
                  >
                    {req.status === 'approved'
                      ? 'مقبول'
                      : req.status === 'rejected'
                      ? 'مرفوض'
                      : 'قيد المراجعة'}
                  </span>
                </div>

                <div className="rounded-xl bg-[#F4F9FF] border border-[#DCE7F5] p-3 text-xs text-[#0A2463] space-y-1.5">
                  <p>
                    التحويل المطلوب:{' '}
                    <strong className="text-[#0A2463]">{getAccountTypeLabel(req.currentType)}</strong>
                    {' ← '}
                    <strong className="text-[#1D4ED8]">{getAccountTypeLabel(req.requestedType)}</strong>
                  </p>
                  {req.reason && (
                    <p>
                      <strong className="text-[#0A2463]">السبب:</strong> {req.reason}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                  <input
                    type="text"
                    value={roleNoteDrafts[req.uid] ?? req.adminNote ?? ''}
                    onChange={(e) =>
                      setRoleNoteDrafts((prev) => ({ ...prev, [req.uid]: e.target.value }))
                    }
                    placeholder="ملاحظة لفريق الدعم / المستخدم (اختياري)"
                    className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-[#DCE7F5] text-xs text-[#0A2463] bg-[#F4F9FF] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRoleDecision(req, 'approved')}
                      className="min-h-[42px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>موافقة وتغيير الفئة</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRoleDecision(req, 'rejected')}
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

      {/* Lightbox modal for full-size document review */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2463]/75 p-4 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#0A2463]">{previewImage.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1.5 rounded-lg hover:bg-[#DBEAFE] text-[#6B7A90] cursor-pointer"
                aria-label="إغلاق المعاينة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewImage.src}
              alt={previewImage.title}
              className="w-full max-h-[75vh] object-contain rounded-xl bg-[#DBEAFE]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
