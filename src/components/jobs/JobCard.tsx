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
    <article className="bg-white rounded-3xl border border-[#E5D7C4] shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] p-5 hover:border-sky-300 transition-colors flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs text-[#7D5E44]">
              <span className="truncate font-medium text-[#5C3D25]">{job.employerName}</span>
              {job.employerVerified && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#8C6708] shrink-0" aria-label="صاحب عمل موثق" />
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 tabular-nums text-[#6E4E34] shrink-0">
                <Star className="w-3 h-3 fill-[#D4A017] text-[#D4A017]" />
                {job.employerRating.toFixed(1)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenDetails(job)}
              className="mt-1.5 text-right block w-full font-display text-lg font-bold text-[#8B5E3C] hover:text-[#8C6708] transition-colors leading-snug cursor-pointer"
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
                ? 'bg-[#FBF4DC] text-[#8C6708]'
                : 'text-[#9A7B5F] hover:bg-[#F2E7D8] hover:text-[#5C3D25]'
            }`}
          >
            <Bookmark className={`w-5 h-5 ${isFavorite ? 'fill-[#D4A017] text-[#D4A017]' : ''}`} />
          </button>
        </div>

        <p className="text-sm text-[#6E4E34] leading-relaxed line-clamp-2">
          {job.description}
        </p>

        {/* Clean unboxed inline metadata — no pill sandwiches */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7D5E44]">
          <span className="font-medium text-[#1F7A6D]">
            {job.governorate ? `${job.governorate} · ` : ''}
            {job.city}
            {job.district ? ` — ${job.district}` : ''}
          </span>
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

      <div className="pt-3 border-t border-[#EFE4D6] flex items-center justify-between gap-3">
        <div>
          <span className="block text-[11px] text-[#7D5E44]">الراتب {job.salaryPeriod}</span>
          <span className="font-display text-lg font-extrabold text-[#8B5E3C] tabular-nums">
            {formatEgp(job.salaryEgp)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetails(job)}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            isApplied
              ? 'bg-[#FBF4DC] text-[#8B5E3C] hover:bg-[#F6E8B8]'
              : 'bg-[#1F7A6D] text-white hover:bg-[#176156]'
          }`}
        >
          {isApplied ? 'تم التقديم — عرض التفاصيل' : 'التفاصيل والتقديم'}
        </button>
      </div>
    </article>
  );
};
