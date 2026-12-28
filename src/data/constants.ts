import type {
  JobSeekerProfile,
  PlatformFeeConfig,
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
    summary: 'تصفح السوق والدفع عند الاستلام',
  },
  courier: {
    title: 'مندوب توصيل',
    summary: 'تقديم عروض أسعار للتوصيل بالموتوسيكل',
  },
};

export const PLATFORM_FEES: PlatformFeeConfig = {
  jobSeekerOneTimeFeeEgp: 20,
  employerPerPostFeeEgp: 20,
  storeFeeLabel: 'قابلة للتحديد والتعديل من لوحة الإدارة',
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
};
