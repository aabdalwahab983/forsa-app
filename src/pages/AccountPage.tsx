import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Cloud,
  CloudOff,
  FileImage,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AccountType } from '../contexts/AuthContext';
import {
  ACCOUNT_TYPE_OPTIONS,
  ADMIN_EMAIL,
  getAccountTypeLabel,
  requiresCriminalRecord,
  roleToAccountType,
  SOUTH_SINAI_CITY_OPTIONS,
  WORKER_JOB_TYPES,
} from '../data/constants';
import {
  compressVerificationImage,
  type ProcessedVerificationDoc,
} from '../services/verificationDocs';
import type {
  AppNotification,
  AppTab,
  JobApplication,
  MarketOrder,
  SingleAccountType,
  UserRole,
  VerificationStatus,
} from '../types/forsa';

type AuthScreenMode = 'closed' | 'login' | 'signup' | 'reset';

export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
  accountType: SingleAccountType;
  city: string;
  jobSpecialty: string;
  nationalIdDoc: ProcessedVerificationDoc;
  criminalRecordDoc: ProcessedVerificationDoc | null;
}

interface AccountPageProps {
  userName: string;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  accountType: AccountType | null;
  verificationStatus: VerificationStatus | null;
  verificationNote: string | null;
  cloudConnected: boolean | null;
  cloudSyncing: boolean;
  cloudSyncedStats: {
    jobs: number;
    products: number;
    deliveries: number;
  };
  onSignInEmail: (email: string, password: string) => void;
  onSignUpEmail: (payload: SignUpPayload) => Promise<void>;
  onResubmitDocs: (
    accountType: SingleAccountType,
    city: string,
    jobSpecialty: string,
    nationalIdDoc: ProcessedVerificationDoc,
    criminalRecordDoc: ProcessedVerificationDoc | null
  ) => Promise<boolean>;
  onResetPassword: (email: string) => Promise<boolean>;
  onSignOut: () => void;
  onClearAuthError: () => void;
  onRefreshCloud: () => void;
  activeRoles: UserRole[];
  notifications: AppNotification[];
  applicationsCount: number;
  favoriteJobsCount: number;
  orders: MarketOrder[];
  applications: JobApplication[];
  onToggleRole: (role: UserRole) => void;
  onSelectSingleRole: (type: SingleAccountType) => void;
  onOpenAdminPage: () => void;
  onMarkAllRead: () => void;
  onMarkRead: (notifId: string) => void;
  onNavigate: (
    tab: AppTab,
    options?: { jobsSubTab?: 'browse' | 'post' | 'profile' | 'saved' | 'near_you' }
  ) => void;
  onReplaySplash: () => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  userName,
  user,
  authLoading,
  authError,
  accountType,
  verificationStatus,
  verificationNote,
  cloudConnected,
  cloudSyncing,
  cloudSyncedStats,
  onSignInEmail,
  onSignUpEmail,
  onResubmitDocs,
  onResetPassword,
  onSignOut,
  onClearAuthError,
  onRefreshCloud,
  activeRoles,
  notifications,
  applicationsCount,
  favoriteJobsCount,
  orders,
  applications,
  onSelectSingleRole,
  onOpenAdminPage,
  onMarkAllRead,
  onMarkRead,
  onNavigate,
  onReplaySplash,
}) => {
  const [authMode, setAuthMode] = useState<AuthScreenMode>('closed');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedType, setSelectedType] = useState<SingleAccountType>('buyer');
  const [signupCity, setSignupCity] = useState<string>(SOUTH_SINAI_CITY_OPTIONS[0].value);
  const [signupJobSpecialty, setSignupJobSpecialty] = useState<string>(WORKER_JOB_TYPES[0]);
  const [nationalIdDoc, setNationalIdDoc] = useState<ProcessedVerificationDoc | null>(null);
  const [criminalRecordDoc, setCriminalRecordDoc] = useState<ProcessedVerificationDoc | null>(null);
  const [docProcessing, setDocProcessing] = useState(false);
  const [localFormError, setLocalFormError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [showResubmitDocs, setShowResubmitDocs] = useState(false);
  const [resubmitIdDoc, setResubmitIdDoc] = useState<ProcessedVerificationDoc | null>(null);
  const [resubmitFishDoc, setResubmitFishDoc] = useState<ProcessedVerificationDoc | null>(null);
  const [resubmitError, setResubmitError] = useState('');
  const [resubmitting, setResubmitting] = useState(false);

  const isAdminUser = Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);
  const currentSingleType: SingleAccountType =
    accountType && accountType !== 'client'
      ? accountType
      : roleToAccountType(activeRoles[0]);
  const needsFishForSignup = requiresCriminalRecord(selectedType);
  const needsFishForResubmit = requiresCriminalRecord(currentSingleType);

  useEffect(() => {
    if (user) {
      setAuthMode('closed');
      setPasswordInput('');
      setResetSent(false);
    }
  }, [user]);

  const displayTitle = user ? user.displayName || userName || 'مستخدم فرصة' : 'حسابي في فرصة';

  const openMode = (mode: AuthScreenMode) => {
    onClearAuthError();
    setResetSent(false);
    setLocalFormError('');
    setAuthMode(mode);
  };

  const handleFileSelect = async (
    file: File | undefined,
    setter: (doc: ProcessedVerificationDoc | null) => void,
    errorSetter: (msg: string) => void
  ) => {
    if (!file) return;
    setDocProcessing(true);
    errorSetter('');
    try {
      const processed = await compressVerificationImage(file);
      setter(processed);
    } catch (err) {
      setter(null);
      errorSetter(err instanceof Error ? err.message : 'تعذر تحميل الصورة المختارة.');
    } finally {
      setDocProcessing(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSignInEmail(emailInput, passwordInput);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalFormError('');
    if (!nameInput.trim() || nameInput.trim().length < 2) {
      setLocalFormError('يرجى إدخال اسمك الكامل (حرفين على الأقل).');
      return;
    }
    if (!nationalIdDoc) {
      setLocalFormError('صورة البطاقة الشخصية إجبارية — لا يمكن إنشاء الحساب بدونها.');
      return;
    }
    if (needsFishForSignup && !criminalRecordDoc) {
      setLocalFormError('صورة الفيش الجنائي إجبارية للعامل ومندوب التوصيل.');
      return;
    }
    await onSignUpEmail({
      name: nameInput.trim(),
      email: emailInput.trim(),
      password: passwordInput,
      accountType: selectedType,
      city: signupCity,
      jobSpecialty: signupJobSpecialty,
      nationalIdDoc,
      criminalRecordDoc: needsFishForSignup ? criminalRecordDoc : null,
    });
  };

  const handleResubmitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResubmitError('');
    if (!resubmitIdDoc) {
      setResubmitError('يرجى رفع صورة البطاقة الشخصية.');
      return;
    }
    if (needsFishForResubmit && !resubmitFishDoc) {
      setResubmitError('صورة الفيش الجنائي مطلوبة لحساب العامل أو مندوب التوصيل.');
      return;
    }
    setResubmitting(true);
    try {
      const ok = await onResubmitDocs(
        currentSingleType,
        signupCity,
        signupJobSpecialty,
        resubmitIdDoc,
        needsFishForResubmit ? resubmitFishDoc : null
      );
      if (ok) {
        setShowResubmitDocs(false);
        setResubmitIdDoc(null);
        setResubmitFishDoc(null);
      }
    } finally {
      setResubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetSent(false);
    const ok = await onResetPassword(emailInput);
    if (ok) {
      setResetSent(true);
    }
  };

  // Dedicated Email/Password Login, Sign Up, and Password Reset views
  if (!user && authMode !== 'closed') {
    return (
      <div className="max-w-lg mx-auto py-4 space-y-5 animate-forsa-fade-up">
        <button
          type="button"
          onClick={() => openMode('closed')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:text-[#0284C7] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>رجوع إلى حسابي</span>
        </button>

        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0EA5E9]/10 text-[#0284C7] flex items-center justify-center shrink-0">
              {authMode === 'signup' ? (
                <UserPlus className="w-6 h-6" />
              ) : authMode === 'reset' ? (
                <KeyRound className="w-6 h-6" />
              ) : (
                <LogIn className="w-6 h-6" />
              )}
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-[#0B2545]">
                {authMode === 'signup'
                  ? 'إنشاء حساب جديد'
                  : authMode === 'reset'
                  ? 'نسيت كلمة السر'
                  : 'تسجيل الدخول'}
              </h1>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {authMode === 'signup'
                  ? 'أنشئ حسابك الجديد بالإيميل وكلمة السر وحدد نوع الحساب.'
                  : authMode === 'reset'
                  ? 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة السر.'
                  : 'أدخل بريدك الإلكتروني وكلمة السر للدخول إلى حسابك.'}
              </p>
            </div>
          </div>

          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="forsa-login-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  الإيميل
                </label>
                <input
                  id="forsa-login-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50 text-left"
                />
              </div>

              <div>
                <label
                  htmlFor="forsa-login-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  كلمة السر
                </label>
                <input
                  id="forsa-login-password"
                  type="password"
                  dir="ltr"
                  autoComplete="current-password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50 text-left"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[48px] px-5 rounded-xl bg-[#0B2545] hover:bg-[#133b6e] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{authLoading ? 'جاري الدخول...' : 'تسجيل الدخول'}</span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => openMode('reset')}
                  className="font-semibold text-[#0284C7] hover:underline cursor-pointer"
                >
                  نسيت كلمة السر؟
                </button>
                <button
                  type="button"
                  onClick={() => openMode('signup')}
                  className="font-semibold text-[#15803D] hover:underline cursor-pointer"
                >
                  إنشاء حساب جديد
                </button>
              </div>
            </form>
          )}

          {authMode === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="forsa-signup-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  الاسم
                </label>
                <input
                  id="forsa-signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="اكتب اسمك الكامل"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50"
                />
              </div>

              <div>
                <label
                  htmlFor="forsa-signup-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  الإيميل
                </label>
                <input
                  id="forsa-signup-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50 text-left"
                />
              </div>

              <div>
                <label
                  htmlFor="forsa-signup-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  كلمة السر
                </label>
                <input
                  id="forsa-signup-password"
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="6 أحرف على الأقل"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50 text-left"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  نوع الحساب (اختر نوعاً واحداً فقط) <span className="text-red-600">*</span>
                </span>
                <div className="space-y-2" role="radiogroup" aria-label="نوع الحساب">
                  {ACCOUNT_TYPE_OPTIONS.map((opt) => {
                    const checked = selectedType === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#0EA5E9] bg-sky-50/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="signup-account-type"
                          value={opt.value}
                          checked={checked}
                          onChange={() => {
                            setSelectedType(opt.value);
                            setLocalFormError('');
                          }}
                          className="mt-1 w-4 h-4 accent-[#0284C7] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#0B2545]">{opt.title}</span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {opt.englishLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">{opt.summary}</p>
                          {opt.requiresFish && (
                            <p className="text-[11px] font-semibold text-[#15803D] mt-0.5">
                              يتطلب رفع صورة الفيش الجنائي
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="forsa-signup-city"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    المدينة <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="forsa-signup-city"
                    value={signupCity}
                    onChange={(e) => setSignupCity(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50"
                  >
                    {SOUTH_SINAI_CITY_OPTIONS.map((cityOpt) => (
                      <option key={cityOpt.value} value={cityOpt.value}>
                        {cityOpt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedType === 'worker' && (
                  <div>
                    <label
                      htmlFor="forsa-signup-job-type"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      نوع الوظيفة / التخصص <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="forsa-signup-job-type"
                      value={signupJobSpecialty}
                      onChange={(e) => setSignupJobSpecialty(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50"
                    >
                      {WORKER_JOB_TYPES.map((jt) => (
                        <option key={jt} value={jt}>
                          {jt}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Required National ID photo */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#0B2545] flex items-center gap-1.5">
                      <FileImage className="w-4 h-4 text-[#0284C7]" />
                      <span>
                        صورة البطاقة الشخصية <span className="text-red-600">*</span>
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      إجبارية لجميع الحسابات — تظهر للإدارة فقط للمراجعة والتوثيق.
                    </p>
                  </div>
                  <label className="min-h-[36px] px-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-[#0B2545] inline-flex items-center gap-1.5 shrink-0 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{nationalIdDoc ? 'تغيير' : 'رفع الصورة'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        void handleFileSelect(e.target.files?.[0], setNationalIdDoc, setLocalFormError);
                      }}
                    />
                  </label>
                </div>
                {nationalIdDoc && (
                  <div className="flex items-center gap-3 pt-1">
                    <img
                      src={nationalIdDoc.dataUrl}
                      alt="معاينة البطاقة الشخصية"
                      className="w-20 h-14 object-cover rounded-lg border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-emerald-700 truncate">
                        {nationalIdDoc.fileName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        تم تجهيز الصورة للمراجعة ({Math.max(1, Math.round(nationalIdDoc.sizeBytes / 1024))} KB)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNationalIdDoc(null)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label="حذف صورة البطاقة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Required Criminal Record (Fish) for Worker & Delivery */}
              {needsFishForSignup && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#0B2545] flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                        <span>
                          صورة الفيش الجنائي (فيش وتشبيه) <span className="text-red-600">*</span>
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        إجباري لحساب العامل ومندوب التوصيل — سري ويظهر للإدارة فقط.
                      </p>
                    </div>
                    <label className="min-h-[36px] px-3 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-50 text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5 shrink-0 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{criminalRecordDoc ? 'تغيير' : 'رفع الفيش'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          void handleFileSelect(
                            e.target.files?.[0],
                            setCriminalRecordDoc,
                            setLocalFormError
                          );
                        }}
                      />
                    </label>
                  </div>
                  {criminalRecordDoc && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={criminalRecordDoc.dataUrl}
                        alt="معاينة الفيش الجنائي"
                        className="w-20 h-14 object-cover rounded-lg border border-emerald-200 bg-white shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-emerald-700 truncate">
                          {criminalRecordDoc.fileName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          تم تجهيز الصورة ({Math.max(1, Math.round(criminalRecordDoc.sizeBytes / 1024))} KB)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCriminalRecordDoc(null)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label="حذف صورة الفيش الجنائي"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {localFormError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-800" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-semibold">{localFormError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading || docProcessing}
                className="w-full min-h-[48px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" />
                <span>
                  {docProcessing
                    ? 'جاري تجهيز الصورة...'
                    : authLoading
                    ? 'جاري إنشاء الحساب...'
                    : 'إنشاء حساب جديد'}
                </span>
              </button>

              <p className="text-center text-xs text-slate-600">
                لديك حساب بالفعل؟{' '}
                <button
                  type="button"
                  onClick={() => openMode('login')}
                  className="font-bold text-[#0284C7] hover:underline cursor-pointer"
                >
                  تسجيل الدخول
                </button>
              </p>
            </form>
          )}

          {authMode === 'reset' && (
            <form onSubmit={(e) => void handleResetSubmit(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="forsa-reset-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  الإيميل المسجل
                </label>
                <input
                  id="forsa-reset-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50 text-left"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[48px] px-5 rounded-xl bg-[#0B2545] hover:bg-[#133b6e] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-4 h-4" />
                <span>{authLoading ? 'جاري الإرسال...' : 'إرسال رابط إعادة التعيين'}</span>
              </button>

              {resetSent && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 font-semibold">
                  تم إرسال رابط إعادة تعيين كلمة السر إلى بريدك الإلكتروني.
                </div>
              )}

              <p className="text-center text-xs">
                <button
                  type="button"
                  onClick={() => openMode('login')}
                  className="font-bold text-[#0284C7] hover:underline cursor-pointer"
                >
                  رجوع إلى تسجيل الدخول
                </button>
              </p>
            </form>
          )}

          {authError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start justify-between gap-3 text-xs text-rose-800">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-semibold">{authError}</span>
              </div>
              <button
                type="button"
                onClick={onClearAuthError}
                className="font-bold underline shrink-0 cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-forsa-fade-up">
      {/* Account Hero */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-[#0B2545] text-white flex items-center justify-center shrink-0">
            <UserCheck className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-extrabold text-[#0B2545] truncate">
              {displayTitle}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {user ? (
                <>
                  <span dir="ltr" className="inline-block font-semibold text-slate-700">
                    {user.email ?? 'حساب بريد إلكتروني'}
                  </span>
                  {accountType
                    ? ` · ${getAccountTypeLabel(accountType)}`
                    : ` · ${getAccountTypeLabel(currentSingleType)}`}
                </>
              ) : (
                'سجّل الدخول بالإيميل لإدارة حسابك ونشر الوظائف والمنتجات'
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user ? (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignOut}
              className="min-h-[42px] px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل خروج</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => openMode('login')}
                className="min-h-[42px] px-4 rounded-xl bg-[#0B2545] hover:bg-[#133b6e] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>تسجيل الدخول</span>
              </button>
              <button
                type="button"
                onClick={() => openMode('signup')}
                className="min-h-[42px] px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>إنشاء حساب</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onReplaySplash}
            className="min-h-[42px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>شاشة البداية</span>
          </button>
        </div>
      </section>

      {/* Firebase Connection & Migration Panel */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                user && cloudConnected !== false
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-sky-50 text-[#0284C7]'
              }`}
            >
              {user && cloudConnected !== false ? (
                <Cloud className="w-5 h-5" />
              ) : (
                <CloudOff className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0B2545]">
                حالة ربط Firebase وقاعدة البيانات
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {user
                  ? `متصل بـ Cloud Firestore · الوظائف المحمّلة: ${cloudSyncedStats.jobs} · المنتجات المحمّلة: ${cloudSyncedStats.products} · طلبات التوصيل: ${cloudSyncedStats.deliveries}`
                  : 'التطبيق يعمل مباشرة على Firebase Auth وCloud Firestore. سجّل الدخول بالإيميل للوصول إلى بياناتك الخاصة وإضافة المحتوى.'}
              </p>
            </div>
          </div>

          {user && (
            <button
              type="button"
              disabled={cloudSyncing}
              onClick={onRefreshCloud}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncing ? 'animate-spin' : ''}`} />
              <span>{cloudSyncing ? 'جاري التحديث...' : 'تحديث من السحابة'}</span>
            </button>
          )}
        </div>

        {authError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start justify-between gap-3 text-xs text-rose-800">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
            <button
              type="button"
              onClick={onClearAuthError}
              className="font-bold underline shrink-0 cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}

      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Admin-only access card (shown ONLY to aabdalwahab983@gmail.com) */}
          {isAdminUser && (
            <section className="bg-white rounded-2xl border border-[#0EA5E9]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#0B2545] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B2545]">
                    لوحة الإدارة — مراجعة المستخدمين
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    مراجعة صور البطاقة الشخصية والفيش الجنائي للمسجلين الجدد والموافقة أو الرفض.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAdminPage}
                className="min-h-[42px] px-4 rounded-xl bg-[#0B2545] hover:bg-[#133b6e] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                فتح صفحة الإدارة
              </button>
            </section>
          )}

          {/* Account verification status */}
          {user && (
            <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck
                    className={`w-5 h-5 shrink-0 ${
                      verificationStatus === 'approved'
                        ? 'text-[#16A34A]'
                        : verificationStatus === 'rejected'
                        ? 'text-rose-600'
                        : 'text-[#0284C7]'
                    }`}
                  />
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0B2545]">
                      حالة توثيق الحساب:{' '}
                      {verificationStatus === 'approved'
                        ? 'تمت الموافقة (موثّق)'
                        : verificationStatus === 'rejected'
                        ? 'مرفوض — يرجى إعادة رفع الصور'
                        : 'قيد مراجعة الإدارة'}
                    </h2>
                    {verificationNote && (
                      <p className="text-xs text-rose-700 mt-0.5">سبب الرفض: {verificationNote}</p>
                    )}
                  </div>
                </div>
                {verificationStatus !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowResubmitDocs((v) => !v);
                      setResubmitError('');
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0B2545] shrink-0 cursor-pointer"
                  >
                    {showResubmitDocs ? 'إخفاء النموذج' : 'رفع / تحديث المستندات'}
                  </button>
                )}
              </div>

              {showResubmitDocs && (
                <form onSubmit={(e) => void handleResubmitSubmit(e)} className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <span className="text-xs font-semibold text-[#0B2545]">
                      {resubmitIdDoc ? `البطاقة: ${resubmitIdDoc.fileName}` : 'صورة البطاقة الشخصية (إجباري)'}
                    </span>
                    <label className="min-h-[34px] px-3 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#0B2545] inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>اختيار صورة</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          void handleFileSelect(e.target.files?.[0], setResubmitIdDoc, setResubmitError);
                        }}
                      />
                    </label>
                  </div>

                  {needsFishForResubmit && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                      <span className="text-xs font-semibold text-[#0B2545]">
                        {resubmitFishDoc ? `الفيش: ${resubmitFishDoc.fileName}` : 'صورة الفيش الجنائي (إجباري)'}
                      </span>
                      <label className="min-h-[34px] px-3 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>اختيار صورة</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            void handleFileSelect(e.target.files?.[0], setResubmitFishDoc, setResubmitError);
                          }}
                        />
                      </label>
                    </div>
                  )}

                  {resubmitError && (
                    <p className="text-xs font-semibold text-rose-700">{resubmitError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={resubmitting || docProcessing}
                    className="min-h-[40px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {resubmitting ? 'جاري الإرسال...' : 'إرسال للمراجعة'}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Single-choice account type selector (Radio Button) */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B2545]">نوع حسابك (اختيار واحد فقط)</h2>
              <p className="text-xs text-slate-600 mt-1">
                يمكنك اختيار نوع حساب واحد فقط من الخيارات التالية.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="تحديد نوع الحساب">
              {ACCOUNT_TYPE_OPTIONS.map((opt) => {
                const selected = currentSingleType === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`text-right p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                      selected
                        ? 'border-[#0EA5E9] bg-sky-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="account-single-role"
                      value={opt.value}
                      checked={selected}
                      onChange={() => onSelectSingleRole(opt.value)}
                      className="mt-1 w-4 h-4 accent-[#0284C7] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#0B2545]">{opt.title}</p>
                        <span className="text-[10px] font-semibold text-slate-500">
                          {opt.englishLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.summary}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Summary counters */}
          <section className="grid grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('jobs', { jobsSubTab: 'saved' })}
              className="bg-white rounded-2xl border border-slate-200 p-4 text-center hover:border-[#0EA5E9] transition-colors cursor-pointer"
            >
              <span className="block font-display text-2xl font-extrabold text-[#0B2545] tabular-nums">
                {applicationsCount}
              </span>
              <span className="text-xs text-slate-500">طلبات التوظيف</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jobs', { jobsSubTab: 'saved' })}
              className="bg-white rounded-2xl border border-slate-200 p-4 text-center hover:border-[#0EA5E9] transition-colors cursor-pointer"
            >
              <span className="block font-display text-2xl font-extrabold text-[#0284C7] tabular-nums">
                {favoriteJobsCount}
              </span>
              <span className="text-xs text-slate-500">الوظائف المحفوظة</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="bg-white rounded-2xl border border-slate-200 p-4 text-center hover:border-[#0EA5E9] transition-colors cursor-pointer"
            >
              <span className="block font-display text-2xl font-extrabold text-[#15803D] tabular-nums">
                {orders.length}
              </span>
              <span className="text-xs text-slate-500">طلبات السوق</span>
            </button>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#0B2545]">
              <Shield className="w-5 h-5 text-[#0284C7]" />
              <h2 className="font-display text-base font-bold">الخدمات المفعّلة وما يحتاج إعداداً يدوياً</h2>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pr-5">
              <li>تم تفعيل تسجيل الدخول وإنشاء الحساب واستعادة كلمة السر بالإيميل فقط عبر Firebase Email/Password Auth مع ربط Cloud Firestore.</li>
              <li>تخزين الملفات الفعلية (Firebase Storage) يحتاج تفعيل الخدمة يدوياً من لوحة Firebase Console ونشر ملف قواعد Storage.</li>
              <li>المحادثات الفورية، ولوحة الإدارة المستقلة، وبوابة الدفع (20 ج.م للباحث و20 ج.م لكل إعلان وظيفة) غير مفعلة بعد.</li>
            </ul>
            {applications.length > 0 && (
              <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                آخر تقديم وظيفي محفوظ في Cloud Firestore: {applications[0].jobTitle}.
              </p>
            )}
          </section>
        </div>

        {/* Notifications Panel */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#0B2545] flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#0284C7]" />
              <span>الإشعارات</span>
            </h2>
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
            >
              تحديد الكل كمقروء
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              لا توجد إشعارات جديدة في حسابك الآن.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <li key={n.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => {
                      onMarkRead(n.id);
                      onNavigate(n.targetTab);
                    }}
                    className="text-right w-full group cursor-pointer"
                  >
                    <p
                      className={`text-sm font-semibold group-hover:text-[#0284C7] ${
                        n.read ? 'text-slate-700' : 'text-[#0B2545]'
                      }`}
                    >
                      {n.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.body}</p>
                    <span className="block text-[11px] text-slate-400 mt-1">{n.time}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
