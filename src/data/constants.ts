import type {
  JobSeekerProfile,
  ProductCategory,
  UserRole,
} from '../types/forsa';

export const HERO_TOR_SINAI_IMAGE = '/src/assets/images/hero_tor_sinai_1798466292045.jpg';
export const COURIER_IMAGE = '/src/assets/images/courier_delivery_1798466293343.jpg';

export const LOCATIONS = [
  'الكل',
  'طور سيناء',
  'شرم الشيخ',
  'دهب',
  'نويبع',
  'رأس سدر',
  'القاهرة',
  'الإسكندرية',
] as const;

export const GOVERNORATES = [
  'جنوب سيناء',
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'السويس',
  'الإسماعيلية',
  'الشرقية',
  'البحر الأحمر',
] as const;

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'ملابس',
  'عطور',
  'إكسسوارات',
  'مشغولات يدوية',
  'منتجات منزلية',
  'هدايا',
];

export const JOB_CATEGORIES = [
  'الكل',
  'سياحة وفنادق',
  'مبيعات وتجزئة',
  'مطاعم وكافيهات',
  'فني وصيانة',
  'إدارة ومحاسبة',
  'خدمات وتوصيل',
] as const;

export const ROLE_LABELS: Record<UserRole, { title: string; summary: string }> = {
  job_seeker: {
    title: 'باحث عن عمل',
    summary: 'إنشاء ملف مهني والتقديم على الوظائف',
  },
  employer: {
    title: 'صاحب عمل',
    summary: 'نشر إعلانات وظائف براتب واضح',
  },
  seller: {
    title: 'بائع / صاحب متجر',
    summary: 'عرض المنتجات وإدارة الطلبات',
  },
  buyer: {
    title: 'مشتري',
    summary: 'تصفح السوق وطلب المنتجات',
  },
  courier: {
    title: 'مندوب توصيل',
    summary: 'تقديم عروض أسعار للتوصيل بالموتوسيكل',
  },
};

export const EMPTY_SEEKER_PROFILE: JobSeekerProfile = {
  fullName: '',
  phone: '',
  governorate: 'جنوب سيناء',
  city: 'طور سيناء',
  district: '',
  profession: '',
  skills: '',
  experience: '',
  qualification: '',
  cvSummary: '',
  hasOptionalPhoto: false,
  jobSpecialty: 'سياحة وفنادق',
};

export const ADMIN_EMAIL = 'aabdalwahab983@gmail.com';
// أضف رقم واتساب الدعم الرسمي هنا بصيغة دولية مثل: 2010XXXXXXXX
export const SUPPORT_WHATSAPP_NUMBER = '201020215877';

export const SOUTH_SINAI_CITIES = [
  'شرم الشيخ',
  'دهب',
  'نويبع',
  'طور سيناء',
  'طابا',
] as const;

export type SouthSinaiCity = (typeof SOUTH_SINAI_CITIES)[number];

export const SOUTH_SINAI_CITY_OPTIONS: { value: SouthSinaiCity; label: string }[] = [
  { value: 'شرم الشيخ', label: 'شرم الشيخ (Sharm)' },
  { value: 'دهب', label: 'دهب (Dahab)' },
  { value: 'نويبع', label: 'نويبع (Nuweiba)' },
  { value: 'طور سيناء', label: 'طور سيناء (El Tor)' },
  { value: 'طابا', label: 'طابا (Taba)' },
];

export const WORKER_JOB_TYPES = JOB_CATEGORIES.filter((c) => c !== 'الكل') as readonly string[];

export const ACCOUNT_TYPE_OPTIONS: {
  value: 'worker' | 'employer' | 'seller' | 'buyer' | 'delivery';
  role: UserRole;
  title: string;
  englishLabel: string;
  summary: string;
}[] = [
  {
    value: 'worker',
    role: 'job_seeker',
    title: 'باحث عن عمل',
    englishLabel: 'Worker',
    summary: 'استعراض وظائف قريبة منك والتقديم عليها',
  },
  {
    value: 'employer',
    role: 'employer',
    title: 'صاحب عمل',
    englishLabel: 'Employer',
    summary: 'نشر إعلانات وظائف حسب المدينة ونوع الوظيفة',
  },
  {
    value: 'seller',
    role: 'seller',
    title: 'بائع / صاحب متجر',
    englishLabel: 'Seller',
    summary: 'عرض المنتجات ونشر عروض بالصور والفيديو',
  },
  {
    value: 'buyer',
    role: 'buyer',
    title: 'مشتري',
    englishLabel: 'Buyer',
    summary: 'تصفح السوق وطلب المنتجات',
  },
  {
    value: 'delivery',
    role: 'courier',
    title: 'مندوب توصيل',
    englishLabel: 'Delivery',
    summary: 'تقديم عروض أسعار للتوصيل بالموتوسيكل',
  },
];

export function accountTypeToRole(type: string | null | undefined): UserRole {
  const match = ACCOUNT_TYPE_OPTIONS.find((opt) => opt.value === type);
  return match ? match.role : 'buyer';
}

export function roleToAccountType(
  role: UserRole | null | undefined
): 'worker' | 'employer' | 'seller' | 'buyer' | 'delivery' {
  const match = ACCOUNT_TYPE_OPTIONS.find((opt) => opt.role === role);
  return match ? match.value : 'buyer';
}

export function getAccountTypeLabel(type: string | null | undefined): string {
  const match = ACCOUNT_TYPE_OPTIONS.find((opt) => opt.value === type);
  if (match) return match.title;
  if (type === 'client') return 'عميل';
  return 'عضو فرصة';
}
