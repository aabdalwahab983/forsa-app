import React from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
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

interface AccountPageProps {
  userName: string;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  cloudConnected: boolean | null;
  cloudSyncing: boolean;
  cloudSyncedStats: {
    jobs: number;
    products: number;
    deliveries: number;
  };
  onSignInGoogle: () => void;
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
  cloudConnected,
  cloudSyncing,
  cloudSyncedStats,
  onSignInGoogle,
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
  const displayTitle = user ? user.displayName || userName : userName;

  return (
    <div className="space-y-6 animate-forsa-fade-up">
      {/* Account Hero */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={displayTitle}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-[#0B2545] text-white flex items-center justify-center shrink-0">
              <UserCheck className="w-7 h-7" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-extrabold text-[#0B2545] truncate">
              {displayTitle}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {user
                ? `${user.email ?? 'حساب Google'} · ${user.emailVerified ? 'بريد موثّق' : 'بانتظار توثيق البريد'}`
                : `معاينة محلية · ${activeRoles.length} أدوار مفعلة`}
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
              <span>تسجيل الخروج</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignInGoogle}
              className="min-h-[42px] px-4 rounded-xl bg-[#0B2545] hover:bg-[#133b6e] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{authLoading ? 'جاري الدخول...' : 'الدخول بحساب Google'}</span>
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
                  ? `متصل بحسابك الحقيقي على Cloud Firestore · وظائف حقيقية: ${cloudSyncedStats.jobs} · منتجات حقيقية: ${cloudSyncedStats.products} · طلبات توصيل: ${cloudSyncedStats.deliveries}`
                  : 'أنت تتصفح بيانات تجريبية محفوظة محلياً على جهازك فقط. سجّل الدخول بحساب Google لحفظ ملفك ومنشوراتك على Cloud Firestore بشكل حقيقي وآمن.'}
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
              <li>تم تفعيل تسجيل الدخول بحساب Google وربط قاعدة بيانات Cloud Firestore مع نشر قواعد حماية صارمة تفصل البيانات الخاصة والسير الذاتية وبيانات التراخيص والفيش الجنائي للمالك والإدارة فقط.</li>
              <li>تخزين الملفات الفعلية (Firebase Storage للصور وملفات PDF والسير الذاتية والرخص) يحتاج تفعيل خدمة Storage يدوياً من لوحة Firebase Console وإضافة قواعد حماية الملفات قبل تفعيل الرفع الحقيقي.</li>
              <li>التوثيق برقم الهاتف (OTP)، والمحادثات الفورية، ولوحة الإدارة المستقلة، وبوابة الدفع (20 ج.م للباحث و20 ج.م لكل إعلان وظيفة) غير مفعلة بعد.</li>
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
