import React, { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Clock, MapPin, Star, Users, X } from 'lucide-react';
import { formatEgp } from '../../lib/format';
import type { JobListing } from '../../types/forsa';

interface JobDetailModalProps {
  job: JobListing | null;
  isFavorite: boolean;
  isApplied: boolean;
  seekerName: string;
  onClose: () => void;
  onToggleFavorite: (jobId: string) => void;
  onApply: (job: JobListing, note: string) => void;
}

export const JobDetailModal: React.FC<JobDetailModalProps> = ({
  job,
  isFavorite,
  isApplied,
  seekerName,
  onClose,
  onToggleFavorite,
  onApply,
}) => {
  const [note, setNote] = useState('');

  useEffect(() => {
    setNote('');
  }, [job?.id]);

  useEffect(() => {
    if (!job) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [job, onClose]);

  if (!job) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isApplied) return;
    onApply(job, note.trim());
    setNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-slate-950/55 backdrop-blur-sm p-0 lg:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-white rounded-t-3xl lg:rounded-3xl flex flex-col overflow-hidden animate-forsa-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lg:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

        <div className="px-6 py-4 border-b border-[#DCE7F5] flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#6B7A90]">
              <span className="font-semibold text-[#0A2463]">{job.employerName}</span>
              {job.employerVerified && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8]" aria-label="صاحب عمل موثق" />
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 tabular-nums">
                <Star className="w-3 h-3 fill-[#FF8A00] text-[#FF8A00]" />
                {job.employerRating.toFixed(1)}
              </span>
            </div>
            <h2 id="job-modal-title" className="mt-1 font-display text-xl font-extrabold text-[#0A2463]">
              {job.title}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(job.id)}
              aria-label={isFavorite ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
              className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                isFavorite ? 'bg-[#DBEAFE] text-[#1D4ED8]' : 'text-[#6B7A90] hover:bg-[#DBEAFE]'
              }`}
            >
              <Bookmark className={`w-5 h-5 ${isFavorite ? 'fill-[#FF8A00] text-[#FF8A00]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق النافذة"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#6B7A90] hover:bg-[#DBEAFE] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-6">
          {/* Mandatory salary highlight */}
          <div className="bg-[#DBEAFE]/70 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs text-[#1E3A8A]/80 block">الراتب المحدد ({job.salaryPeriod})</span>
              <span className="font-display text-2xl font-extrabold text-[#0A2463] tabular-nums">
                {formatEgp(job.salaryEgp)}
              </span>
            </div>
            <div className="text-xs text-[#1E3A8A]/80 text-left">
              <span>{job.jobType}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{job.category}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2.5 text-[#0A2463]">
              <MapPin className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
              <div>
                <span className="block text-xs text-[#6B7A90]">الموقع</span>
                <span className="font-medium">{job.governorate}، {job.city} — {job.district}</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-[#0A2463]">
              <Clock className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
              <div>
                <span className="block text-xs text-[#6B7A90]">ساعات العمل</span>
                <span className="font-medium">{job.workHours}</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-[#0A2463]">
              <Users className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
              <div>
                <span className="block text-xs text-[#6B7A90]">العدد المطلوب</span>
                <span className="font-medium tabular-nums">{job.workersNeeded} موظفين ({job.applicantsCount} متقدم)</span>
              </div>
            </div>
            <div className="text-[#0A2463]">
              <span className="block text-xs text-[#6B7A90]">السن والخبرة</span>
              <span className="font-medium">{job.ageRequirement} · {job.experienceRequired}</span>
            </div>
          </div>

          <div className="border-t border-[#DCE7F5] pt-5">
            <h3 className="font-display text-sm font-bold text-[#0A2463] mb-2">
              تفاصيل الوظيفة والمهام
            </h3>
            <p className="text-sm text-[#6B7A90] leading-relaxed whitespace-pre-line">
              {job.description}
            </p>
          </div>

          {!isApplied ? (
            <form onSubmit={handleSubmit} className="space-y-3 border-t border-[#DCE7F5] pt-5">
              <label htmlFor="apply-note" className="block text-xs font-semibold text-[#0A2463]">
                رسالة سريعة مع ملفك ({seekerName || 'باحث عن عمل'}) — اختياري
              </label>
              <textarea
                id="apply-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="مثال: لدي خبرة سابقة وجاهز للبدء فوراً في طور سيناء..."
                className="w-full rounded-xl border border-[#DCE7F5] bg-white px-3.5 py-2.5 text-sm text-[#0A2463] placeholder:text-[#6B7A90] focus:border-[#2563EB] focus:outline-none"
              />
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  تقديم على الوظيفة الآن
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[46px] px-5 rounded-xl bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#1D4ED8] text-sm font-semibold transition-colors cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-[#DBEAFE] rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[#0A2463]">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span className="text-sm font-semibold">تم إرسال طلبك لهذه الوظيفة بنجاح</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 rounded-xl bg-white text-[#0A2463] text-xs font-semibold hover:bg-[#DBEAFE] cursor-pointer"
              >
                حسناً
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
