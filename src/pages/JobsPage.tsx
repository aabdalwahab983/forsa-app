import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Briefcase, FilePlus2, MapPin, RotateCcw, Search, UserSquare2 } from 'lucide-react';
import {
  JOB_CATEGORIES,
  LOCATIONS,
  SOUTH_SINAI_CITY_OPTIONS,
  WORKER_JOB_TYPES,
} from '../data/constants';
import { formatEgp } from '../lib/format';
import { fetchJobsNearYou, type FirestoreJobRecord } from '../services/forsaFirestore';
import type { JobApplication, JobListing, JobSeekerProfile, JobType } from '../types/forsa';
import { EmployerPostJobForm } from '../components/jobs/EmployerPostJobForm';
import { JobCard } from '../components/jobs/JobCard';
import { JobDetailModal } from '../components/jobs/JobDetailModal';
import { JobSeekerProfileForm } from '../components/jobs/JobSeekerProfileForm';

type JobsSubTab = 'browse' | 'near_you' | 'post' | 'profile' | 'saved';

interface JobsPageProps {
  jobs: JobListing[];
  favoriteJobIds: string[];
  applications: JobApplication[];
  seekerProfile: JobSeekerProfile;
  jobsHasMore: boolean;
  jobsLoadingMore: boolean;
  onLoadMoreJobs: () => void;
  initialSubTab?: JobsSubTab;
  initialSearch?: string;
  initialJobId?: string | null;
  onToggleFavoriteJob: (jobId: string) => void;
  onApplyJob: (job: JobListing, note: string) => void;
  onCreateJob: (job: JobListing) => void;
  onSaveSeekerProfile: (profile: JobSeekerProfile) => void;
  isWorker?: boolean;
  isSignedIn?: boolean;
  workerCity?: string;
  workerJobType?: string;
  onSaveWorkerPreferences?: (city: string, jobType: string) => void;
  onGoToAccount?: () => void;
}

const JOB_TYPE_OPTIONS: ('الكل' | JobType)[] = ['الكل', 'دوام كامل', 'دوام جزئي', 'موسمي', 'عن بُعد'];

export const JobsPage: React.FC<JobsPageProps> = ({
  jobs,
  favoriteJobIds,
  applications,
  seekerProfile,
  jobsHasMore,
  jobsLoadingMore,
  onLoadMoreJobs,
  initialSubTab = 'browse',
  initialSearch = '',
  initialJobId = null,
  onToggleFavoriteJob,
  onApplyJob,
  onCreateJob,
  onSaveSeekerProfile,
  isWorker = false,
  isSignedIn = false,
  workerCity = 'طور سيناء',
  workerJobType = WORKER_JOB_TYPES[0],
  onSaveWorkerPreferences,
  onGoToAccount,
}) => {
  const [subTab, setSubTab] = useState<JobsSubTab>(initialSubTab);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCity, setSelectedCity] = useState<string>('الكل');
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [selectedJobType, setSelectedJobType] = useState<'الكل' | JobType>('الكل');
  const [minSalary, setMinSalary] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'newest' | 'salary_desc' | 'fewest_applicants'>('newest');
  const [activeJobId, setActiveJobId] = useState<string | null>(initialJobId);

  const [prefCity, setPrefCity] = useState(workerCity || 'طور سيناء');
  const [prefJobType, setPrefJobType] = useState(workerJobType || WORKER_JOB_TYPES[0]);
  const [nearJobs, setNearJobs] = useState<FirestoreJobRecord[]>([]);
  const [nearLoading, setNearLoading] = useState(false);

  useEffect(() => {
    setPrefCity(workerCity || 'طور سيناء');
  }, [workerCity]);

  useEffect(() => {
    setPrefJobType(workerJobType || WORKER_JOB_TYPES[0]);
  }, [workerJobType]);

  useEffect(() => {
    if (subTab !== 'near_you' || !isSignedIn || !isWorker) return;
    let active = true;
    setNearLoading(true);
    void fetchJobsNearYou(prefCity, prefJobType)
      .then((res) => {
        if (active) setNearJobs(res.items);
      })
      .catch(() => {
        if (active) setNearJobs([]);
      })
      .finally(() => {
        if (active) setNearLoading(false);
      });
    return () => {
      active = false;
    };
  }, [subTab, isSignedIn, isWorker, prefCity, prefJobType, jobs.length]);

  const activeJob = useMemo(
    () =>
      activeJobId
        ? jobs.find((j) => j.id === activeJobId) ?? nearJobs.find((j) => j.id === activeJobId) ?? null
        : null,
    [jobs, nearJobs, activeJobId]
  );

  const appliedJobIds = useMemo(() => new Set(applications.map((a) => a.jobId)), [applications]);
  const favoriteSet = useMemo(() => new Set(favoriteJobIds), [favoriteJobIds]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = jobs.filter((job) => {
      if (selectedCity !== 'الكل' && job.city !== selectedCity) return false;
      if (selectedCategory !== 'الكل' && job.category !== selectedCategory) return false;
      if (selectedJobType !== 'الكل' && job.jobType !== selectedJobType) return false;
      if (minSalary > 0 && job.salaryEgp < minSalary) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.employerName.toLowerCase().includes(q) ||
        job.district.toLowerCase().includes(q) ||
        job.city.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'salary_desc') {
      return [...list].sort((a, b) => b.salaryEgp - a.salaryEgp);
    }
    if (sortBy === 'fewest_applicants') {
      return [...list].sort((a, b) => a.applicantsCount - b.applicantsCount);
    }
    return list;
  }, [jobs, searchQuery, selectedCity, selectedCategory, selectedJobType, minSalary, sortBy]);

  const favoriteJobs = useMemo(
    () => jobs.filter((j) => favoriteSet.has(j.id)),
    [jobs, favoriteSet]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCity('الكل');
    setSelectedCategory('الكل');
    setSelectedJobType('الكل');
    setMinSalary(0);
    setSortBy('newest');
  };

  return (
    <div className="space-y-6 animate-forsa-fade-up">
      {/* Section Header */}
      <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <p className="text-xs font-bold text-[#0FA3A3]">قسم فرص العمل والتوظيف</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#0A2463]">
            فرص عمل برواتب واضحة ومعلنة
          </h1>
          <p className="mt-2 text-sm text-[#6B7A90] max-w-2xl leading-relaxed">
            ابحث وصفّ الوظائف في طور سيناء وجنوب سيناء وجميع محافظات مصر، أو أنشئ ملف الباحث عن عمل، أو انشر وظيفة براتب إجباري بالجنيه المصري.
          </p>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="أقسام فرص العمل"
      >
        {[
          { id: 'browse' as const, label: `الوظائف المتاحة (${jobs.length})`, Icon: Briefcase },
          { id: 'near_you' as const, label: 'Jobs near you · وظائف قريبة منك', Icon: MapPin },
          { id: 'post' as const, label: 'نشر وظيفة', Icon: FilePlus2 },
          { id: 'profile' as const, label: 'ملف الباحث والسيرة الذاتية', Icon: UserSquare2 },
          { id: 'saved' as const, label: `طلباتي والمفضلة (${applications.length + favoriteJobs.length})`, Icon: Bookmark },
        ].map(({ id, label, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-2 transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white shadow-sm'
                  : 'bg-white border border-[#DCE7F5] text-[#1D4ED8] hover:bg-[#DBEAFE]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'browse' && (
        <div className="space-y-5">
          {/* Search & Filters Panel */}
          <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-[#6B7A90] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث بالمسمى الوظيفي أو اسم الشركة أو الحي..."
                  className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] pr-10 pl-3.5 text-sm text-[#0A2463] placeholder:text-[#6B7A90] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="filter-city" className="sr-only">المدينة</label>
                <select
                  id="filter-city"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3 text-sm text-[#0A2463] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc === 'الكل' ? 'كل المدن' : loc}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="filter-type" className="sr-only">نوع الدوام</label>
                <select
                  id="filter-type"
                  value={selectedJobType}
                  onChange={(e) => setSelectedJobType(e.target.value as 'الكل' | JobType)}
                  className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3 text-sm text-[#0A2463] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                >
                  {JOB_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t === 'الكل' ? 'كل أنواع الدوام' : t}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label htmlFor="filter-sort" className="sr-only">ترتيب النتائج</label>
                <select
                  id="filter-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'newest' | 'salary_desc' | 'fewest_applicants')}
                  className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3 text-sm text-[#0A2463] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="newest">الترتيب: الأحدث</option>
                  <option value="salary_desc">الترتيب: الأعلى راتباً</option>
                  <option value="fewest_applicants">الترتيب: الأقل منافسة</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#DCE7F5]">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {JOB_CATEGORIES.map((cat, idx) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white shadow-sm'
                        : idx % 2 === 0
                          ? 'bg-[#DBEAFE] text-[#1D4ED8] hover:bg-[#BFDBFE]'
                          : 'bg-[#CCFBF1] text-[#0FA3A3] hover:bg-[#99F6E4]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <label htmlFor="min-salary" className="text-xs text-[#6B7A90] whitespace-nowrap">
                  أقل راتب: <strong className="tabular-nums text-[#0FA3A3]">{minSalary === 0 ? 'الكل' : formatEgp(minSalary)}</strong>
                </label>
                <input
                  id="min-salary"
                  type="range"
                  min="0"
                  max="11000"
                  step="1000"
                  value={minSalary}
                  onChange={(e) => setMinSalary(Number(e.target.value))}
                  className="w-24 accent-[#0FA3A3]"
                />
              </div>
            </div>
          </div>

          {/* Result summary */}
          <div className="flex items-center justify-between text-xs text-[#6B7A90] px-1">
            <span>
              عرض <strong className="tabular-nums text-[#0A2463]">{filteredJobs.length}</strong> وظيفة متاحة
            </span>
            {(searchQuery || selectedCity !== 'الكل' || selectedCategory !== 'الكل' || selectedJobType !== 'الكل' || minSalary > 0) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                إعادة ضبط التصفية
              </button>
            )}
          </div>

          {filteredJobs.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredJobs.map((job, idx) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    accentVariant={idx % 2 === 0 ? 'blue' : 'green'}
                    isFavorite={favoriteSet.has(job.id)}
                    isApplied={appliedJobIds.has(job.id)}
                    onToggleFavorite={onToggleFavoriteJob}
                    onOpenDetails={(j) => setActiveJobId(j.id)}
                  />
                ))}
              </div>
              {jobsHasMore && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={jobsLoadingMore}
                    onClick={onLoadMoreJobs}
                    className="min-h-[44px] px-6 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-sm font-semibold text-[#1D4ED8] cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    {jobsLoadingMore ? 'جاري تحميل المزيد...' : 'عرض المزيد من الوظائف'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-10 text-center space-y-3">
              <p className="font-display text-lg font-bold text-[#0A2463]">
                لا توجد وظائف مطابقة لخيارات البحث الحالية
              </p>
              <p className="text-sm text-[#6B7A90]">
                جرّب تقليل الحد الأدنى للراتب أو اختيار مدينة أخرى.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[42px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
              >
                عرض جميع الوظائف
              </button>
            </div>
          )}
        </div>
      )}

      {subTab === 'near_you' && (
        <div className="space-y-5">
          <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0A2463] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#FF8A00]" />
                  <span>Jobs near you · وظائف قريبة منك</span>
                </h2>
                <p className="text-xs text-[#6B7A90] mt-1">
                  تظهر هنا فقط الوظائف المطابقة تماماً لنفس مدينتك ونفس نوع الوظيفة.
                </p>
              </div>
              {isSignedIn && isWorker && (
                <span className="text-xs font-semibold text-[#0FA3A3] shrink-0">
                  {prefCity} · {prefJobType}
                </span>
              )}
            </div>

            {!isSignedIn ? (
              <div className="rounded-xl bg-[#F4F9FF] border border-[#DCE7F5] p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-[#0A2463]">
                  سجّل الدخول بحساب عامل (Worker) لعرض الوظائف القريبة منك
                </p>
                {onGoToAccount && (
                  <button
                    type="button"
                    onClick={onGoToAccount}
                    className="min-h-[42px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white text-xs font-semibold cursor-pointer"
                  >
                    الذهاب إلى حسابي
                  </button>
                )}
              </div>
            ) : !isWorker ? (
              <div className="rounded-xl bg-[#F4F9FF] border border-[#DCE7F5] p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-[#0A2463]">
                  هذه الصفحة مخصصة لحسابات العمال (Worker)
                </p>
                <p className="text-xs text-[#6B7A90]">
                  يمكنك اختيار نوع الحساب "عامل / باحث عن عمل" من صفحة حسابي لتصلك وظائف مدينتك ونوع وظيفتك هنا.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-2 border-t border-[#DCE7F5]">
                <div>
                  <label htmlFor="near-city" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
                    مدينتك
                  </label>
                  <select
                    id="near-city"
                    value={prefCity}
                    onChange={(e) => setPrefCity(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3 text-sm text-[#0A2463] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                  >
                    {SOUTH_SINAI_CITY_OPTIONS.map((cityOpt) => (
                      <option key={cityOpt.value} value={cityOpt.value}>
                        {cityOpt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="near-job-type" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
                    نوع الوظيفة
                  </label>
                  <select
                    id="near-job-type"
                    value={prefJobType}
                    onChange={(e) => setPrefJobType(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3 text-sm text-[#0A2463] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                  >
                    {WORKER_JOB_TYPES.map((jt) => (
                      <option key={jt} value={jt}>
                        {jt}
                      </option>
                    ))}
                  </select>
                </div>

                {onSaveWorkerPreferences && (
                  <button
                    type="button"
                    onClick={() => onSaveWorkerPreferences(prefCity, prefJobType)}
                    className="min-h-[44px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-semibold cursor-pointer"
                  >
                    حفظ المدينة والتخصص
                  </button>
                )}
              </div>
            )}
          </section>

          {isSignedIn && isWorker && (
            nearLoading ? (
              <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-10 text-center text-sm text-[#6B7A90]">
                جاري البحث عن وظائف مطابقة في {prefCity}...
              </div>
            ) : nearJobs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {nearJobs.map((job, idx) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    accentVariant={idx % 2 === 0 ? 'blue' : 'green'}
                    isFavorite={favoriteSet.has(job.id)}
                    isApplied={appliedJobIds.has(job.id)}
                    onToggleFavorite={onToggleFavoriteJob}
                    onOpenDetails={(j) => setActiveJobId(j.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-10 text-center space-y-2">
                <p className="font-display text-base font-bold text-[#0A2463]">
                  لا توجد وظائف مطابقة في {prefCity} لتخصص "{prefJobType}" حالياً
                </p>
                <p className="text-xs text-[#6B7A90]">
                  بمجرد نشر صاحب عمل لوظيفة بنفس المدينة ونفس نوع الوظيفة ستظهر لك هنا مباشرة.
                </p>
              </div>
            )
          )}
        </div>
      )}

      {subTab === 'post' && (
        <EmployerPostJobForm
          onCreateJob={(job) => {
            onCreateJob(job);
            setSubTab('browse');
          }}
        />
      )}

      {subTab === 'profile' && (
        <JobSeekerProfileForm
          profile={seekerProfile}
          onSaveProfile={onSaveSeekerProfile}
        />
      )}

      {subTab === 'saved' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0A2463]">
              طلبات التقديم الخاصة بي ({applications.length})
            </h2>
            {applications.length === 0 ? (
              <p className="text-sm text-[#6B7A90] py-4">
                لم تتقدم لأي وظيفة بعد. تصفح الوظائف المتاحة وأرسل طلبك بضغطة واحدة.
              </p>
            ) : (
              <ul className="divide-y divide-[#DCE7F5]">
                {applications.map((app) => (
                  <li key={app.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#0A2463]">{app.jobTitle}</p>
                      <p className="text-xs text-[#6B7A90] mt-0.5">
                        {app.employerName} · <span className="tabular-nums text-[#0FA3A3] font-semibold">{formatEgp(app.salaryEgp)}</span> · {app.appliedAt}
                      </p>
                      {app.note && (
                        <p className="text-xs text-[#6B7A90] mt-1 leading-relaxed">
                          رسالتك: {app.note}
                        </p>
                      )}
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#CCFBF1] text-xs font-semibold text-[#0FA3A3] shrink-0">
                      {app.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0A2463]">
              الوظائف المحفوظة في المفضلة ({favoriteJobs.length})
            </h2>
            {favoriteJobs.length === 0 ? (
              <p className="text-sm text-[#6B7A90] py-4">
                احفظ الوظائف التي تهمك للعودة إليها لاحقاً في أي وقت.
              </p>
            ) : (
              <div className="space-y-3">
                {favoriteJobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between gap-3 py-2.5 border-b border-[#DCE7F5] last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveJobId(job.id)}
                      className="text-right min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="font-semibold text-sm text-[#0A2463] hover:text-[#1D4ED8] truncate">
                        {job.title}
                      </p>
                      <p className="text-xs text-[#6B7A90] mt-0.5">
                        {job.city} · <span className="tabular-nums font-semibold text-[#0FA3A3]">{formatEgp(job.salaryEgp)}</span>
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavoriteJob(job.id)}
                      className="min-h-[38px] px-3 rounded-lg bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-xs font-semibold text-[#1D4ED8] shrink-0 cursor-pointer"
                    >
                      إزالة
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <JobDetailModal
        job={activeJob}
        isFavorite={activeJob ? favoriteSet.has(activeJob.id) : false}
        isApplied={activeJob ? appliedJobIds.has(activeJob.id) : false}
        seekerName={seekerProfile.fullName}
        onClose={() => setActiveJobId(null)}
        onToggleFavorite={onToggleFavoriteJob}
        onApply={(job, note) => {
          onApplyJob(job, note);
        }}
      />
    </div>
  );
};
