import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../firebase';

export type AccountType = 'worker' | 'employer' | 'seller' | 'buyer' | 'delivery' | 'client';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string,
    accountType: AccountType
  ) => Promise<User | null>;
  resetPasswordByEmail: (email: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapEmailAuthErrorToArabic(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'البريد الإلكتروني غير صحيح.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'الإيميل أو كلمة السر غير صحيحة.';
    case 'auth/email-already-in-use':
      return 'هذا البريد الإلكتروني مسجل بالفعل. سجّل الدخول بدلاً من ذلك.';
    case 'auth/weak-password':
      return 'كلمة السر ضعيفة. يجب ألا تقل عن 6 أحرف أو أرقام.';
    case 'auth/too-many-requests':
      return 'تمت محاولات كثيرة مؤقتاً. انتظر قليلاً ثم أعد المحاولة.';
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول بالإيميل وكلمة السر غير مفعّل في Firebase Console. فعّل خيار Email/Password من Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بالإنترنت. تأكد من الاتصال ثم أعد المحاولة.';
    default:
      return 'تعذر إتمام العملية الآن. يرجى المحاولة مرة أخرى.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<User | null> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        setAuthError('أدخل البريد الإلكتروني وكلمة السر.');
        return null;
      }

      setAuthLoading(true);
      setAuthError(null);
      try {
        const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
        setUser(result.user);
        return result.user;
      } catch (err) {
        setAuthError(mapEmailAuthErrorToArabic(err));
        return null;
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      _accountType: AccountType
    ): Promise<User | null> => {
      const cleanName = name.trim();
      const cleanEmail = email.trim();
      if (cleanName.length < 2) {
        setAuthError('أدخل اسمك الكامل (حرفين على الأقل).');
        return null;
      }
      if (!cleanEmail) {
        setAuthError('أدخل البريد الإلكتروني.');
        return null;
      }
      if (password.length < 6) {
        setAuthError('كلمة السر يجب ألا تقل عن 6 أحرف أو أرقام.');
        return null;
      }

      setAuthLoading(true);
      setAuthError(null);
      try {
        const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(result.user, { displayName: cleanName });
        setUser(result.user);
        return result.user;
      } catch (err) {
        setAuthError(mapEmailAuthErrorToArabic(err));
        return null;
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const resetPasswordByEmail = useCallback(async (email: string): Promise<boolean> => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError('أدخل بريدك الإلكتروني أولاً لإرسال رابط استعادة كلمة السر.');
      return false;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return true;
    } catch (err) {
      setAuthError(mapEmailAuthErrorToArabic(err));
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setUser(null);
    } catch {
      setAuthError('حدث خطأ أثناء تسجيل الخروج. حاول مرة أخرى.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        authLoading,
        authError,
        signInWithEmail,
        signUpWithEmail,
        resetPasswordByEmail,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
