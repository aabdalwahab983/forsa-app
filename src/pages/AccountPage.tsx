import React, { useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Cloud,
  CloudOff,
  KeyRound,
  LogOut,
  Phone,
  RefreshCw,
  RotateCcw,
  Shield,
  Upload,
  UserCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ROLE_LABELS } from '../data/demoData';
import type {
  AppNotification,
  AppTab,
  JobApplication,
  MarketOrder,
  UserRole,
} from '../types/forsa';

const RECAPTCHA_CONTAINER_ID = 'forsa-recaptcha-container';

interface AccountPageProps {
  userName: string;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  otpSent: boolean;
  pendingPhone: string | null;
  cloudConnected: boolean | null;
  cloudSyncing: boolean;
  cloudSyncedStats: {
    jobs: number;
    products: number;
    deliveries: number;
  };
  onSendOtp: (phone: string, containerId: string) => void;
  onVerifyOtp: (code: string) => void;
  onResetPhoneAuth: () => void;
  onSignOut: () => void;
  onClearAuthError: () => void;
  onRefreshCloud: () => void;
  onMigrateLocalProfile: () => void;
  migratingProfile: boolean;
  showDemoFallbackInCloud: boolean;
  onToggleDemoFallback: () => void;
  activeRoles: UserRole[];
  notifications: AppNotification[];
  applicationsCount: number;
  favoriteJobsCount: number;
  orders: MarketOrder[];
  applications: JobApplication[];
  onToggleRole: (role: UserRole) => void;
  onMarkAllRead: () => void;
  onMarkRead: (notifId: string) => void;
  onNavigate: (
    tab: AppTab,
    options?: { jobsSubTab?: 'browse' | 'post' | 'profile' | 'saved' }
  ) => void;
  onReplaySplash: () => void;
}

const ALL_ROLES: UserRole[] = ['job_seeker', 'employer', 'seller', 'buyer', 'courier'];

export const AccountPage: React.FC<AccountPageProps> = ({
  userName,
  user,
  authLoading,
  authError,
  otpSent,
  pendingPhone,
  cloudConnected,
  cloudSyncing,
  cloudSyncedStats,
  onSendOtp,
  onVerifyOtp,
  onResetPhoneAuth,
  onSignOut,
  onClearAuthError,
  onRefreshCloud,
  onMigrateLocalProfile,
  migratingProfile,
  showDemoFallbackInCloud,
  onToggleDemoFallback,
  activeRoles,
  notifications,
  applicationsCount,
  favoriteJobsCount,
  orders,
  applications,
  onToggleRole,
  onMarkAllRead,
  onMarkRead,
  onNavigate,
  onReplaySplash,
}) => {
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');

  const displayTitle = user ? userName || 'مستخدم فرصة' : userName;

  const handleSendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSendOtp(phoneInput, RECAPTCHA_CONTAINER_ID);
  };

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onVerifyOtp(otpInput);
  };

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
                  <span dir="ltr" className="inline-block font-semibold text-slate-700 tabular-nums">
                    {user.phoneNumber ?? 'رقم هاتف'}
                  </span>
                  {' · رقم موثّق عبر SMS'}
                </>
              ) : (
                `معاينة محلية · ${activeRoles.length} أدوار مفعلة`
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user && (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignOut}
              className="min-h-[42px] px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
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

      {/* Phone Auth (SMS OTP) Login Card — shown when signed out */}
      {!user && (
        <section className="bg-white rounded-2xl border border-sky-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0EA5E9]/10 text-[#0284C7] flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B2545]">
                تسجيل الدخول برقم الهاتف
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                أدخل رقم هاتفك ليصلك كود تحقق عبر رسالة SMS وتدخل إلى حسابك على Firebase.
              </p>
            </div>
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="forsa-phone-input"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  رقم الهاتف (مصر)
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="forsa-phone-input"
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="01012345678"
                    className="flex-1 min-h-[44px] px-4 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50 tabular-nums text-left"
                  />
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="min-h-[44px] px-5 rounded-xl bg-[#0B2545] hover:bg-[#133b6e] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{authLoading ? 'جاري إرسال الكود...' : 'إرسال كود SMS'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  يُقبل الرقم المصري مثل <span dir="ltr" className="inline-block font-semibold">01012345678</span> أو بالصيغة الدولية <span dir="ltr" className="inline-block font-semibold">+201012345678</span>.
                </p>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifySubmit} className="space-y-3">
              <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-slate-700">
                تم إرسال كود تحقق مكون من 6 أرقام إلى الرقم{' '}
                <span dir="ltr" className="inline-block font-bold text-[#0B2545] tabular-nums">
                  {pendingPhone}
                </span>
              </div>
              <div>
                <label
                  htmlFor="forsa-otp-input"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  كود التحقق (6 أرقام)
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="forsa-otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    dir="ltr"
                    required
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="flex-1 min-h-[44px] px-4 rounded-xl border border-slate-300 focus:border-[#16A34A] focus:outline-none text-base font-bold tracking-[0.25em] text-slate-900 bg-slate-50/50 tabular-nums text-center"
                  />
                  <button
                    type="submit"
                    disabled={authLoading || otpInput.length !== 6}
                    className="min-h-[44px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{authLoading ? 'جاري التأكيد...' : 'تأكيد الكود والدخول'}</span>
                  </button>
                </div>
              </div>
              <button
                type="button"
                disabled={authLoading}
                onClick={() => {
                  setOtpInput('');
                  onResetPhoneAuth();
                }}
                className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer disabled:opacity-60"
              >
                تغيير الرقم أو إعادة الإرسال
              </button>
            </form>
          )}

          {/* Invisible reCAPTCHA mount element for Firebase Phone Auth */}
          <div id={RECAPTCHA_CONTAINER_ID} />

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

          <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3 leading-relaxed">
            ملاحظة تشغيلية: لاستلام رسائل SMS الفعلية يجب تفعيل خيار <strong>Phone</strong> داخل{' '}
            <strong>Firebase Console → Authentication → Sign-in method</strong> (ويمكن إضافة أرقام اختبار مجانية أثناء التطوير).
          </p>
        </section>
      )}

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
                  ? `متصل بـ Cloud Firestore · وظائف حقيقية: ${cloudSyncedStats.jobs} · منتجات حقيقية: ${cloudSyncedStats.products} · طلبات توصيل: ${cloudSyncedStats.deliveries}`
                  : 'أنت تتصفح بيانات تجريبية محفوظة محلياً على جهازك فقط. سجّل الدخول برقم هاتفك لحفظ ملفك ومنشوراتك على Cloud Firestore بشكل حقيقي وآمن.'}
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

        {user && authError && (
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

        {user && (
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              disabled={migratingProfile}
              onClick={onMigrateLocalProfile}
              className="min-h-[42px] px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-4 h-4" />
              <span>{migratingProfile ? 'جاري النقل...' : 'نقل ملفي المحلي إلى Firebase'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDemoFallback}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              {showDemoFallbackInCloud
                ? 'إخفاء بيانات المعاينة المحلية'
                : 'عرض بيانات المعاينة بجانب الحقيقية'}
            </button>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Multi-role switcher */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B2545]">الأدوار المفعلة في حسابك</h2>
              <p className="text-xs text-slate-600 mt-1">
                يمكن للمستخدم الواحد الجمع بين أكثر من دور داخل منصة فرصة.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ALL_ROLES.map((role) => {
                const enabled = activeRoles.includes(role);
                const info = ROLE_LABELS[role];
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => onToggleRole(role)}
                    aria-pressed={enabled}
                    className={`text-right p-3.5 rounded-xl border transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                      enabled
                        ? 'border-[#0EA5E9] bg-sky-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0B2545]">{info.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{info.summary}</p>
                    </div>
                    <CheckCircle2
                      className={`w-5 h-5 shrink-0 mt-0.5 ${enabled ? 'text-[#0284C7]' : 'text-slate-300'}`}
                    />
                  </button>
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
              <li>تم تفعيل تسجيل الدخول برقم الهاتف فقط عبر Firebase Phone Auth (رسالة SMS)، مع ربط قاعدة بيانات Cloud Firestore وقواعد الحماية التي تفصل البيانات الخاصة والسير الذاتية وبيانات التراخيص والفيش الجنائي للمالك والإدارة فقط.</li>
              <li>تخزين الملفات الفعلية (Firebase Storage للصور وملفات PDF والسير الذاتية والرخص) يحتاج تفعيل خدمة Storage يدوياً من لوحة Firebase Console ونشر ملف قواعد Storage.</li>
              <li>المحادثات الفورية، ولوحة الإدارة المستقلة، وبوابة الدفع (20 ج.م للباحث و20 ج.م لكل إعلان وظيفة) غير مفعلة بعد.</li>
            </ul>
            {applications.length > 0 && (
              <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                آخر تقديم وظيفي ({user ? 'محفوظ في Cloud Firestore' : 'محفوظ محلياً'}): {applications[0].jobTitle}.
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
