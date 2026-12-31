import React, { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { EGYPT_CITIES_BY_GOVERNORATE, GOVERNORATES, JOB_CATEGORIES, type EgyptGovernorate } from '../../data/constants';
import { createId } from '../../lib/format';
import type { JobListing, JobType } from '../../types/forsa';

interface EmployerPostJobFormProps {
  onCreateJob: (job: JobListing) => void;
}

const POST_CATEGORIES = JOB_CATEGORIES.filter((c) => c !== 'الكل');
const JOB_TYPES: JobType[] = ['دوام كامل', 'دوام جزئي', 'موسمي', 'عن بُعد'];

export const EmployerPostJobForm: React.FC<EmployerPostJobFormProps> = ({ onCreateJob }) => {
  const [title, setTitle] = useState('');
  const [employerName, setEmployerName] = useState('');
  const [category, setCategory] = useState<string>(POST_CATEGORIES[0]);
  const [jobType, setJobType] = useState<JobType>('دوام كامل');
  const [governorate, setGovernorate] = useState<string>('جنوب سيناء');
  const [city, setCity] = useState('طور سيناء');
  const [district, setDistrict] = useState('');
  const [salaryInput, setSalaryInput] = useState('');
  const [salaryPeriod, setSalaryPeriod] = useState<'شهرياً' | 'يومياً' | 'أسبوعياً'>('شهرياً');
  const [workHours, setWorkHours] = useState('8 ساعات يومياً');
  const [ageRequirement, setAgeRequirement] = useState('20 إلى 38 سنة');
  const [experienceRequired, setExperienceRequired] = useState('');
  const [workersNeeded, setWorkersNeeded] = useState('1');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): Record<string, string> => {
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 3) {
      nextErrors.title = 'يرجى إدخال مسمى وظيفي واضح.';
    }
    if (employerName.trim().length < 2) {
      nextErrors.employerName = 'يرجى إدخال اسم المنشأة أو صاحب العمل.';
    }
    if (city.trim().length < 2) {
      nextErrors.city = 'يرجى تحديد المدينة.';
    }
    const trimmedSalary = salaryInput.trim();
    const parsedSalary = Number(trimmedSalary);
    if (!trimmedSalary) {
      nextErrors.salary = 'حقل الراتب إجباري ولا يمكن نشر الوظيفة بدونه.';
    } else if (!Number.isFinite(parsedSalary) || parsedSalary <= 0) {
      nextErrors.salary = 'يجب إدخال قيمة راتب صحيحة أكبر من صفر بالجنيه المصري.';
    }
    const workers = Number(workersNeeded);
    if (!workersNeeded.trim() || !Number.isFinite(workers) || workers < 1) {
      nextErrors.workersNeeded = 'أدخل عدداً صحيحاً للعمال المطلوبين (1 على الأقل).';
    }
    if (description.trim().length < 15) {
      nextErrors.description = 'يرجى كتابة تفاصيل كافية عن الوظيفة (15 حرفاً على الأقل).';
    }
    setErrors(nextErrors);
    return nextErrors;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      const targetId = nextErrors.salary
        ? 'job-salary'
        : nextErrors.title
        ? 'job-title'
        : nextErrors.employerName
        ? 'employer-name'
        : nextErrors.city
        ? 'job-city'
        : nextErrors.workersNeeded
        ? 'job-workers'
        : 'job-desc';
      document.getElementById(targetId)?.focus();
      return;
    }

    const newJob: JobListing = {
      id: createId('job'),
      title: title.trim(),
      employerName: employerName.trim(),
      employerVerified: false,
      employerRating: 5.0,
      category,
      jobType,
      governorate,
      city: city.trim(),
      district: district.trim() || 'المركز',
      salaryEgp: Math.round(Number(salaryInput)),
      salaryPeriod,
      workHours: workHours.trim() || 'غير محدد',
      ageRequirement: ageRequirement.trim() || 'مفتوح',
      experienceRequired: experienceRequired.trim() || 'لا يشترط خبرة سابقة',
      workersNeeded: Math.max(1, Math.round(Number(workersNeeded))),
      description: description.trim(),
      postedAt: 'الآن',
      applicantsCount: 0,
    };

    onCreateJob(newJob);

    setTitle('');
    setEmployerName('');
    setDistrict('');
    setSalaryInput('');
    setExperienceRequired('');
    setWorkersNeeded('1');
    setDescription('');
    setErrors({});
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 sm:p-6 space-y-6" noValidate>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DCE7F5]">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A2463]">
            نشر إعلان وظيفة جديد
          </h2>
          <p className="mt-1 text-sm text-[#6B7A90]">
            لضمان الشفافية، حقل الراتب بالجنيه المصري إجباري ولا يتم نشر أي إعلان بدونه.
          </p>
        </div>
      </div>

      {Object.values(errors).some(Boolean) && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-sm text-red-800" role="alert">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
          <div>
            <p className="font-semibold">
              يرجى مراجعة الحقول المطلوبة قبل النشر ({Object.values(errors).filter(Boolean).length})
            </p>
            {errors.salary && <p className="mt-0.5 text-xs">{errors.salary}</p>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="job-title" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            المسمى الوظيفي <span className="text-red-600">*</span>
          </label>
          <input
            id="job-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
            }}
            placeholder="مثال: موظف مبيعات / سائق / فني صيانة"
            className={`w-full min-h-[44px] rounded-xl border px-3.5 text-sm text-[#0A2463] placeholder:text-[#6B7A90] focus:outline-none focus:border-[#2563EB] ${
              errors.title ? 'border-red-400 bg-red-50/40' : 'border-[#DCE7F5] bg-white'
            }`}
          />
          {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
        </div>

        <div>
          <label htmlFor="employer-name" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            اسم الشركة / المتجر / صاحب العمل <span className="text-red-600">*</span>
          </label>
          <input
            id="employer-name"
            type="text"
            value={employerName}
            onChange={(e) => {
              setEmployerName(e.target.value);
              if (errors.employerName) setErrors((prev) => ({ ...prev, employerName: '' }));
            }}
            placeholder="مثال: مطعم ومقهى شاطئ الطور"
            className={`w-full min-h-[44px] rounded-xl border px-3.5 text-sm text-[#0A2463] placeholder:text-[#6B7A90] focus:outline-none focus:border-[#2563EB] ${
              errors.employerName ? 'border-red-400 bg-red-50/40' : 'border-[#DCE7F5] bg-white'
            }`}
          />
          {errors.employerName && <p className="mt-1 text-xs text-red-600">{errors.employerName}</p>}
        </div>

        {/* MANDATORY SALARY FIELD */}
        <div className="md:col-span-2 bg-[#DBEAFE]/60 border border-[#BFDBFE]/80 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="job-salary" className="block text-xs font-bold text-[#0A2463] mb-1.5">
              الراتب بالجنيه المصري (إجباري — لا يمكن النشر بدونه) <span className="text-red-600">*</span>
            </label>
            <input
              id="job-salary"
              type="number"
              min="1"
              step="50"
              required
              value={salaryInput}
              onChange={(e) => {
                setSalaryInput(e.target.value);
                if (errors.salary) setErrors((prev) => ({ ...prev, salary: '' }));
              }}
              placeholder="مثال: 6500"
              className={`w-full min-h-[46px] rounded-xl border px-3.5 text-base font-bold text-[#0A2463] tabular-nums placeholder:text-[#6B7A90] placeholder:font-normal focus:outline-none focus:border-[#2563EB] ${
                errors.salary ? 'border-red-500 bg-white' : 'border-emerald-300 bg-white'
              }`}
            />
            {errors.salary && (
              <p className="mt-1.5 text-xs font-semibold text-red-600" role="alert">
                {errors.salary}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="salary-period" className="block text-xs font-semibold text-[#1E3A8A] mb-1.5">
              دورية الصرف
            </label>
            <select
              id="salary-period"
              value={salaryPeriod}
              onChange={(e) => setSalaryPeriod(e.target.value as 'شهرياً' | 'يومياً' | 'أسبوعياً')}
              className="w-full min-h-[46px] rounded-xl border border-emerald-300 bg-white px-3 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
            >
              <option value="شهرياً">شهرياً</option>
              <option value="أسبوعياً">أسبوعياً</option>
              <option value="يومياً">يومياً</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="job-category" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            نوع الوظيفة / التخصص <span className="text-red-600">*</span>
          </label>
          <select
            id="job-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-white px-3 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
          >
            {POST_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="job-type" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            نوع الدوام
          </label>
          <select
            id="job-type"
            value={jobType}
            onChange={(e) => setJobType(e.target.value as JobType)}
            className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-white px-3 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
          >
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="job-gov" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            المحافظة (من جميع محافظات مصر) *
          </label>
          <select
            id="job-gov"
            value={governorate}
            onChange={(e) => {
              const g = e.target.value as EgyptGovernorate;
              setGovernorate(g);
              const firstCity = EGYPT_CITIES_BY_GOVERNORATE[g]?.[0] || 'المركز الرئيسي';
              setCity(firstCity);
              if (errors.city) setErrors((prev) => ({ ...prev, city: '' }));
            }}
            className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-white px-3 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB] cursor-pointer"
          >
            {GOVERNORATES.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="job-city" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            المدينة / المركز <span className="text-red-600">*</span>
          </label>
          <select
            id="job-city"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              if (errors.city) setErrors((prev) => ({ ...prev, city: '' }));
            }}
            className={`w-full min-h-[44px] rounded-xl border px-3 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB] cursor-pointer ${
              errors.city ? 'border-red-400 bg-red-50/40' : 'border-[#DCE7F5] bg-white'
            }`}
          >
            {(EGYPT_CITIES_BY_GOVERNORATE[governorate as EgyptGovernorate] || [city]).map((cityName) => (
              <option key={cityName} value={cityName}>
                {cityName}
              </option>
            ))}
          </select>
          {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
        </div>

        <div>
          <label htmlFor="job-district" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            المنطقة / الحي
          </label>
          <input
            id="job-district"
            type="text"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            placeholder="مثال: حي المنشية / الكورنيش"
            className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-white px-3.5 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div>
          <label htmlFor="job-hours" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            ساعات العمل
          </label>
          <input
            id="job-hours"
            type="text"
            value={workHours}
            onChange={(e) => setWorkHours(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-white px-3.5 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div>
          <label htmlFor="job-age" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            السن المطلوب
          </label>
          <input
            id="job-age"
            type="text"
            value={ageRequirement}
            onChange={(e) => setAgeRequirement(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-white px-3.5 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div>
          <label htmlFor="job-workers" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            عدد العمال المطلوبين
          </label>
          <input
            id="job-workers"
            type="number"
            min="1"
            value={workersNeeded}
            onChange={(e) => {
              setWorkersNeeded(e.target.value);
              if (errors.workersNeeded) setErrors((prev) => ({ ...prev, workersNeeded: '' }));
            }}
            className={`w-full min-h-[44px] rounded-xl border px-3.5 text-sm tabular-nums text-[#0A2463] focus:outline-none focus:border-[#2563EB] ${
              errors.workersNeeded ? 'border-red-400 bg-red-50/40' : 'border-[#DCE7F5] bg-white'
            }`}
          />
          {errors.workersNeeded && <p className="mt-1 text-xs text-red-600">{errors.workersNeeded}</p>}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="job-exp" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            الخبرة المطلوبة
          </label>
          <input
            id="job-exp"
            type="text"
            value={experienceRequired}
            onChange={(e) => setExperienceRequired(e.target.value)}
            placeholder="مثال: سنة خبرة في خدمة العملاء أو بدون خبرة مع تدريب"
            className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-white px-3.5 text-sm text-[#0A2463] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="job-desc" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
            تفاصيل الوظيفة والمزايا <span className="text-red-600">*</span>
          </label>
          <textarea
            id="job-desc"
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors((prev) => ({ ...prev, description: '' }));
            }}
            placeholder="اكتب وصف المهام، المزايا المتاحة مثل الوجبات أو السكن أو المواصلات، وطريقة التواصل المفضلة..."
            className={`w-full rounded-xl border p-3.5 text-sm text-[#0A2463] placeholder:text-[#6B7A90] focus:outline-none focus:border-[#2563EB] ${
              errors.description ? 'border-red-400 bg-red-50/40' : 'border-[#DCE7F5] bg-white'
            }`}
          />
          {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#DCE7F5]">
        <p className="text-xs text-[#6B7A90] flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
          سيُنشر الإعلان مباشرة في قاعدة بيانات فرصة براتب واضح ومعلن.
        </p>
        <button
          type="submit"
          className="min-h-[46px] px-7 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          نشر إعلان الوظيفة
        </button>
      </div>
    </form>
  );
};
