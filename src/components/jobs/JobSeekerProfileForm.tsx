import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Plus, UserCheck, X } from 'lucide-react';
import {
  GOVERNORATES,
  PLATFORM_FEES,
  SOUTH_SINAI_CITY_OPTIONS,
  WORKER_JOB_TYPES,
} from '../../data/constants';
import { formatEgp } from '../../lib/format';
import type { JobSeekerProfile } from '../../types/forsa';

interface JobSeekerProfileFormProps {
  profile: JobSeekerProfile;
  onSaveProfile: (next: JobSeekerProfile) => void;
}

export const JobSeekerProfileForm: React.FC<JobSeekerProfileFormProps> = ({
  profile,
  onSaveProfile,
}) => {
  const [draft, setDraft] = useState<JobSeekerProfile>(profile);
  const [newSkill, setNewSkill] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const cvFileName = draft.cvFileName ?? null;

  const skillsList = useMemo(
    () =>
      draft.skills
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean),
    [draft.skills]
  );

  const completeness = useMemo(() => {
    const cleanPhone = draft.phone.replace(/[\s-]/g, '');
    const checks = [
      draft.fullName.trim().length > 2,
      /^01[0125]\d{8}$/.test(cleanPhone),
      draft.city.trim().length > 1,
      draft.profession.trim().length > 2,
      skillsList.length > 0,
      draft.experience.trim().length > 3,
      draft.qualification.trim().length > 2,
      draft.cvSummary.trim().length > 10 || Boolean(cvFileName),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [draft, skillsList.length, cvFileName]);

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (skillsList.includes(trimmed)) {
      setNewSkill('');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      skills: [...skillsList, trimmed].join('، '),
    }));
    setNewSkill('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setDraft((prev) => ({
      ...prev,
      skills: skillsList.filter((s) => s !== skillToRemove).join('، '),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = draft.phone.replace(/[\s-]/g, '');
    if (draft.fullName.trim().length < 3) {
      setError('يرجى إدخال الاسم الكامل (3 أحرف على الأقل).');
      document.getElementById('seeker-name')?.focus();
      return;
    }
    if (!/^01[0125]\d{8}$/.test(cleanPhone)) {
      setError('يرجى إدخال رقم هاتف مصري صحيح مكون من 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015.');
      document.getElementById('seeker-phone')?.focus();
      return;
    }
    if (draft.profession.trim().length < 2) {
      setError('يرجى تحديد المهنة أو المسمى الوظيفي المستهدف.');
      document.getElementById('seeker-profession')?.focus();
      return;
    }
    setError('');
    onSaveProfile({
      ...draft,
      fullName: draft.fullName.trim(),
      phone: cleanPhone,
      city: draft.city.trim(),
      district: draft.district.trim(),
      profession: draft.profession.trim(),
      qualification: draft.qualification.trim(),
      experience: draft.experience.trim(),
      cvSummary: draft.cvSummary.trim(),
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6"
        noValidate
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B2545]">
              ملف الباحث عن عمل والسيرة الذاتية
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              أكمل بياناتك ومهاراتك لتتمكن من التقديم على الوظائف مباشرة. الصورة الشخصية اختيارية.
            </p>
          </div>
          <div className="text-xs text-slate-600 sm:text-left">
            <span className="block">رسوم الباحث (مرة واحدة)</span>
            <strong className="font-display text-sm text-[#0B2545] tabular-nums">
              {formatEgp(PLATFORM_FEES.jobSeekerOneTimeFeeEgp)}
            </strong>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="seeker-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              الاسم الكامل <span className="text-red-600">*</span>
            </label>
            <input
              id="seeker-name"
              type="text"
              value={draft.fullName}
              onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          <div>
            <label htmlFor="seeker-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
              رقم الهاتف <span className="text-red-600">*</span>
            </label>
            <input
              id="seeker-phone"
              type="tel"
              dir="ltr"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              placeholder="01012345678"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-right tabular-nums text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          <div>
            <label htmlFor="seeker-gov" className="block text-xs font-semibold text-slate-700 mb-1.5">
              المحافظة
            </label>
            <select
              id="seeker-gov"
              value={draft.governorate}
              onChange={(e) => setDraft({ ...draft, governorate: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            >
              {GOVERNORATES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="seeker-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
              المدينة
            </label>
            <select
              id="seeker-city"
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            >
              {SOUTH_SINAI_CITY_OPTIONS.map((cityOpt) => (
                <option key={cityOpt.value} value={cityOpt.value}>
                  {cityOpt.label}
                </option>
              ))}
              {!SOUTH_SINAI_CITY_OPTIONS.some((c) => c.value === draft.city) && draft.city && (
                <option value={draft.city}>{draft.city}</option>
              )}
            </select>
          </div>

          <div>
            <label htmlFor="seeker-job-specialty" className="block text-xs font-semibold text-slate-700 mb-1.5">
              نوع الوظيفة المطلوبة (لوظائف قريبة منك)
            </label>
            <select
              id="seeker-job-specialty"
              value={draft.jobSpecialty || WORKER_JOB_TYPES[0]}
              onChange={(e) => setDraft({ ...draft, jobSpecialty: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            >
              {WORKER_JOB_TYPES.map((jt) => (
                <option key={jt} value={jt}>
                  {jt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="seeker-district" className="block text-xs font-semibold text-slate-700 mb-1.5">
              المنطقة / الحي
            </label>
            <input
              id="seeker-district"
              type="text"
              value={draft.district}
              onChange={(e) => setDraft({ ...draft, district: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          <div>
            <label htmlFor="seeker-profession" className="block text-xs font-semibold text-slate-700 mb-1.5">
              المهنة / المجال المستهدف <span className="text-red-600">*</span>
            </label>
            <input
              id="seeker-profession"
              type="text"
              value={draft.profession}
              onChange={(e) => setDraft({ ...draft, profession: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          <div>
            <label htmlFor="seeker-qual" className="block text-xs font-semibold text-slate-700 mb-1.5">
              المؤهل الدراسي
            </label>
            <input
              id="seeker-qual"
              type="text"
              value={draft.qualification}
              onChange={(e) => setDraft({ ...draft, qualification: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          <div>
            <label htmlFor="seeker-exp" className="block text-xs font-semibold text-slate-700 mb-1.5">
              الخبرات السابقة
            </label>
            <input
              id="seeker-exp"
              type="text"
              value={draft.experience}
              onChange={(e) => setDraft({ ...draft, experience: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          {/* Interactive skills editor */}
          <div className="md:col-span-2 space-y-2.5">
            <label htmlFor="seeker-skill-input" className="block text-xs font-semibold text-slate-700">
              المهارات المهنية
            </label>
            <div className="flex gap-2">
              <input
                id="seeker-skill-input"
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="أضف مهارة مثل: خدمة عملاء، Excel، قيادة..."
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="min-h-[44px] px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284C7] text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة</span>
              </button>
            </div>
            {skillsList.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {skillsList.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
                    title="اضغط لإزالة المهارة"
                  >
                    <span>{skill}</span>
                    <X className="w-3 h-3 text-slate-500" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="seeker-cv" className="block text-xs font-semibold text-slate-700 mb-1.5">
              ملخص السيرة الذاتية
            </label>
            <textarea
              id="seeker-cv"
              rows={4}
              value={draft.cvSummary}
              onChange={(e) => setDraft({ ...draft, cvSummary: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 focus:outline-none focus:border-[#0EA5E9]"
            />
          </div>

          {/* Local CV attachment preview (explicitly honest about Phase 2 storage) */}
          <div className="md:col-span-2 rounded-2xl bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-[#0284C7] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#0B2545]">
                  {cvFileName ? `تم اختيار الملف: ${cvFileName}` : 'إرفاق ملف السيرة الذاتية (PDF / Word — اختياري)'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  يُحفظ اسم الملف في بياناتك الخاصة داخل Firebase؛ رفع الملف نفسه يُفعّل عند تفعيل Firebase Storage.
                </p>
              </div>
            </div>
            <label className="min-h-[40px] px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center justify-center shrink-0 cursor-pointer">
              <span>اختيار ملف</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setDraft((prev) => ({
                    ...prev,
                    cvFileName: file ? file.name : undefined,
                  }));
                }}
              />
            </label>
          </div>

          <label className="md:col-span-2 flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.hasOptionalPhoto}
              onChange={(e) => setDraft({ ...draft, hasOptionalPhoto: e.target.checked })}
              className="w-4 h-4 rounded accent-[#0284C7]"
            />
            <span>تفعيل عرض الصورة الشخصية الاختيارية في ملفي المهني عند إضافتها</span>
          </label>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            className="min-h-[46px] px-7 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            حفظ ملف الباحث عن عمل
          </button>
        </div>
      </form>

      {/* Live CV Preview Card */}
      <aside className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-500">معاينة بطاقة الباحث</span>
          <span className="font-display text-sm font-extrabold text-[#0284C7] tabular-nums">
            اكتمال {completeness}%
          </span>
        </div>

        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-[#16A34A] rounded-full transition-all duration-300"
            style={{ width: `${completeness}%` }}
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#0B2545] text-white flex items-center justify-center shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[#0B2545] truncate">
              {draft.fullName || 'الاسم الكامل'}
            </h3>
            <p className="text-xs text-slate-600 truncate">
              {draft.profession || 'المهنة المستهدفة'}
            </p>
          </div>
        </div>

        <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
          <p><strong className="text-slate-800">الموقع:</strong> {draft.governorate} · {draft.city}{draft.district ? ` — ${draft.district}` : ''}</p>
          <p><strong className="text-slate-800">المؤهل:</strong> {draft.qualification || 'لم يُحدد'}</p>
          <p><strong className="text-slate-800">الخبرة:</strong> {draft.experience || 'لم تُحدد'}</p>
          {skillsList.length > 0 && (
            <p>
              <strong className="text-slate-800">المهارات:</strong>{' '}
              {skillsList.join(' · ')}
            </p>
          )}
        </div>

        {draft.cvSummary && (
          <p className="text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
            {draft.cvSummary}
          </p>
        )}

        <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
          تُحفظ التعديلات بشكل خاص وآمن داخل حسابك على Firebase.
        </p>
      </aside>
    </div>
  );
};
