export type AppTab = 'home' | 'jobs' | 'market' | 'delivery' | 'account';

export type UserRole =
  | 'job_seeker'
  | 'employer'
  | 'seller'
  | 'buyer'
  | 'courier';

export type JobType = 'دوام كامل' | 'دوام جزئي' | 'موسمي' | 'عن بُعد';

export interface JobListing {
  id: string;
  title: string;
  employerName: string;
  employerVerified: boolean;
  employerRating: number;
  category: string;
  jobType: JobType;
  governorate: string;
  city: string;
  district: string;
  salaryEgp: number;
  salaryPeriod: 'شهرياً' | 'يومياً' | 'أسبوعياً';
  workHours: string;
  ageRequirement: string;
  experienceRequired: string;
  workersNeeded: number;
  description: string;
  postedAt: string;
  applicantsCount: number;
}

export interface JobSeekerProfile {
  fullName: string;
  phone: string;
  governorate: string;
  city: string;
  district: string;
  profession: string;
  skills: string;
  experience: string;
  qualification: string;
  cvSummary: string;
  cvFileName?: string;
  hasOptionalPhoto: boolean;
  jobSpecialty?: string;
}

export type SingleAccountType = 'worker' | 'employer' | 'seller' | 'buyer' | 'delivery';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export interface VerificationRequestRecord {
  uid: string;
  fullName: string;
  email: string;
  accountType: SingleAccountType;
  city: string;
  jobSpecialty: string;
  nationalIdUrl?: string;
  nationalIdData?: string;
  nationalIdFileName: string;
  status: VerificationStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface RoleChangeRequestRecord {
  uid: string;
  fullName: string;
  email: string;
  currentType: SingleAccountType;
  requestedType: SingleAccountType;
  reason: string;
  status: VerificationStatus;
  adminNote?: string;
  reviewedBy?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  employerName: string;
  salaryEgp: number;
  note?: string;
  appliedAt: string;
  status: 'قيد المراجعة' | 'تمت المشاهدة' | 'مقابلة مقترحة';
}

export type ProductCategory =
  | 'ملابس'
  | 'عطور'
  | 'إكسسوارات'
  | 'مشغولات يدوية'
  | 'منتجات منزلية'
  | 'هدايا';

export interface Storefront {
  id: string;
  name: string;
  ownerName: string;
  specialty: ProductCategory | 'متجر متنوع';
  governorate: string;
  city: string;
  rating: number;
  reviewsCount: number;
  verified: boolean;
  description: string;
  image?: string;
  accentHue: 'sky' | 'navy' | 'green';
}

export interface MarketProduct {
  id: string;
  storeId: string;
  storeName: string;
  title: string;
  category: ProductCategory;
  priceEgp: number;
  quantity: number;
  governorate: string;
  city: string;
  description: string;
  rating: number;
  reviewsCount: number;
  image?: string;
  fallbackIcon: 'perfume' | 'craft' | 'home' | 'apparel' | 'gift' | 'accessory';
  postedAt: string;
  sellerVerified: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface MarketOrder {
  id: string;
  items: { productId: string; title: string; priceEgp: number; quantity: number }[];
  totalEgp: number;
  paymentMethod: 'نقداً عند الاستلام';
  status: 'تم استلام الطلب' | 'جاري التجهيز' | 'تم التسليم' | 'ملغي';
  createdAt: string;
  deliveryCity: string;
}

export interface CourierProfile {
  id: string;
  name: string;
  phoneMasked: string;
  city: string;
  rating: number;
  completedTrips: number;
  motorcycleModel: string;
  motorcycleColor: string;
  plateNumber: string;
  licenseVerified: boolean;
  phoneVerified: boolean;
  available: boolean;
}

export interface DeliveryBid {
  id: string;
  courierId: string;
  courierName: string;
  courierRating: number;
  priceEgp: number;
  distanceKm: number;
  etaMinutes: number;
  note: string;
  createdAt: string;
}

export interface DeliveryRequest {
  id: string;
  customerName: string;
  pickupLocation: string;
  dropoffLocation: string;
  city: string;
  itemDescription: string;
  suggestedPriceEgp: number;
  cashOnDeliveryAmountEgp: number;
  paymentMethod: 'نقداً عند الاستلام';
  status: 'مفتوح للعروض' | 'تم تعيين المندوب';
  acceptedBidId?: string;
  bids: DeliveryBid[];
  postedAt: string;
}

export interface SocialPost {
  id: string;
  authorId?: string;
  authorName: string;
  authorAvatar?: string;
  authorRole: string;
  location: string;
  governorate?: string;
  city?: string;
  content: string;
  postedAt: string;
  likes: number;
  comments: number;
  image?: string;
  postType?: 'general' | 'seller';
  mediaType?: 'image' | 'video';
  mediaUrl?: string;
  mediaUrls?: string[];
  priceEgp?: number;
  contactPhone?: string;
  linkedTab?: AppTab;
  linkedLabel?: string;
}

export interface UserRatingRecord {
  id: string;
  transactionId: string;
  transactionType: 'order' | 'delivery';
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  toRole: 'seller' | 'buyer' | 'courier';
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  targetTab: AppTab;
}

export type FeedbackCategory = 'اقتراح' | 'رأي' | 'إبلاغ عن مشكلة' | 'أخرى';

export interface FeedbackRecord {
  id: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  rating: number;
  category: FeedbackCategory;
  message: string;
  status: 'new' | 'reviewed';
  createdAt: string;
}

export interface SupportMessageRecord {
  id: string;
  userId: string;
  fullName: string;
  contactPhone?: string;
  subject: string;
  message: string;
  status: 'open' | 'replied' | 'closed';
  adminReply?: string;
  createdAt: string;
}

