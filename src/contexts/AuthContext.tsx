import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile, type User } from 'firebase/auth';
import { auth } from '../firebase';

export const ADMIN_EMAIL = 'aabdalwahab983@gmail.com';
export type AccountType = 'employer' | 'job_seeker' | 'seller' | 'buyer' | 'delivery';
export const ROLE_LABELS: Record<AccountType, string> = {
  employer: 'صاحب عمل',
  job_seeker: 'بيدور على عمل',
  seller: 'بائع',
  buyer: 'مشتري',
  delivery: 'مندوب توصيل',
};

export interface UserProfile {
  uid: string; name: string; email: string;
  role: AccountType; avatarUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  isAdmin: boolean; createdAt: number;
}

interface AuthContextValue {
  user: User | null; profile: UserProfile | null;
  authReady: boolean; authLoading: boolean; authError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  signUpWithEmail: (name: string, email: string, password: string, accountType: AccountType, avatarUrl?: string) => Promise<User | null>;
  updateAvatar: (url: string) => void;
  resetPasswordByEmail: (email: string) => Promise<boolean>;
  signOutUser: () => Promise<void>; clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const profileKey = (uid: string) => `forsa_profile_${uid}`;
const usersKey = 'forsa_all_users';

function getProfile(uid: string): UserProfile | null {
  try { return JSON.parse(localStorage.getItem(profileKey(uid)) || 'null'); } catch { return null; }
}
function saveProfile(p: UserProfile) {
  localStorage.setItem(profileKey(p.uid), JSON.stringify(p));
  const all: UserProfile[] = JSON.parse(localStorage.getItem(usersKey) || '[]');
  const i = all.findIndex(x => x.uid === p.uid);
  if (i >= 0) all[i] = p; else all.push(p);
  localStorage.setItem(usersKey, JSON.stringify(all));
}
function mapError(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as any).code) : '';
  if (code === 'auth/email-already-in-use') return 'الإيميل ده مسجل قبل كده. سجل دخول.';
  if (code === 'auth/invalid-credential') return 'الإيميل أو كلمة السر غلط.';
  if (code === 'auth/weak-password') return 'كلمة السر لازم 6 حروف على الأقل.';
  return 'حصل مشكلة. حاول تاني.';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) setProfile(getProfile(u.uid));
      else setProfile(null);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthLoading(true); setAuthError(null);
    try {
      const r = await signInWithEmailAndPassword(auth, email.trim(), password);
      let p = getProfile(r.user.uid);
      if (!p) {
        p = { uid: r.user.uid, name: r.user.displayName || 'مستخدم', email: email.trim().toLowerCase(), role: 'buyer', avatarUrl: '', status: r.user.email?.toLowerCase() === ADMIN_EMAIL ? 'approved' : 'pending', isAdmin: email.trim().toLowerCase() === ADMIN_EMAIL, createdAt: Date.now() };
        saveProfile(p);
      }
      setUser(r.user); setProfile(p);
      if (p.status === 'pending' && !p.isAdmin) setAuthError('حسابك لسه مستني موافقة المدير.');
      if (p.status === 'rejected') setAuthError('تم رفض حسابك من المدير.');
      return r.user;
    } catch (e) { setAuthError(mapError(e)); return null; } finally { setAuthLoading(false); }
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string, accountType: AccountType, avatarUrl = '') => {
    if (name.trim().length < 2) { setAuthError('اكتب اسمك الكامل.'); return null; }
    if (password.length < 6) { setAuthError('كلمة السر 6 حروف على الأقل.'); return null; }
    setAuthLoading(true); setAuthError(null);
    try {
      const r = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(r.user, { displayName: name.trim(), photoURL: avatarUrl || undefined });
      const isAdmin = email.trim().toLowerCase() === ADMIN_EMAIL;
      const p: UserProfile = { uid: r.user.uid, name: name.trim(), email: email.trim().toLowerCase(), role: accountType, avatarUrl, status: isAdmin ? 'approved' : 'pending', isAdmin, createdAt: Date.now() };
      saveProfile(p); setUser(r.user); setProfile(p);
      return r.user;
    } catch (e) { setAuthError(mapError(e)); return null; } finally { setAuthLoading(false); }
  }, []);

  const updateAvatar = useCallback((url: string) => {
    setProfile(prev => {
      if (!prev) return prev;
      const next = { ...prev, avatarUrl: url };
      saveProfile(next);
      return next;
    });
  }, []);

  const resetPasswordByEmail = useCallback(async (email: string) => {
    try { await sendPasswordResetEmail(auth, email.trim()); return true; }
    catch (e) { setAuthError(mapError(e)); return false; }
  }, []);

  const signOutUser = useCallback(async () => { await signOut(auth); setUser(null); setProfile(null); }, []);
  const clearAuthError = useCallback(() => setAuthError(null), []);

  return <AuthContext.Provider value={{ user, profile, authReady, authLoading, authError, signInWithEmail, signUpWithEmail, updateAvatar, resetPasswordByEmail, signOutUser, clearAuthError }}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
