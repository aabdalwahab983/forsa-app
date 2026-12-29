import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, KeyRound, LogIn, LogOut, Mail, RotateCcw, UserCheck, UserPlus, AlertCircle } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AccountType } from '../contexts/AuthContext';
import type { AppNotification, AppTab, JobApplication, MarketOrder, UserRole } from '../types/forsa';

type AuthScreenMode = 'closed' | 'login' | 'signup' | 'reset';

interface AccountPageProps {
  userName: string; user: User | null; authLoading: boolean; authError: string | null;
  accountType: AccountType | null; cloudConnected: boolean | null; cloudSyncing: boolean;
  cloudSyncedStats: { jobs: number; products: number; deliveries: number };
  onSignInEmail: (email: string, password: string) => void;
  onSignUpEmail: (name: string, email: string, password: string, accountType: AccountType) => void;
  onResetPassword: (email: string) => Promise<boolean>;
  onSignOut: () => void; onClearAuthError: () => void; onRefreshCloud: () => void;
  activeRoles: UserRole[]; notifications: AppNotification[]; applicationsCount: number;
  favoriteJobsCount: number; orders: MarketOrder[]; applications: JobApplication[];
  onToggleRole: (role: UserRole) => void; onMarkAllRead: () => void; onMarkRead: (notifId: string) => void;
  onNavigate: (tab: AppTab, options?: { jobsSubTab?: 'browse' | 'post' | 'profile' | 'saved' }) => void;
  onReplaySplash: () => void;
}

const ROLE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: 'employer', label: 'صاحب عمل' },
  { value: 'job_seeker', label: 'بيدور على عمل' },
  { value: 'seller', label: 'بائع' },
  { value: 'buyer', label: 'مشتري' },
  { value: 'delivery', label: 'مندوب توصيل' },
];

const ROLE_AR: Record<string, string> = { employer: 'صاحب عمل', job_seeker: 'بيدور على عمل', seller: 'بائع', buyer: 'مشتري', delivery: 'مندوب توصيل', courier: 'مندوب توصيل' };

export const AccountPage: React.FC<AccountPageProps> = ({ userName, user, authLoading, authError, accountType, onSignInEmail, onSignUpEmail, onResetPassword, onSignOut, onClearAuthError, activeRoles, notifications, applicationsCount, favoriteJobsCount, orders, applications, onToggleRole, onMarkAllRead, onMarkRead, onNavigate, onReplaySplash }) => {
  const [authMode, setAuthMode] = useState<AuthScreenMode>('closed');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [avatarInput, setAvatarInput] = useState('');
  const [selectedType, setSelectedType] = useState<AccountType>('job_seeker');
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => { if (user) { setAuthMode('closed'); setPasswordInput(''); setResetSent(false); } }, [user]);
  const displayTitle = user ? user.displayName || userName || 'مستخدم فرصة' : 'حسابي في فرصة';
  const openMode = (mode: AuthScreenMode) => { onClearAuthError(); setResetSent(false); setAuthMode(mode); };
  const inputCls = "w-full min-h-[46px] px-4 rounded-xl border border-slate-300 focus:border-[#0EA5E9] focus:outline-none text-sm text-slate-900 bg-slate-50/50";

  if (!user && authMode !== 'closed') {
    return (
      <div className="max-w-lg mx-auto py-4 space-y-5">
        <button type="button" onClick={() => openMode('closed')} className="inline               كلمة السر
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
                  نوع الحساب
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedType('client')}
                    aria-pressed={selectedType === 'client'}
                    className={`min-h-[48px] px-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      selectedType === 'client'
                        ? 'border-[#0EA5E9] bg-sky-50 text-[#0B2545]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 ${selectedType === 'client' ? 'text-[#0284C7]' : 'text-slate-300'}`}
                    />
                    <span>عميل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedType('worker')}
                    aria-pressed={selectedType === 'worker'}
                    className={`min-h-[48px] px-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      selectedType === 'worker'
                        ? 'border-[#16A34A] bg-emerald-50 text-[#0B2545]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 ${selectedType === 'worker' ? 'text-[#16A34A]' : 'text-slate-300'}`}
                    />
                    <span>صنايعي</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[48px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" />
                <span>{authLoading ? 'جاري إنشاء الحساب...' : 'إنشاء حساب جديد'}</span>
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
                    ? ` · ${accountType === 'worker' ? 'صنايعي' : 'عميل'}`
                    : ` · ${activeRoles.length} أدوار مفعلة`}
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
