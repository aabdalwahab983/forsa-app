import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import { auth } from '../firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  otpSent: boolean;
  pendingPhone: string | null;
  sendPhoneOtp: (phoneInput: string, recaptchaContainerId: string) => Promise<boolean>;
  verifyPhoneOtp: (code: string) => Promise<User | null>;
  resetPhoneAuth: () => void;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function formatPhoneToE164(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (!cleaned) return null;

  // Already international E.164 (e.g. +201012345678)
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return cleaned;
  }
  // Double-zero prefix (e.g. 00201012345678)
  if (/^00[1-9]\d{7,14}$/.test(cleaned)) {
    return `+${cleaned.slice(2)}`;
  }
  // Egyptian mobile with leading zero (e.g. 01012345678)
  if (/^01[0125]\d{8}$/.test(cleaned)) {
    return `+2${cleaned}`;
  }
  // Egyptian mobile without leading zero (e.g. 1012345678)
  if (/^1[0125]\d{8}$/.test(cleaned)) {
    return `+20${cleaned}`;
  }
  return null;
}

function mapPhoneAuthErrorToArabic(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-phone-number':
      return 'رقم الهاتف غير صحيح. أدخل رقماً مصرياً مثل 01012345678 أو بصيغة دولية +201012345678.';
    case 'auth/invalid-verification-code':
      return 'كود التحقق غير صحيح. تأكد من إدخال الأرقام الستة كما وصلتك في رسالة SMS.';
    case 'auth/code-expired':
      return 'انتهت صلاحية كود التحقق. اضغط "تغيير الرقم أو إعادة الإرسال" لطلب كود جديد.';
    case 'auth/missing-verification-code':
      return 'يرجى إدخال كود التحقق المكون من 6 أرقام.';
    case 'auth/too-many-requests':
      return 'تم إرسال محاولات كثيرة مؤقتاً. انتظر قليلاً ثم أعد المحاولة.';
    case 'auth/quota-exceeded':
      return 'تم تجاوز حصة رسائل SMS اليومية في مشروع Firebase مؤقتاً.';
    case 'auth/billing-not-enabled':
      return 'إرسال رسائل SMS الحقيقية يتطلب تفعيل خطة Blaze في Firebase (أو إضافة أرقام اختبار داخل لوحة Authentication).';
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول برقم الهاتف غير مفعّل بعد في Firebase Console. فعّل خيار Phone من Authentication → Sign-in method.';
    case 'auth/captcha-check-failed':
      return 'فشل التحقق الأمني (reCAPTCHA). تأكد من إضافة النطاق في Authorized domains وأعد المحاولة.';
    case 'auth/unauthorized-domain':
      return 'هذا النطاق غير مصرح له بعد في إعدادات Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بالإنترنت. تأكد من الاتصال ثم أعد المحاولة.';
    default:
      return 'تعذر إتمام التحقق برقم الهاتف حالياً. يرجى المحاولة مرة أخرى.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [pendingPhone, setPendingPhone] = useState<string | null>(null);

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const confirmationRef = useRef<ConfirmationResult | null>(null);

  const clearRecaptcha = useCallback(() => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore DOM teardown race
      }
      recaptchaRef.current = null;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => {
      unsubscribe();
      clearRecaptcha();
    };
  }, [clearRecaptcha]);

  const sendPhoneOtp = useCallback(
    async (phoneInput: string, recaptchaContainerId: string): Promise<boolean> => {
      const e164Phone = formatPhoneToE164(phoneInput);
      if (!e164Phone) {
        setAuthError('أدخل رقم هاتف مصري صحيح مكون من 11 رقماً (مثال: 01012345678).');
        return false;
      }

      const container = document.getElementById(recaptchaContainerId);
      if (!container) {
        setAuthError('تعذر تجهيز أداة التحقق الأمني. أعد تحميل الصفحة وحاول مرة أخرى.');
        return false;
      }

      setAuthLoading(true);
      setAuthError(null);
      try {
        clearRecaptcha();
        container.innerHTML = '';
        const verifier = new RecaptchaVerifier(auth, container, {
          size: 'invisible',
        });
        recaptchaRef.current = verifier;

        const confirmation = await signInWithPhoneNumber(auth, e164Phone, verifier);
        confirmationRef.current = confirmation;
        setPendingPhone(e164Phone);
        setOtpSent(true);
        return true;
      } catch (err) {
        clearRecaptcha();
        setAuthError(mapPhoneAuthErrorToArabic(err));
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [clearRecaptcha]
  );

  const verifyPhoneOtp = useCallback(
    async (code: string): Promise<User | null> => {
      const cleanCode = code.replace(/\D/g, '');
      if (cleanCode.length !== 6) {
        setAuthError('أدخل كود التحقق المكون من 6 أرقام بالضبط.');
        return null;
      }
      if (!confirmationRef.current) {
        setAuthError('انتهت جلسة التحقق. اطلب كود SMS جديد أولاً.');
        setOtpSent(false);
        return null;
      }

      setAuthLoading(true);
      setAuthError(null);
      try {
        const result = await confirmationRef.current.confirm(cleanCode);
        setUser(result.user);
        confirmationRef.current = null;
        clearRecaptcha();
        setOtpSent(false);
        setPendingPhone(null);
        return result.user;
      } catch (err) {
        setAuthError(mapPhoneAuthErrorToArabic(err));
        return null;
      } finally {
        setAuthLoading(false);
      }
    },
    [clearRecaptcha]
  );

  const resetPhoneAuth = useCallback(() => {
    confirmationRef.current = null;
    clearRecaptcha();
    setOtpSent(false);
    setPendingPhone(null);
    setAuthError(null);
  }, [clearRecaptcha]);

  const signOutUser = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setUser(null);
      confirmationRef.current = null;
      clearRecaptcha();
      setOtpSent(false);
      setPendingPhone(null);
    } catch {
      setAuthError('حدث خطأ أثناء تسجيل الخروج. حاول مرة أخرى.');
    } finally {
      setAuthLoading(false);
    }
  }, [clearRecaptcha]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        authLoading,
        authError,
        otpSent,
        pendingPhone,
        sendPhoneOtp,
        verifyPhoneOtp,
        resetPhoneAuth,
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
