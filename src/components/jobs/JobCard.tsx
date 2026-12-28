import React from 'react';
import { Bookmark, CheckCircle2, Star } from 'lucide-react';
import { formatEgp } from '../../lib/format';
import type { JobListing } from '../../types/forsa';

interface JobCardProps {
  job: JobListing;
  isFavorite: boolean;
  isApplied: boolean;
  onToggleFavorite: (jobId: string) => void;
  onOpenDetails: (job: JobListing) => void;
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  isFavorite,
  isApplied,
  onToggleFavorite,
  onOpenDetails,
}) => {
  return (
    <article className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-sky-300 transition-colors flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="truncate font-medium text-slate-700">{job.employerName}</span>
              {job.employerVerified && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0284C7] shrink-0" aria-label="صاحب عمل موثق" />
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 tabular-nums text-slate-600 shrink-0">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {job.employerRating.toFixed(1)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenDetails(job)}
              className="mt-1.5 text-right block w-full font-display text-lg font-bold text-[#0B2545] hover:text-[#0284C7] transition-colors leading-snug cursor-pointer"
            >
              {job.title}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(job.id)}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
            aria-pressed={isFavorite}
            className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isFavorite
                ? 'bg-sky-50 text-[#0284C7]'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <Bookmark className={`w-5 h-5 ${isFavorite ? 'fill-[#0284C7]' : ''}`} />
          </button>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
          {job.description}
        </p>

        {/* Clean unboxed inline metadata — no pill sandwiches */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span>{job.city} — {job.district}</span>
          <span aria-hidden="true">·</span>
          <span>{job.jobType}</span>
          <span aria-hidden="true">·</span>
          <span>{job.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">مطلوب {job.workersNeeded}</span>
          <span aria-hidden="true">·</span>
          <span>{job.postedAt}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <span className="block text-[11px] text-slate-500">الراتب {job.salaryPeriod}</span>
          <span className="font-display text-lg font-extrabold text-[#15803D] tabular-nums">
            {formatEgp(job.salaryEgp)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetails(job)}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            isApplied
              ? 'bg-emerald-50 text-[#15803D] hover:bg-emerald-100'
              : 'bg-[#0B2545] text-white hover:bg-[#133B6B]'
          }`}
        >
          {isApplied ? 'تم التقديم — عرض التفاصيل' : 'التفاصيل والتقديم'}
        </button>
      </div>
    </article>
  );
};
