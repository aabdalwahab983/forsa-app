import React from 'react';
import { Bookmark, Building2, CheckCircle2, Star } from 'lucide-react';
import { formatEgp } from '../../lib/format';
import type { JobListing } from '../../types/forsa';

interface JobCardProps {
  job: JobListing;
  isFavorite: boolean;
  isApplied: boolean;
  onToggleFavorite: (jobId: string) => void;
  onOpenDetails: (job: JobListing) => void;
  accentVariant?: 'blue' | 'green';
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  isFavorite,
  isApplied,
  onToggleFavorite,
  onOpenDetails,
  accentVariant = 'blue',
}) => {
  const iconBadgeClass =
    accentVariant === 'green'
      ? 'bg-[#10B981] text-white'
      : 'bg-[#2563EB] text-white';

  return (
    <article className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 hover:border-[#2563EB]/40 transition-colors flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div
              className={`w-11 h-11 rounded-2xl ${iconBadgeClass} flex items-center justify-center shrink-0 shadow-sm`}
              aria-hidden="true"
            >
              <Building2 className="w-5 h-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs text-[#6B7A90]">
                <span className="truncate font-semibold text-[#0A2463]">{job.employerName}</span>
                {job.employerVerified && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0FA3A3] shrink-0" aria-label="صاحب عمل موثق" />
                )}
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5 tabular-nums text-[#6B7A90] shrink-0">
                  <Star className="w-3 h-3 fill-[#FF8A00] text-[#FF8A00]" />
                  {job.employerRating.toFixed(1)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onOpenDetails(job)}
                className="mt-1 text-right block w-full font-display text-lg font-bold text-[#0A2463] hover:text-[#1D4ED8] transition-colors leading-snug cursor-pointer"
              >
                {job.title}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(job.id)}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
            aria-pressed={isFavorite}
            className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isFavorite
                ? 'bg-[#FFF3E0] text-[#FF8A00]'
                : 'text-[#6B7A90] hover:bg-[#DBEAFE] hover:text-[#1D4ED8]'
            }`}
          >
            <Bookmark className={`w-5 h-5 ${isFavorite ? 'fill-[#FF8A00] text-[#FF8A00]' : ''}`} />
          </button>
        </div>

        <p className="text-sm text-[#6B7A90] leading-relaxed line-clamp-2">
          {job.description}
        </p>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7A90]">
          <span className="font-semibold text-[#0FA3A3]">
            {job.governorate ? `${job.governorate} · ` : ''}
            {job.city}
            {job.district ? ` — ${job.district}` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span className="px-2 py-0.5 rounded-md bg-[#DBEAFE] text-[#1D4ED8] font-medium">
            {job.jobType}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-[#CCFBF1] text-[#0FA3A3] font-medium">
            {job.category}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">مطلوب {job.workersNeeded}</span>
          <span aria-hidden="true">·</span>
          <span>{job.postedAt}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-[#DCE7F5] flex items-center justify-between gap-3">
        <div>
          <span className="block text-[11px] text-[#6B7A90]">الراتب {job.salaryPeriod}</span>
          <span className="font-display text-lg font-extrabold text-[#0FA3A3] tabular-nums">
            {formatEgp(job.salaryEgp)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetails(job)}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            isApplied
              ? 'bg-white border border-[#DCE7F5] text-[#1D4ED8] hover:bg-[#DBEAFE]'
              : 'bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white shadow-sm hover:opacity-95'
          }`}
        >
          {isApplied ? 'تم التقديم — عرض التفاصيل' : 'التفاصيل والتقديم'}
        </button>
      </div>
    </article>
  );
};
