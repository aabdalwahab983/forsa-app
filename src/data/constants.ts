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

export const ALL_EGYPT_GOVERNORATES_LABEL = 'جميع محافظات مصر';

export const GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'البحيرة',
  'جنوب سيناء',
  'شمال سيناء',
  'السويس',
  'الإسماعيلية',
  'بورسعيد',
  'الشرقية',
  'الدقهلية',
  'القليوبية',
  'الغربية',
  'المنوفية',
  'كفر الشيخ',
  'دمياط',
  'البحر الأحمر',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'مطروح',
  'الوادي الجديد',
] as const;

export type EgyptGovernorate = (typeof GOVERNORATES)[number];

export const EGYPT_CITIES_BY_GOVERNORATE: Record<EgyptGovernorate, string[]> = {
  'القاهرة': ['مدينة نصر', 'المعادي', 'مصر الجديدة', 'القاهرة الجديدة (التجمع)', 'وسط البلد', 'شبرا', 'حلوان', 'عين شمس', 'المطرية', 'المرج'],
  'الجيزة': ['الدقي', 'المهندسين', '6 أكتوبر', 'الشيخ زايد', 'الهرم', 'فيصل', 'العجوزة', 'الحوامدية', 'البدرشين', 'أوسيم'],
  'الإسكندرية': ['سموحة', 'سيدي جابر', 'المنتزه', 'ميامي', 'العجمي', 'محرم بك', 'محطة الرمل', 'برج العرب', 'سيدي بشر'],
  'البحيرة': ['دمنهور', 'كفر الدوار', 'إيتاي البارود', 'رشيد', 'أبو حمص', 'حوش عيسى', 'كوم حمادة', 'الدلنجات', 'أبو المطامير'],
  'جنوب سيناء': ['طور سيناء', 'شرم الشيخ', 'دهب', 'نويبع', 'رأس سدر', 'طابا', 'سانت كاترين', 'أبو زنيمة', 'أبو رديس'],
  'شمال سيناء': ['العريش', 'بئر العبد', 'الشيخ زويد', 'رفح', 'الحسنة', 'نخل'],
  'السويس': ['حي السويس', 'حي الأربعين', 'حي فيصل', 'حي عتاقة', 'حي الجناين', 'العين السخنة'],
  'الإسماعيلية': ['الإسماعيلية', 'فايد', 'القنطرة شرق', 'القنطرة غرب', 'التل الكبير', 'أبو صوير', 'القصاصين'],
  'بورسعيد': ['حي الشرق', 'حي العرب', 'حي المناخ', 'حي الضواحي', 'حي الزهور', 'بورفؤاد', 'حي الجنوب'],
  'الشرقية': ['الزقازيق', 'العاشر من رمضان', 'بلبيس', 'فاقوس', 'منيا القمح', 'أبو حماد', 'أبو كبير', 'ديرب نجم', 'ههيا'],
  'الدقهلية': ['المنصورة', 'ميت غمر', 'طلخا', 'السنبلاوين', 'بلقاس', 'دكرنس', 'شربين', 'نبروه', 'منية النصر'],
  'القليوبية': ['بنها', 'شبرا الخيمة', 'قليوب', 'الخانكة', 'طوخ', 'القناطر الخيرية', 'كفر شكر', 'العبور'],
  'الغربية': ['طنطا', 'المحلة الكبرى', 'زفتى', 'كفر الزيات', 'سمنود', 'بسيون', 'قطور', 'السنطة'],
  'المنوفية': ['شبين الكوم', 'منوف', 'أشمون', 'قويسنا', 'بركة السبع', 'تلا', 'الشهداء', 'السادات', 'الباجور'],
  'كفر الشيخ': ['كفر الشيخ', 'دسوق', 'فوه', 'بلطيم', 'مطوبس', 'سيدي سالم', 'بيلا', 'الحامول', 'قلين'],
  'دمياط': ['دمياط', 'دمياط الجديدة', 'رأس البر', 'فارسكور', 'كفر سعد', 'الزرقا', 'كفر البطيخ'],
  'البحر الأحمر': ['الغردقة', 'مرسى علم', 'سفاجا', 'الجونة', 'القصير', 'رأس غارب', 'حلايب', 'شلاتين'],
  'الفيوم': ['الفيوم', 'يوسف الصديق', 'طامية', 'إطسا', 'سنورس', 'أبشواي'],
  'بني سويف': ['بني سويف', 'بني سويف الجديدة', 'الواسطى', 'ببا', 'ناصر', 'إهناسيا', 'سمسطا', 'الفشن'],
  'المنيا': ['المنيا', 'المنيا الجديدة', 'ملوي', 'بني مزار', 'مغاغة', 'سمالوط', 'أبو قرقاص', 'مطاي', 'دير مواس'],
  'أسيوط': ['أسيوط', 'أسيوط الجديدة', 'ديروط', 'القوصية', 'منفلوط', 'أبنوب', 'الفتح', 'أبو تيج', 'صدفا'],
  'سوهاج': ['سوهاج', 'سوهاج الجديدة', 'أخميم', 'جرجا', 'طهطا', 'البلينا', 'المراغة', 'المنشأة', 'طما'],
  'قنا': ['قنا', 'نجع حمادي', 'قوص', 'دشنا', 'فرشوط', 'أبو تشت', 'فقط', 'نقادة'],
  'الأقصر': ['الأقصر', 'إسنا', 'أرمنت', 'طيبة الجديدة', 'القرنة', 'البياضية', 'الزينية'],
  'أسوان': ['أسوان', 'أسوان الجديدة', 'كوم أمبو', 'إدفو', 'نصر النوبة', 'دراو'],
  'مطروح': ['مرسى مطروح', 'العلمين', 'الحمام', 'الضبعة', 'سيوة', 'النجيلة', 'براني', 'السلوم'],
  'الوادي الجديد': ['الخارجة', 'الداخلة', 'الفرافرة', 'باريس', 'بلاط'],
};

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
