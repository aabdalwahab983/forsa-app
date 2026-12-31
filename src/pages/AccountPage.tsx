import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Camera,
  CheckCircle2,
  Cloud,
  CloudOff,
  FileImage,
  Headphones,
  ImagePlus,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageSquareHeart,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Share2,
  Shield,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ForsaLogo } from '../components/ForsaLogo';
import { TransactionRatingModal } from '../components/TransactionRatingModal';
import { UserAvatar } from '../components/UserAvatar';
import type { AccountType } from '../contexts/AuthContext';
import {
  ACCOUNT_TYPE_OPTIONS,
  ADMIN_EMAIL,
  getAccountTypeLabel,
  roleToAccountType,
  SOUTH_SINAI_CITY_OPTIONS,
  WORKER_JOB_TYPES,
} from '../data/constants';
import { formatEgp } from '../lib/format';
import { fetchUserRatings } from '../services/forsaFirestore';
import {
  compressVerificationImage,
  type ProcessedVerificationDoc,
} from '../services/verificationDocs';
import type {
  AppNotification,
  AppTab,
  JobApplication,
  MarketOrder,
  RoleChangeRequestRecord,
  SingleAccountType,
  UserRatingRecord,
  UserRole,
  VerificationStatus,
} from '../types/forsa';

type AuthScreenMode = 'closed' | 'choose_role' | 'login' | 'signup' | 'reset';

export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
  accountType: SingleAccountType;
  city: string;
  jobSpecialty: string;
  nationalIdDoc: ProcessedVerificationDoc;
}

interface AccountPageProps {
  userName: string;
  user: User | null;
  userPhotoUrl?: string | null;
  userCoverUrl?: string | null;
  avatarUploading?: boolean;
  coverUploading?: boolean;
  onUploadAvatar?: (file: File) => void;
  onUploadCover?: (file: File) => void;
  authLoading: boolean;
  authError: string | null;
  accountType: AccountType | null;
  verificationStatus: VerificationStatus | null;
  verificationNote: string | null;
  myRoleChangeRequest: RoleChangeRequestRecord | null;
  onRequestRoleChange: (
    requestedType: SingleAccountType,
    reason: string
  ) => Promise<boolean>;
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
    nationalIdDoc: ProcessedVerificationDoc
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
  onOpenAdminPage: () => void;
  onOpenFeedback?: () => void;
  onOpenSupport?: () => void;
  onShareApp?: () => void;
  onMarkAllRead: () => void;
  onMarkRead: (notifId: string) => void;
  onNavigate: (
    tab: AppTab,
    options?: {
      jobsSubTab?: 'browse' | 'post' | 'profile' | 'saved' | 'near_you';
      marketTab?: 'seller_posts' | 'stores' | 'products' | 'cart' | 'add';
    }
  ) => void;
  onReplaySplash: () => void;
  ratedTransactionIds?: string[];
  onTransactionRated?: (transactionId: string) => void;
  onToast?: (text: string, tone?: 'success' | 'info') => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  userName,
  user,
  userPhotoUrl,
  userCoverUrl,
  avatarUploading = false,
  coverUploading = false,
  onUploadAvatar,
  onUploadCover,
  authLoading,
  authError,
  accountType,
  verificationStatus,
  verificationNote,
  myRoleChangeRequest,
  onRequestRoleChange,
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
  onOpenAdminPage,
  onOpenFeedback,
  onOpenSupport,
  onShareApp,
  onMarkAllRead,
  onMarkRead,
  onNavigate,
  onReplaySplash,
  ratedTransactionIds = [],
  onTransactionRated,
  onToast,
}) => {
  const [authMode, setAuthMode] = useState<AuthScreenMode>('closed');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedType, setSelectedType] = useState<SingleAccountType>('buyer');
  const [signupCity, setSignupCity] = useState<string>(SOUTH_SINAI_CITY_OPTIONS[0].value);
  const [signupJobSpecialty, setSignupJobSpecialty] = useState<string>(WORKER_JOB_TYPES[0]);
  const [nationalIdDoc, setNationalIdDoc] = useState<ProcessedVerificationDoc | null>(null);
  const [docProcessing, setDocProcessing] = useState(false);
  const [localFormError, setLocalFormError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [showResubmitDocs, setShowResubmitDocs] = useState(false);
  const [resubmitIdDoc, setResubmitIdDoc] = useState<ProcessedVerificationDoc | null>(null);
  const [resubmitError, setResubmitError] = useState('');
  const [resubmitting, setResubmitting] = useState(false);
  const [showRoleRequestForm, setShowRoleRequestForm] = useState(false);
  const [requestedRoleType, setRequestedRoleType] = useState<SingleAccountType>('employer');
  const [roleRequestReason, setRoleRequestReason] = useState('');
  const [roleRequestSubmitting, setRoleRequestSubmitting] = useState(false);
  const [roleRequestError, setRoleRequestError] = useState('');
  const [userRatings, setUserRatings] = useState<UserRatingRecord[]>([]);
  const [ratingsLoading, setRatingsLoading] = useState(false);
  const [ratingOrderModal, setRatingOrderModal] = useState<MarketOrder | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const openAvatarPicker = () => {
    if (avatarUploading) return;
    avatarInputRef.current?.click();
  };

  const openCoverPicker = () => {
    if (coverUploading) return;
    coverInputRef.current?.click();
  };

  const isAdminUser = Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);
  const currentSingleType: SingleAccountType =
    accountType && accountType !== 'client'
      ? accountType
      : roleToAccountType(activeRoles[0]);

  useEffect(() => {
    const otherOption = ACCOUNT_TYPE_OPTIONS.find((opt) => opt.value !== currentSingleType);
    if (otherOption && requestedRoleType === currentSingleType) {
      setRequestedRoleType(otherOption.value);
    }
  }, [currentSingleType, requestedRoleType]);

  useEffect(() => {
    if (user) {
      setAuthMode('closed');
      setPasswordInput('');
      setResetSent(false);
      setRatingsLoading(true);
      void fetchUserRatings(user.uid)
        .then((list) => setUserRatings(list))
        .catch(() => setUserRatings([]))
        .finally(() => setRatingsLoading(false));
    } else {
      setUserRatings([]);
    }
  }, [user]);

  const avgUserRating =
    userRatings.length > 0
      ? (userRatings.reduce((acc, r) => acc + r.rating, 0) / userRatings.length).toFixed(1)
      : '0.0';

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
    await onSignUpEmail({
      name: nameInput.trim(),
      email: emailInput.trim(),
      password: passwordInput,
      accountType: selectedType,
      city: signupCity,
      jobSpecialty: signupJobSpecialty,
      nationalIdDoc,
    });
  };

  const handleResubmitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResubmitError('');
    if (!resubmitIdDoc) {
      setResubmitError('يرجى رفع صورة البطاقة الشخصية.');
      return;
    }
    setResubmitting(true);
    try {
      const ok = await onResubmitDocs(
        currentSingleType,
        signupCity,
        signupJobSpecialty,
        resubmitIdDoc
      );
      if (ok) {
        setShowResubmitDocs(false);
        setResubmitIdDoc(null);
      }
    } finally {
      setResubmitting(false);
    }
  };

  const handleRoleChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleRequestError('');
    if (requestedRoleType === currentSingleType) {
      setRoleRequestError('يرجى اختيار فئة مختلفة عن فئتك الحالية.');
      return;
    }
    setRoleRequestSubmitting(true);
    try {
      const ok = await onRequestRoleChange(requestedRoleType, roleRequestReason.trim());
      if (ok) {
        setShowRoleRequestForm(false);
        setRoleRequestReason('');
      }
    } finally {
      setRoleRequestSubmitting(false);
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
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2463] hover:text-[#1D4ED8] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>رجوع إلى حسابي</span>
        </button>

        <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-6 space-y-5 shadow-sm">
          <div className="flex items-start gap-3.5">
            <ForsaLogo size={54} className="shadow-md shrink-0" />
            <div>
              <h1 className="font-display text-xl font-extrabold text-[#0A2463]">
                {authMode === 'choose_role'
                  ? 'اختر فئة حسابك أولاً'
                  : authMode === 'signup'
                  ? 'إكمال إنشاء الحساب'
                  : authMode === 'reset'
                  ? 'نسيت كلمة السر'
                  : 'تسجيل الدخول'}
              </h1>
              <p className="text-xs text-[#6B7A90] mt-1 leading-relaxed">
                {authMode === 'choose_role'
                  ? 'حدد الفئة التي ستسجل بها الآن — بعد التسجيل لا يمكن تغيير الفئة إلا عبر طلب لفريق الدعم.'
                  : authMode === 'signup'
                  ? `التسجيل كـ «${getAccountTypeLabel(selectedType)}» بالإيميل وكلمة السر وصورة البطاقة الشخصية فقط.`
                  : authMode === 'reset'
                  ? 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة السر.'
                  : 'أدخل بريدك الإلكتروني وكلمة السر للدخول إلى حسابك.'}
              </p>
            </div>
          </div>

          {authMode === 'choose_role' && (
            <div className="space-y-4">
              <div className="space-y-2.5" role="radiogroup" aria-label="اختر فئة الحساب قبل التسجيل">
                {ACCOUNT_TYPE_OPTIONS.map((opt) => {
                  const checked = selectedType === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        checked
                          ? 'border-[#2563EB] bg-[#DBEAFE]/70'
                          : 'border-[#DCE7F5] bg-white hover:bg-[#F4F9FF]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="pre-signup-account-type"
                        value={opt.value}
                        checked={checked}
                        onChange={() => {
                          setSelectedType(opt.value);
                          setLocalFormError('');
                        }}
                        className="mt-1 w-4 h-4 accent-[#0A2463] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#0A2463]">{opt.title}</span>
                          <span className="text-[11px] font-semibold text-[#6B7A90]">
                            {opt.englishLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6B7A90] mt-0.5">{opt.summary}</p>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="rounded-xl bg-[#DBEAFE] border border-[#BFDBFE] p-3 text-[11px] text-[#0A2463] leading-relaxed">
                <strong>تنبيه:</strong> اختر فئتك بدقة قبل المتابعة، لأن الفئة تثبت بعد إنشاء الحساب ولا يمكن تغييرها إلا عبر طلب لفريق الدعم. الورق المطلوب للتسجيل هو <strong>صورة البطاقة الشخصية فقط</strong>.
              </div>

              <button
                type="button"
                onClick={() => openMode('signup')}
                className="w-full min-h-[48px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>متابعة التسجيل كـ «{getAccountTypeLabel(selectedType)}»</span>
              </button>

              <p className="text-center text-xs text-[#6B7A90]">
                لديك حساب بالفعل؟{' '}
                <button
                  type="button"
                  onClick={() => openMode('login')}
                  className="font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  تسجيل الدخول
                </button>
              </p>
            </div>
          )}

          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="forsa-login-email"
                  className="block text-xs font-semibold text-[#0A2463] mb-1.5"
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
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#C5D7EE] focus:border-[#2563EB] focus:outline-none text-sm text-[#0A2463] bg-[#F4F9FF]/50 text-left"
                />
              </div>

              <div>
                <label
                  htmlFor="forsa-login-password"
                  className="block text-xs font-semibold text-[#0A2463] mb-1.5"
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
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#C5D7EE] focus:border-[#2563EB] focus:outline-none text-sm text-[#0A2463] bg-[#F4F9FF]/50 text-left"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[48px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{authLoading ? 'جاري الدخول...' : 'تسجيل الدخول'}</span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => openMode('reset')}
                  className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  نسيت كلمة السر؟
                </button>
                <button
                  type="button"
                  onClick={() => openMode('choose_role')}
                  className="font-semibold text-[#0A2463] hover:underline cursor-pointer"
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
                  className="block text-xs font-semibold text-[#0A2463] mb-1.5"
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
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#C5D7EE] focus:border-[#2563EB] focus:outline-none text-sm text-[#0A2463] bg-[#F4F9FF]/50"
                />
              </div>

              <div>
                <label
                  htmlFor="forsa-signup-email"
                  className="block text-xs font-semibold text-[#0A2463] mb-1.5"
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
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#C5D7EE] focus:border-[#2563EB] focus:outline-none text-sm text-[#0A2463] bg-[#F4F9FF]/50 text-left"
                />
              </div>

              <div>
                <label
                  htmlFor="forsa-signup-password"
                  className="block text-xs font-semibold text-[#0A2463] mb-1.5"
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
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#C5D7EE] focus:border-[#2563EB] focus:outline-none text-sm text-[#0A2463] bg-[#F4F9FF]/50 text-left"
                />
              </div>

              {/* Selected Category Banner (chosen before signup) */}
              <div className="rounded-xl border border-[#2563EB]/30 bg-[#DBEAFE]/70 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#1D4ED8]">الفئة المختارة للتسجيل</p>
                  <p className="text-sm font-bold text-[#0A2463] mt-0.5">
                    {getAccountTypeLabel(selectedType)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openMode('choose_role')}
                  className="min-h-[34px] px-3 rounded-lg bg-white border border-[#BFDBFE] hover:bg-[#DBEAFE] text-[11px] font-bold text-[#1D4ED8] shrink-0 cursor-pointer"
                >
                  تغيير الفئة
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="forsa-signup-city"
                    className="block text-xs font-semibold text-[#0A2463] mb-1.5"
                  >
                    المدينة <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="forsa-signup-city"
                    value={signupCity}
                    onChange={(e) => setSignupCity(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#C5D7EE] focus:border-[#2563EB] focus:outline-none text-sm text-[#0A2463] bg-[#F4F9FF]/50"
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
                      className="block text-xs font-semibold text-[#0A2463] mb-1.5"
                    >
                      نوع الوظيفة / التخصص <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="forsa-signup-job-type"
                      value={signupJobSpecialty}
                      onChange={(e) => setSignupJobSpecialty(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#C5D7EE] focus:border-[#2563EB] focus:outline-none text-sm text-[#0A2463] bg-[#F4F9FF]/50"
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
              <div className="rounded-xl border border-[#DCE7F5] bg-[#F4F9FF]/70 p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#0A2463] flex items-center gap-1.5">
                      <FileImage className="w-4 h-4 text-[#1D4ED8]" />
                      <span>
                        صورة البطاقة الشخصية <span className="text-red-600">*</span>
                      </span>
                    </p>
                    <p className="text-[11px] text-[#6B7A90] mt-0.5">
                      إجبارية لجميع الحسابات — تظهر للإدارة فقط للمراجعة والتوثيق.
                    </p>
                  </div>
                  <label className="min-h-[36px] px-3 rounded-lg bg-white border border-[#C5D7EE] hover:bg-[#DBEAFE] text-xs font-semibold text-[#0A2463] inline-flex items-center gap-1.5 shrink-0 cursor-pointer">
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
                      className="w-20 h-14 object-cover rounded-lg border border-[#DCE7F5] bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#0A2463] truncate">
                        {nationalIdDoc.fileName}
                      </p>
                      <p className="text-[11px] text-[#6B7A90]">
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

              {/* Only National ID photo is required for all account types */}

              {localFormError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-800" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-semibold">{localFormError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading || docProcessing}
                className="w-full min-h-[48px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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

              <p className="text-center text-xs text-[#6B7A90]">
                لديك حساب بالفعل؟{' '}
                <button
                  type="button"
                  onClick={() => openMode('login')}
                  className="font-bold text-[#1D4ED8] hover:underline cursor-pointer"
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
                  className="block text-xs font-semibold text-[#0A2463] mb-1.5"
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
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#C5D7EE] focus:border-[#2563EB] focus:outline-none text-sm text-[#0A2463] bg-[#F4F9FF]/50 text-left"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[48px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-4 h-4" />
                <span>{authLoading ? 'جاري الإرسال...' : 'إرسال رابط إعادة التعيين'}</span>
              </button>

              {resetSent && (
                <div className="rounded-xl bg-[#DBEAFE] border border-[#BFDBFE] p-3 text-xs text-[#1E3A8A] font-semibold">
                  تم إرسال رابط إعادة تعيين كلمة السر إلى بريدك الإلكتروني.
                </div>
              )}

              <p className="text-center text-xs">
                <button
                  type="button"
                  onClick={() => openMode('login')}
                  className="font-bold text-[#1D4ED8] hover:underline cursor-pointer"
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
      {/* Account Hero with Facebook-style Cover Photo & Overlapping Avatar */}
      <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] overflow-hidden">
        {/* Cover Banner */}
        <div className="relative h-40 sm:h-52 w-full bg-gradient-to-l from-[#0A2463] via-[#1E3A8A] to-[#FF8A00] overflow-hidden">
          {user && userCoverUrl && (
            <img
              src={userCoverUrl}
              alt="صورة الغلاف"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10 pointer-events-none" />

          <button
            type="button"
            disabled={coverUploading}
            onClick={() => {
              if (user && onUploadCover) {
                openCoverPicker();
              } else {
                openMode('login');
              }
            }}
            className="absolute bottom-3 left-3 min-h-[38px] px-3.5 rounded-xl bg-white/95 hover:bg-white text-[#0A2463] text-xs font-bold inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer disabled:opacity-70"
          >
            {coverUploading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4 text-[#1D4ED8]" />
            )}
            <span>{coverUploading ? 'جاري رفع الغلاف...' : 'تغيير الغلاف'}</span>
          </button>

          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            disabled={coverUploading}
            className="hidden"
            aria-label="اختيار صورة الغلاف"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.currentTarget.value = '';
              if (file && onUploadCover) onUploadCover(file);
            }}
          />
        </div>

        {/* Profile Info Overlapping Cover */}
        <div className="px-5 sm:px-6 pb-5 sm:pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 min-w-0 text-center sm:text-right">
            <div className="-mt-14 sm:-mt-16 relative z-10 flex flex-col items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={avatarUploading}
                onClick={() => {
                  if (user && onUploadAvatar) {
                    openAvatarPicker();
                  } else {
                    openMode('login');
                  }
                }}
                aria-label="تغيير الصورة الشخصية"
                title="اضغط لاختيار صورة شخصية من جهازك"
                className="relative group w-28 h-28 rounded-full border-4 border-white bg-white shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0FA3A3] disabled:opacity-70"
              >
                {user && userPhotoUrl ? (
                  <UserAvatar
                    src={userPhotoUrl}
                    name={displayTitle}
                    sizeClass="w-full h-full"
                    roundedClass="rounded-full"
                    iconClass="w-11 h-11"
                  />
                ) : (
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#F4F9FF] flex items-center justify-center">
                    <ForsaLogo size={104} className="rounded-full" />
                  </div>
                )}
                <span
                  aria-hidden="true"
                  className="absolute bottom-0.5 left-0.5 w-8 h-8 rounded-full bg-[#0FA3A3] border-2 border-white text-white flex items-center justify-center shadow-md group-hover:bg-[#0B8282] transition-colors"
                >
                  {avatarUploading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </span>
              </button>

              <button
                type="button"
                disabled={avatarUploading}
                onClick={() => {
                  if (user && onUploadAvatar) {
                    openAvatarPicker();
                  } else {
                    openMode('login');
                  }
                }}
                className="min-h-[34px] px-3 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span>{avatarUploading ? 'جاري الرفع...' : 'تغيير الصورة الشخصية'}</span>
              </button>

              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                disabled={avatarUploading}
                className="hidden"
                aria-label="اختيار الصورة الشخصية"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.currentTarget.value = '';
                  if (file && onUploadAvatar) onUploadAvatar(file);
                }}
              />
            </div>

            <div className="min-w-0 sm:pb-1">
              <h1 className="font-display text-2xl font-extrabold text-[#0A2463] truncate">
                {displayTitle}
              </h1>
              <p className="text-xs text-[#6B7A90] mt-1 truncate">
                {user ? (
                  <>
                    <span dir="ltr" className="inline-block font-semibold text-[#0A2463]">
                      {user.email ?? 'حساب بريد إلكتروني'}
                    </span>
                    {accountType
                      ? ` · ${getAccountTypeLabel(accountType)}`
                      : ` · ${getAccountTypeLabel(currentSingleType)}`}
                  </>
                ) : (
                  'سجّل الدخول بالإيميل لتغيير الغلاف والصورة الشخصية وإدارة حسابك'
                )}
              </p>
              <p className="text-[11px] text-[#6B7A90] mt-1">
                {user
                  ? 'اضغط على الصورة أو الغلاف لاختيار صورة جديدة من موبايلك.'
                  : 'متاح لكل الفئات: صاحب عمل، باحث عن عمل، بائع، مشتري، ومندوب.'}
              </p>
              {user && (
                <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] border border-[#BFDBFE] text-xs font-bold text-[#0A2463]">
                  <Star className="w-3.5 h-3.5 fill-[#FF8A00] text-[#FF8A00]" />
                  <span className="tabular-nums">{avgUserRating}</span>
                  <span className="text-[#6B7A90] font-normal">
                    ({userRatings.length} تقييم)
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 shrink-0 sm:pb-1">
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
                  className="min-h-[42px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>تسجيل الدخول</span>
                </button>
                <button
                  type="button"
                  onClick={() => openMode('choose_role')}
                  className="min-h-[42px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>إنشاء حساب</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onReplaySplash}
              className="min-h-[42px] px-4 rounded-xl bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#0A2463] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>شاشة البداية</span>
            </button>
          </div>
        </div>
      </section>

      {/* Role-Specific Quick Actions (moved from HomePage) */}
      <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#0A2463]">إجراءات سريعة</h2>
          {user && (
            <span className="text-xs font-semibold text-[#1D4ED8]">
              حسب فئة حسابك: {getAccountTypeLabel(currentSingleType)}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {currentSingleType === 'worker' && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('jobs', { jobsSubTab: 'profile' })}
                className="min-h-[46px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>إكمال ملف الباحث والسيرة الذاتية</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })}
                className="min-h-[46px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>التقديم على وظيفة</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
            </>
          )}
          {currentSingleType === 'employer' && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('jobs', { jobsSubTab: 'post' })}
                className="min-h-[46px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>نشر وظيفة براتب معلن</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })}
                className="min-h-[46px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>إدارة وظائفي</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
            </>
          )}
          {currentSingleType === 'delivery' && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('delivery')}
                className="min-h-[46px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>طلب توصيل بالموتوسيكل</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('delivery')}
                className="min-h-[46px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>حالة التوصيل</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
            </>
          )}
          {currentSingleType === 'seller' && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('market', { marketTab: 'add' })}
                className="min-h-[46px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>نشر منتج للبيع</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('market', { marketTab: 'products' })}
                className="min-h-[46px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>إدارة منتجاتي</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
            </>
          )}
          {currentSingleType === 'buyer' && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('market', { marketTab: 'seller_posts' })}
                className="min-h-[46px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>تصفح منشورات البائعين والسوق</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('delivery')}
                className="min-h-[46px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>طلب توصيل بالموتوسيكل</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
            </>
          )}
        </div>
      </section>

      {/* Firebase Connection & Migration Panel */}
      <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                user && cloudConnected !== false
                  ? 'bg-[#DBEAFE] text-[#0A2463]'
                  : 'bg-[#DBEAFE] text-[#1D4ED8]'
              }`}
            >
              {user && cloudConnected !== false ? (
                <Cloud className="w-5 h-5" />
              ) : (
                <CloudOff className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0A2463]">
                حالة ربط Firebase وقاعدة البيانات
              </h2>
              <p className="text-xs text-[#6B7A90] mt-0.5 leading-relaxed">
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
              className="min-h-[40px] px-3.5 rounded-xl bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#0A2463] text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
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
            <section className="bg-white rounded-3xl border border-[#2563EB]/30 shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#0A2463] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#0A2463]">
                    لوحة الإدارة — مراجعة المستخدمين
                  </h2>
                  <p className="text-xs text-[#6B7A90] mt-0.5 leading-relaxed">
                    مراجعة صور البطاقة الشخصية للمسجلين الجدد وطلبات تغيير الفئة.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAdminPage}
                className="min-h-[42px] px-4 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                فتح صفحة الإدارة
              </button>
            </section>
          )}

          {/* Account verification status */}
          {user && (
            <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck
                    className={`w-5 h-5 shrink-0 ${
                      verificationStatus === 'approved'
                        ? 'text-[#1D4ED8]'
                        : verificationStatus === 'rejected'
                        ? 'text-rose-600'
                        : 'text-[#1D4ED8]'
                    }`}
                  />
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0A2463]">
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
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#DBEAFE] hover:bg-[#BFDBFE] text-xs font-semibold text-[#0A2463] shrink-0 cursor-pointer"
                  >
                    {showResubmitDocs ? 'إخفاء النموذج' : 'رفع / تحديث المستندات'}
                  </button>
                )}
              </div>

              {showResubmitDocs && (
                <form onSubmit={(e) => void handleResubmitSubmit(e)} className="space-y-3 pt-3 border-t border-[#DCE7F5]">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] p-3">
                    <span className="text-xs font-semibold text-[#0A2463]">
                      {resubmitIdDoc ? `البطاقة: ${resubmitIdDoc.fileName}` : 'صورة البطاقة الشخصية (إجباري)'}
                    </span>
                    <label className="min-h-[34px] px-3 rounded-lg bg-white border border-[#C5D7EE] text-xs font-semibold text-[#0A2463] inline-flex items-center gap-1.5 cursor-pointer">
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

                  {resubmitError && (
                    <p className="text-xs font-semibold text-rose-700">{resubmitError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={resubmitting || docProcessing}
                    className="min-h-[40px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {resubmitting ? 'جاري الإرسال...' : 'إرسال للمراجعة'}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Locked account category + Support request flow */}
          <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] text-[#0A2463] flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#0A2463]">
                    فئة حسابك: {user ? getAccountTypeLabel(currentSingleType) : 'تُختار قبل التسجيل'}
                  </h2>
                  <p className="text-xs text-[#6B7A90] mt-1 leading-relaxed">
                    {user
                      ? 'لا يمكن تغيير الفئة من داخل التطبيق مباشرة. إذا كنت ترغب في تغييرها، أرسل طلباً لفريق الدعم وسيتولى الفريق مراجعته وتحديث حسابك.'
                      : 'عند الضغط على «إنشاء حساب»، ستختار فئتك أولاً (صاحب عمل، باحث عن عمل، بائع، مشتري، أو مندوب توصيل) قبل إكمال البيانات.'}
                  </p>
                </div>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setShowRoleRequestForm((v) => !v);
                    setRoleRequestError('');
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#DBEAFE] hover:bg-[#BFDBFE] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8] inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>{showRoleRequestForm ? 'إخفاء النموذج' : 'طلب تغيير الفئة'}</span>
                </button>
              )}
            </div>

            {user && myRoleChangeRequest && (
              <div
                className={`rounded-xl border p-3 text-xs space-y-1 ${
                  myRoleChangeRequest.status === 'approved'
                    ? 'bg-[#DBEAFE] border-[#BFDBFE] text-[#1E3A8A]'
                    : myRoleChangeRequest.status === 'rejected'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-[#DBEAFE] border-[#BFDBFE] text-[#0A2463]'
                }`}
              >
                <p className="font-bold">
                  حالة آخر طلب تغيير فئة:{' '}
                  {myRoleChangeRequest.status === 'approved'
                    ? 'تمت الموافقة'
                    : myRoleChangeRequest.status === 'rejected'
                    ? 'مرفوض'
                    : 'قيد مراجعة فريق الدعم'}
                </p>
                <p>
                  الفئة المطلوبة: <strong>{getAccountTypeLabel(myRoleChangeRequest.requestedType)}</strong>
                </p>
                {myRoleChangeRequest.adminNote && (
                  <p>ملاحظة الدعم: {myRoleChangeRequest.adminNote}</p>
                )}
              </div>
            )}

            {user && showRoleRequestForm && (
              <form
                onSubmit={(e) => void handleRoleChangeSubmit(e)}
                className="space-y-3 pt-3 border-t border-[#DCE7F5]"
              >
                <div>
                  <label
                    htmlFor="role-change-select"
                    className="block text-xs font-semibold text-[#0A2463] mb-1.5"
                  >
                    الفئة المطلوب التحويل إليها
                  </label>
                  <select
                    id="role-change-select"
                    value={requestedRoleType}
                    onChange={(e) => setRequestedRoleType(e.target.value as SingleAccountType)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#C5D7EE] bg-[#F4F9FF]/50 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
                  >
                    {ACCOUNT_TYPE_OPTIONS.filter((opt) => opt.value !== currentSingleType).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="role-change-reason"
                    className="block text-xs font-semibold text-[#0A2463] mb-1.5"
                  >
                    سبب طلب التغيير (اختياري)
                  </label>
                  <textarea
                    id="role-change-reason"
                    rows={2}
                    maxLength={450}
                    value={roleRequestReason}
                    onChange={(e) => setRoleRequestReason(e.target.value)}
                    placeholder="اكتب باختصار سبب رغبتك في تغيير الفئة..."
                    className="w-full p-3 rounded-xl border border-[#C5D7EE] bg-[#F4F9FF]/50 text-xs text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                {roleRequestError && (
                  <p className="text-xs font-semibold text-rose-700">{roleRequestError}</p>
                )}

                <button
                  type="submit"
                  disabled={roleRequestSubmitting}
                  className="min-h-[42px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {roleRequestSubmitting ? 'جاري إرسال الطلب...' : 'إرسال الطلب لفريق الدعم'}
                </button>
              </form>
            )}
          </section>

          {/* Summary counters */}
          <section className="grid grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('jobs', { jobsSubTab: 'saved' })}
              className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-4 text-center hover:border-[#2563EB] transition-colors cursor-pointer"
            >
              <span className="block font-display text-2xl font-extrabold text-[#0A2463] tabular-nums">
                {applicationsCount}
              </span>
              <span className="text-xs text-[#6B7A90]">طلبات التوظيف</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jobs', { jobsSubTab: 'saved' })}
              className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-4 text-center hover:border-[#2563EB] transition-colors cursor-pointer"
            >
              <span className="block font-display text-2xl font-extrabold text-[#1D4ED8] tabular-nums">
                {favoriteJobsCount}
              </span>
              <span className="text-xs text-[#6B7A90]">الوظائف المحفوظة</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-4 text-center hover:border-[#2563EB] transition-colors cursor-pointer"
            >
              <span className="block font-display text-2xl font-extrabold text-[#0A2463] tabular-nums">
                {orders.length}
              </span>
              <span className="text-xs text-[#6B7A90]">طلبات السوق</span>
            </button>
          </section>

          {/* User Ratings & Reviews Section */}
          {user && (
            <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#0A2463] flex items-center gap-2">
                  <Star className="w-5 h-5 fill-[#FF8A00] text-[#FF8A00]" />
                  <span>تقييمات التعاملات في ملفك</span>
                </h2>
                <div className="flex items-center gap-1.5 text-xs font-bold bg-[#DBEAFE] px-3 py-1.5 rounded-full text-[#0A2463]">
                  <span className="tabular-nums">{avgUserRating} ★</span>
                  <span className="text-[#6B7A90] font-normal">
                    (عدد التقييمات: <span className="tabular-nums font-bold">{userRatings.length}</span>)
                  </span>
                </div>
              </div>

              {ratingsLoading ? (
                <p className="text-xs text-[#6B7A90] py-2">جاري تحميل التقييمات...</p>
              ) : userRatings.length === 0 ? (
                <p className="text-xs text-[#6B7A90] py-2">
                  لا توجد تقييمات مسجلة في حسابك بعد. تظهر هنا تقييمات المشترين والبائعين بعد إتمام التعاملات.
                </p>
              ) : (
                <ul className="divide-y divide-[#DCE7F5]">
                  {userRatings.slice(0, 6).map((rev) => (
                    <li key={rev.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0A2463]">{rev.fromUserName}</span>
                        <div className="flex items-center gap-0.5" dir="ltr">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating
                                  ? 'fill-[#FF8A00] text-[#FF8A00]'
                                  : 'fill-transparent text-[#CBD5E1]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="text-xs text-[#0A2463] leading-relaxed">{rev.comment}</p>
                      )}
                      <span className="block text-[10px] text-[#6B7A90]">{rev.createdAt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Orders & Transaction Rating */}
          {orders.length > 0 && (
            <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-[#0A2463]">
                طلبات السوق وتقييم التعامل ({orders.length})
              </h2>
              <ul className="divide-y divide-[#DCE7F5]">
                {orders.slice(0, 5).map((order) => (
                  <li key={order.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-[#0A2463] tabular-nums">
                        {formatEgp(order.totalEgp)} · <span className="text-[#0A2463]">{order.status}</span>
                      </p>
                      <p className="text-[11px] text-[#6B7A90]">
                        {order.deliveryCity} · {order.createdAt}
                      </p>
                    </div>
                    {ratedTransactionIds.includes(order.id) ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تم التقييم</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRatingOrderModal(order)}
                        className="min-h-[32px] px-3 rounded-lg bg-[#F4F9FF] hover:bg-[#DBEAFE] text-[#0A2463] border border-[#DCE7F5] text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Star className="w-3.5 h-3.5 text-[#FF8A00] fill-[#FF8A00]" />
                        <span>قيّم التعامل</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0A2463]">
              الدعم والآراء ومشاركة التطبيق
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {onOpenFeedback && (
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="min-h-[44px] px-4 rounded-xl bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#0A2463] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <MessageSquareHeart className="w-4 h-4 text-[#EA580C]" />
                  <span>آراء واقتراحات</span>
                </button>
              )}
              {onOpenSupport && (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="min-h-[44px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Headphones className="w-4 h-4" />
                  <span>فريق الدعم</span>
                </button>
              )}
              {onShareApp && (
                <button
                  type="button"
                  onClick={onShareApp}
                  className="min-h-[44px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span>مشاركة التطبيق</span>
                </button>
              )}
            </div>
          </section>

          <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#0A2463]">
              <Shield className="w-5 h-5 text-[#1D4ED8]" />
              <h2 className="font-display text-base font-bold">الخدمات المفعّلة وما يحتاج إعداداً يدوياً</h2>
            </div>
            <ul className="space-y-2 text-xs text-[#6B7A90] leading-relaxed list-disc pr-5">
              <li>تم تفعيل تسجيل الدخول وإنشاء الحساب واستعادة كلمة السر بالإيميل فقط عبر Firebase Email/Password Auth مع ربط Cloud Firestore.</li>
              <li>يتم حفظ الصور الشخصية وصور المنشورات مباشرة في Cloud Firestore بصيغة base64 (بدون الحاجة لـ Firebase Storage)، والفيديوهات تُضاف كروابط (https://).</li>
              <li>يمكن للبائع نشر منشورات بالصور أو رابط الفيديو مع السعر ورقم التواصل لتظهر لجميع المستخدمين.</li>
            </ul>
            {applications.length > 0 && (
              <p className="text-[11px] text-[#6B7A90] pt-2 border-t border-[#DCE7F5]">
                آخر تقديم وظيفي محفوظ في Cloud Firestore: {applications[0].jobTitle}.
              </p>
            )}
          </section>
        </div>

        {/* Notifications Panel */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#0A2463] flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#1D4ED8]" />
              <span>الإشعارات</span>
            </h2>
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              تحديد الكل كمقروء
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-[#6B7A90] py-4 text-center">
              لا توجد إشعارات جديدة في حسابك الآن.
            </p>
          ) : (
            <ul className="divide-y divide-[#DCE7F5]">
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
                      className={`text-sm font-semibold group-hover:text-[#1D4ED8] ${
                        n.read ? 'text-[#0A2463]' : 'text-[#0A2463]'
                      }`}
                    >
                      {n.title}
                    </p>
                    <p className="text-xs text-[#6B7A90] mt-1 leading-relaxed">{n.body}</p>
                    <span className="block text-[11px] text-[#6B7A90] mt-1">{n.time}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {ratingOrderModal && (
        <TransactionRatingModal
          isOpen={Boolean(ratingOrderModal)}
          onClose={() => setRatingOrderModal(null)}
          currentUser={user}
          transactionId={ratingOrderModal.id}
          transactionType="order"
          toUserId={user?.uid || 'seller_default'}
          toUserName="بائع سوق فرصة"
          toRole="seller"
          onSuccess={(newRec) => {
            onTransactionRated?.(ratingOrderModal.id);
            setUserRatings((prev) => [newRec, ...prev]);
            onToast?.('تم تسجيل تقييم التعامل بنجاح!', 'success');
          }}
        />
      )}
    </div>
  );
};
