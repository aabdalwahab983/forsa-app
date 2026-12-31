import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Headphones,
  Loader2,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { ADMIN_EMAIL, SUPPORT_WHATSAPP_NUMBER } from '../data/constants';
import { fetchMySupportMessages, submitSupportMessage } from '../services/forsaFirestore';
import type { SupportMessageRecord } from '../types/forsa';

interface SupportPageProps {
  user: User | null;
  userName: string;
  userPhone?: string;
  onBack: () => void;
  onRequireSignIn: () => void;
  onToast: (text: string, tone?: 'success' | 'info') => void;
}

const STATUS_LABELS: Record<SupportMessageRecord['status'], { label: string; cls: string }> = {
  open: { label: 'تم الإرسال', cls: 'bg-[#DBEAFE] text-[#1D4ED8]' },
  replied: { label: 'تم الرد', cls: 'bg-[#DBEAFE] text-[#0A2463]' },
  closed: { label: 'مغلقة', cls: 'bg-[#DBEAFE] text-[#6B7A90]' },
};

function buildSupportWhatsAppUrl(name: string, subject: string): string {
  const digits = SUPPORT_WHATSAPP_NUMBER.replace(/[^\d]/g, '');
  const parts = ['مرحبا، ما هي المساعدة التي تحتاجها'];
  if (name.trim()) parts.push(`الاسم: ${name.trim()}`);
  if (subject.trim()) parts.push(`الموضوع: ${subject.trim()}`);
  const encoded = encodeURIComponent(parts.join('\n'));
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export const SupportPage: React.FC<SupportPageProps> = ({
  user,
  userName,
  userPhone = '',
  onBack,
  onRequireSignIn,
  onToast,
}) => {
  const [messages, setMessages] = useState<SupportMessageRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const [subject, setSubject] = useState('');
  const [contactPhone, setContactPhone] = useState(userPhone);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (userPhone && !contactPhone) {
      setContactPhone(userPhone);
    }
  }, [userPhone, contactPhone]);

  const loadMyMessages = useCallback(async () => {
    if (!user) {
      setMessages([]);
      return;
    }
    setLoading(true);
    try {
      const items = await fetchMySupportMessages(user.uid);
      setMessages(items);
    } catch {
      // Keep page calm if initial fetch fails.
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadMyMessages();
  }, [loadMyMessages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!user) {
      onRequireSignIn();
      return;
    }
    if (subject.trim().length < 3) {
      setFormError('اكتب عنواناً واضحاً للرسالة (3 أحرف على الأقل).');
      return;
    }
    if (message.trim().length < 5) {
      setFormError('اكتب تفاصيل مشكلتك أو سؤالك (5 أحرف على الأقل).');
      return;
    }
    setSubmitting(true);
    try {
      const saved = await submitSupportMessage(user, {
        fullName: userName || user.displayName || 'مستخدم فرصة',
        contactPhone: contactPhone.trim() || undefined,
        subject: subject.trim(),
        message: message.trim(),
      });
      setMessages((prev) => [saved, ...prev]);
      setSubject('');
      setMessage('');
      onToast('تم إرسال رسالتك لفريق الدعم وحفظها بنجاح');
    } catch (err) {
      const msg =
        err instanceof Error && /[\u0600-\u06FF]/.test(err.message)
          ? err.message
          : 'تعذر إرسال الرسالة الآن. حاول مرة أخرى.';
      setFormError(msg);
      onToast(msg, 'info');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = buildSupportWhatsAppUrl(
    userName || user?.displayName || '',
    subject
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-forsa-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2463] hover:text-[#1D4ED8] cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>رجوع</span>
      </button>

      <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A2463]">
            <Headphones className="w-4 h-4" />
            <span>مساعدة مباشرة</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A2463]">
            فريق دعم تطبيق فرصة
          </h1>
          <p className="text-sm text-[#6B7A90] leading-relaxed">
            لو واجهتك أي مشكلة أو محتاج مساعدة في حسابك، تواصل معنا مباشرة عبر واتساب أو ابعتلنا رسالة وهنرد عليك.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-6 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            <span>تواصل مع الدعم عبر واتساب</span>
          </a>
          <a
            href={`mailto:${ADMIN_EMAIL}`}
            className="min-h-[46px] px-5 rounded-xl bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#0A2463] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Mail className="w-4 h-4" />
            <span dir="ltr">{ADMIN_EMAIL}</span>
          </a>
        </div>
        {!SUPPORT_WHATSAPP_NUMBER && (
          <p className="text-xs text-[#6B7A90]">
            ملاحظة: يمكن لإدارة التطبيق إضافة رقم واتساب الدعم الرسمي في الإعدادات ليفتح المحادثة مباشرة.
          </p>
        )}
      </section>

      <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#0A2463]">
          إرسال رسالة لفريق الدعم
        </h2>

        {user ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="support-subject"
                  className="block text-xs font-semibold text-[#0A2463] mb-1.5"
                >
                  عنوان الرسالة *
                </label>
                <input
                  id="support-subject"
                  type="text"
                  maxLength={150}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="مثال: استفسار عن الحساب أو إعلان"
                  className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] focus:bg-white px-3.5 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label
                  htmlFor="support-phone"
                  className="block text-xs font-semibold text-[#0A2463] mb-1.5"
                >
                  رقم هاتف للتواصل (اختياري)
                </label>
                <input
                  id="support-phone"
                  type="tel"
                  maxLength={25}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="01012345678"
                  dir="ltr"
                  className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] focus:bg-white px-3.5 text-sm text-[#0A2463] text-right focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="support-message"
                className="block text-xs font-semibold text-[#0A2463] mb-1.5"
              >
                تفاصيل الرسالة *
              </label>
              <textarea
                id="support-message"
                rows={4}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="اكتب مشكلتك أو طلبك بالتفصيل..."
                className="w-full rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] focus:bg-white p-3.5 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            {formError && (
              <div
                className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-center gap-2 text-xs text-rose-700"
                role="alert"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-6 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{submitting ? 'جاري الإرسال...' : 'إرسال الرسالة'}</span>
            </button>
          </form>
        ) : (
          <div className="rounded-xl bg-[#DBEAFE] border border-[#BFDBFE] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#0A2463]">
              يمكنك التواصل مباشرة عبر واتساب في الأعلى، أو تسجيل الدخول لإرسال رسالة محفوظة ومتابعتها.
            </p>
            <button
              type="button"
              onClick={onRequireSignIn}
              className="min-h-[40px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              تسجيل الدخول
            </button>
          </div>
        )}
      </section>

      {user && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#0A2463] px-1">
            رسائلك السابقة ({messages.length})
          </h2>

          {loading ? (
            <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-6 flex items-center justify-center gap-2 text-sm text-[#6B7A90]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري تحميل رسائلك...</span>
            </div>
          ) : messages.length > 0 ? (
            <div className="space-y-3">
              {messages.map((item) => {
                const st = STATUS_LABELS[item.status];
                return (
                  <article
                    key={item.id}
                    className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#0A2463]">
                        {item.subject}
                      </h3>
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="text-sm text-[#0A2463] leading-relaxed whitespace-pre-line break-words">
                      {item.message}
                    </p>
                    <p className="text-xs text-[#6B7A90]">{item.createdAt}</p>
                    {item.adminReply && (
                      <div className="mt-2 rounded-xl bg-[#DBEAFE] border border-[#BFDBFE] p-3 text-xs text-[#1E3A8A]">
                        <strong className="block mb-1">رد فريق الدعم:</strong>
                        <p className="leading-relaxed whitespace-pre-line">{item.adminReply}</p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-6 text-center text-sm text-[#6B7A90]">
              لم ترسل أي رسائل لفريق الدعم بعد.
            </div>
          )}
        </section>
      )}
    </div>
  );
};
