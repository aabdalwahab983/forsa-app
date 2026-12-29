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
  onSignOut: () => void; onClearAuthError: () => void; on
export const AccountPage: React.FC<AccountPageProps> = ({ userName, user, authLoading, authError, accountType, onSignInEmail, onSignUpEmail, onResetPassword, onSignOut, onClearAuthError, activeRoles, applicationsCount, favoriteJobsCount, orders, onNavigate, onReplaySplash }) => {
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
        <button type="button" onClick={() => openMode('closed')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545]"><ArrowRight className="w-4 h-4" /><span>رجوع إلى حسابي</span></button>
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm">
          <h1 className="font-display text-xl font-extrabold text-[#0B2545]">{authMode === 'signup' ? 'إنشاء حساب جديد' : authMode === 'reset' ? 'نسيت كلمة السر' : 'تسجيل الدخول'}</h1>
          {authMode === 'login' && (
            <form onSubmit={(e) => { e.preventDefault(); onSignInEmail(emailInput, passwordInput); }} className="space-y-4">
              <input type="email" required value={emailInput} onChange={(e) => setEmailInput(e.target.value)} placeholder="الإيميل" className={inputCls} />
              <input type="password" required value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="كلمة السر" className={inputCls} />
              <button type="submit" disabled={authLoading} className="w-full min-h-[48px] rounded-xl bg-[#0B2545] text-white text-sm font-bold">{authLoading ? 'جاري الدخول...' : 'تسجيل الدخول'}</button>
              <div className="flex justify-between text-xs"><button type="button" onClick={() => openMode('reset')} className="font-semibold text-[#0284C7]">نسيت كلمة السر؟</button><button type="button" onClick={() => openMode('signup')} className="font-semibold text-[#15803D]">إنشاء حساب جديد</button></div>
            </form>
          )}
          {authMode === 'signup' && (
            <form onSubmit={(e) => { e.preventDefault(); onSignUpEmail(nameInput, emailInput, passwordInput, selectedType); }} className="space-y-4">
              <input type="text" required value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="اكتب اسمك الكامل" className={inputCls} />
              <input type="email" required value={emailInput} onChange={(e) => setEmailInput(e.target.value)} placeholder="الإيميل" className={inputCls} />
              <input type="password" required minLength={6} value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="كلمة السر - 6 أحرف على الأقل" className={inputCls} />
              <input type="url" value={avatarInput} onChange={(e) => setAvatarInput(e.target.value)} placeholder="رابط صورة البروفايل (اختياري)" className={inputCls} />
              <div><span className="block text-xs font-semibold text-slate-700 mb-2">نوع الحساب - اختار واحد وثابت</span>
                <div className="grid grid-cols-2 gap-3">
                  {ROLE_OPTIONS.map((r) => (
                    <button key={r.value} type="button" onClick={() => setSelectedType(r.value)} className={`min-h-[48px] px-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 ${selectedType === r.value ? 'border-[#0EA5E9] bg-sky-50 text-[#0B2545]' : 'border-slate-200 bg-white text-slate-600'}`}>
                      <CheckCircle2 className={`w-4 h-4 ${selectedType === r.value ? 'text-[#0284C7]' : 'text-slate-300'}`} /><span>{r.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" disabled={authLoading} className="w-full min-h-[48px] rounded-xl bg-[#16A34A] text-white text-sm font-bold">{authLoading ? 'جاري إنشاء الحساب...' : 'إنشاء حساب جديد'}</button>
              <p className="text-center text-xs text-slate-600">بعد التسجيل حسابك هيستنى موافقة المدير.</p>
              <p className="text-center text-xs"><button type="button" onClick={() => openMode('login')} className="font-bold text-[#0284C7]">عندك حساب؟ سجل دخول</button></p>
            </form>
          )}
          {authMode === 'reset' && (
            <form onSubmit={async (e) => { e.preventDefault(); const ok = await onResetPassword(emailInput); if (ok) setResetSent(true); }} className="space-y-4">
              <input type="email" required value={emailInput} onChange={(e) => setEmailInput(e.target.value)} placeholder="الإيميل المسجل" className={inputCls} />
              <button type="submit" disabled={authLoading} className="w-full min-h-[48px] rounded-xl bg-[#0B2545] text-white text-sm font-bold">إرسال رابط إعادة التعيين</button>
              {resetSent && <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 font-semibold">تم إرسال الرابط لبريدك.</div>}
              <p className="text-center text-xs"><button type="button" onClick={() => openMode('login')} className="font-bold text-[#0284C7]">رجوع للدخول</button></p>
            </form>
          )}
          {authError && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex gap-2 text-xs text-rose-800"><AlertCircle className="w-4 h-4 shrink-0" /><span className="font-semibold">{authError}</span><button type="button" onClick={onClearAuthError} className="font-bold underline ml-auto">إغلاق</button></div>}
        </section>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0B2545] text-white flex items-center justify-center overflow-hidden shrink-0">{user?.photoURL ? <img src={user.photoURL} alt="" className="w-full h-full object-cover" /> : <UserCheck className="w-7 h-7" />}</div>
          <div><h1 className="font-display text-2xl font-extrabold text-[#0B2545]">{displayTitle}</h1><p className="text-xs text-slate-500 mt-0.5">{user ? <>{user.email} {accountType ? ` · ${ROLE_AR[accountType] || accountType}` : ` · ${activeRoles.length} أدوار مفعلة`}</> : 'سجّل الدخول لإدارة حسابك'}</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          {user ? <button type="button" onClick={onSignOut} className="min-h-[42px] px-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center gap-2"><LogOut className="w-4 h-4" /><span>تسجيل خروج</span></button> : <><button type="button" onClick={() => openMode('login')} className="min-h-[42px] px-4 rounded-xl bg-[#0B2545] text-white text-xs font-semibold inline-flex items-center gap-2"><LogIn className="w-4 h-4" /><span>تسجيل الدخول</span></button><button type="button" onClick={() => openMode('signup')} className="min-h-[42px] px-4 rounded-xl bg-[#16A34A] text-white text-xs font-semibold inline-flex items-center gap-2"><UserPlus className="w-4 h-4" /><span>إنشاء حساب</span></button></>}
          <button type="button" onClick={onReplaySplash} className="min-h-[42px] px-4 rounded-xl bg-slate-100 text-xs font-semibold inline-flex items-center gap-2"><RotateCcw className="w-4 h-4" /><span>شاشة البداية</span></button>
        </div>
      </section>
      {user && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-[#0B2545]">حسابي</h2>
          <div className="grid grid-cols-3 gap-3 text-center text-xs"><div className="bg-slate-50 rounded-xl p-3"><div className="font-extrabold text-lg">{applicationsCount}</div><div>طلباتي</div></div><div className="bg-slate-50 rounded-xl p-3"><div className="font-extrabold text-lg">{favoriteJobsCount}</div><div>المفضلة</div></div><div className="bg-slate-50 rounded-xl p-3"><div className="font-extrabold text-lg">{orders.length}</div><div>طلبات السوق</div></div></div>
          <button type="button" onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })} className="w-full min-h-[44px] rounded-xl bg-[#0B2545] text-white text-sm font-bold">تصفح الوظائف</button>
        </section>
      )}
      {!user && <section className="bg-white rounded-2xl border border-slate-200 p-5 text-sm text-slate-600">سجّل الدخول بالإيميل لإدارة حسابك ونشر الوظائف والمنتجات.</section>}
    </div>
  );
};
