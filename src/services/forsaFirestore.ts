import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { isValidEgyptPhone, LIMITS, normalizeEgyptPhone, VALID_DOC_ID_REGEX } from './validation';
import type {
  AppNotification,
  AppTab,
  CartItem,
  CourierProfile,
  DeliveryBid,
  DeliveryRequest,
  FeedbackCategory,
  FeedbackRecord,
  JobApplication,
  JobListing,
  JobSeekerProfile,
  MarketOrder,
  MarketProduct,
  PostComment,
  ProductCategory,
  RoleChangeRequestRecord,
  SingleAccountType,
  SocialPost,
  Storefront,
  SupportMessageRecord,
  UserRatingRecord,
  UserRole,
  VerificationRequestRecord,
  VerificationStatus,
} from '../types/forsa';
import { accountTypeToRole, getAccountTypeLabel } from '../data/constants';
import type { AccountType } from '../contexts/AuthContext';
import type { UploadedVerificationResult } from './verificationDocs';

const VALID_ACCOUNT_TYPES = new Set<AccountType>([
  'worker',
  'employer',
  'seller',
  'buyer',
  'delivery',
  'client',
]);

const VALID_SINGLE_ACCOUNT_TYPES = new Set<SingleAccountType>([
  'worker',
  'employer',
  'seller',
  'buyer',
  'delivery',
]);

export const JOBS_PAGE_SIZE = 10;
export const PRODUCTS_PAGE_SIZE = 12;
export const POSTS_PAGE_SIZE = 8;
const BOUNDED_QUERY_LIMIT = 40;

export interface PaginatedResult<T> {
  items: T[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  indexPending?: boolean;
}

function isMissingIndexError(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message : String(err);
  return code === 'failed-precondition' || msg.toLowerCase().includes('requires an index');
}

function isPermissionDeniedError(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message : String(err);
  return (
    code === 'permission-denied' ||
    msg.toLowerCase().includes('missing or insufficient permissions')
  );
}

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  try {
    const asTs = ts as Timestamp;
    if (typeof asTs.toMillis === 'function') return asTs.toMillis();
    const d = new Date(String(ts));
    return Number.isNaN(d.getTime()) ? 0 : d.getTime();
  } catch {
    return 0;
  }
}

function formatTimestampArabic(ts: unknown): string {
  if (!ts) return 'الآن';
  try {
    const asTs = ts as Timestamp;
    const date = typeof asTs.toDate === 'function' ? asTs.toDate() : new Date(String(ts));
    if (Number.isNaN(date.getTime())) return 'الآن';
    return date.toLocaleDateString('ar-EG', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'الآن';
  }
}

function safeTrim(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function assertValidId(id: string): void {
  if (!VALID_DOC_ID_REGEX.test(id)) {
    throw new Error('معرّف غير صالح');
  }
}

export interface FirestoreJobRecord extends JobListing {
  ownerId: string;
}

export interface FirestoreProductRecord extends MarketProduct {
  ownerId: string;
}

export interface FirestoreStoreRecord extends Storefront {
  ownerId: string;
}

export interface FirestoreDeliveryRecord extends DeliveryRequest {
  customerId: string;
}

export interface FirestorePostRecord extends SocialPost {
  authorId: string;
}

function mapJobDoc(docSnap: QueryDocumentSnapshot<DocumentData>): FirestoreJobRecord {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    ownerId: String(d.ownerId ?? ''),
    title: String(d.title ?? ''),
    employerName: String(d.employerName ?? ''),
    employerVerified: Boolean(d.employerVerified),
    employerRating: Number(d.employerRating ?? 0),
    category: String(d.category ?? ''),
    jobType: (d.jobType ?? 'دوام كامل') as JobListing['jobType'],
    governorate: String(d.governorate ?? ''),
    city: String(d.city ?? ''),
    district: String(d.district ?? ''),
    salaryEgp: Number(d.salaryEgp ?? 0),
    salaryPeriod: (d.salaryPeriod ?? 'شهرياً') as JobListing['salaryPeriod'],
    workHours: String(d.workHours ?? ''),
    ageRequirement: String(d.ageRequirement ?? ''),
    experienceRequired: String(d.experienceRequired ?? ''),
    workersNeeded: Number(d.workersNeeded ?? 1),
    description: String(d.description ?? ''),
    postedAt: formatTimestampArabic(d.createdAt),
    applicantsCount: Number(d.applicantsCount ?? 0),
  };
}

function mapProductDoc(docSnap: QueryDocumentSnapshot<DocumentData>): FirestoreProductRecord {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    ownerId: String(d.ownerId ?? ''),
    storeId: String(d.storeId ?? ''),
    storeName: String(d.storeName ?? ''),
    title: String(d.title ?? ''),
    category: (d.category ?? 'هدايا') as ProductCategory,
    priceEgp: Number(d.priceEgp ?? 0),
    quantity: Number(d.quantity ?? 1),
    governorate: String(d.governorate ?? ''),
    city: String(d.city ?? ''),
    description: String(d.description ?? ''),
    rating: Number(d.rating ?? 0),
    reviewsCount: Number(d.reviewsCount ?? 0),
    fallbackIcon: (d.fallbackIcon ?? 'gift') as MarketProduct['fallbackIcon'],
    postedAt: formatTimestampArabic(d.createdAt),
    sellerVerified: Boolean(d.sellerVerified),
  };
}

function mapPostDoc(docSnap: QueryDocumentSnapshot<DocumentData>): FirestorePostRecord {
  const d = docSnap.data();
  const rawPrice = Number(d.priceEgp ?? 0);
  const rawMediaUrls = Array.isArray(d.mediaUrls)
    ? d.mediaUrls.filter((u): u is string => typeof u === 'string' && u.length > 0)
    : undefined;
  const mediaUrls = rawMediaUrls && rawMediaUrls.length > 0 ? rawMediaUrls : undefined;
  const mediaUrl = d.mediaUrl ? String(d.mediaUrl) : mediaUrls?.[0];
  return {
    id: docSnap.id,
    authorId: String(d.authorId ?? ''),
    authorName: String(d.authorName ?? 'مستخدم فرصة'),
    authorAvatar: d.authorAvatar ? String(d.authorAvatar) : undefined,
    authorRole: String(d.authorRole ?? 'عضو'),
    location: String(d.location ?? 'طور سيناء'),
    governorate: d.governorate ? String(d.governorate) : undefined,
    city: d.city ? String(d.city) : undefined,
    content: String(d.content ?? ''),
    postedAt: formatTimestampArabic(d.createdAt),
    likes: Number(d.likesCount ?? 0),
    comments: Number(d.commentsCount ?? 0),
    postType: d.postType === 'seller' ? 'seller' : 'general',
    mediaType:
      d.mediaType === 'video'
        ? 'video'
        : d.mediaType === 'image' || Boolean(mediaUrls)
        ? 'image'
        : undefined,
    mediaUrl,
    mediaUrls,
    priceEgp: Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : undefined,
    contactPhone: d.contactPhone ? String(d.contactPhone) : undefined,
    linkedTab: d.linkedTab as AppTab | undefined,
    linkedLabel: d.linkedLabel ? String(d.linkedLabel) : undefined,
  };
}

// ---- User Public & Private Profile ----
export async function loadUserPublicAndPrivate(uid: string): Promise<{
  exists: boolean;
  roles: UserRole[] | null;
  accountType: AccountType | null;
  city: string | null;
  jobSpecialty: string | null;
  photoUrl: string | null;
  coverPhotoUrl: string | null;
  verificationStatus: VerificationStatus | null;
  verificationNote: string | null;
  profile: JobSeekerProfile | null;
}> {
  assertValidId(uid);
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/profile`;

  let exists = false;
  let roles: UserRole[] | null = null;
  let accountType: AccountType | null = null;
  let city: string | null = null;
  let jobSpecialty: string | null = null;
  let photoUrl: string | null = null;
  let coverPhotoUrl: string | null = null;
  let verificationStatus: VerificationStatus | null = null;
  let verificationNote: string | null = null;
  let profile: JobSeekerProfile | null = null;

  try {
    const pubSnap = await getDoc(doc(db, 'users', uid));
    if (pubSnap.exists()) {
      exists = true;
      const data = pubSnap.data();
      if (Array.isArray(data.roles) && data.roles.length > 0) {
        roles = data.roles as UserRole[];
      }
      if (typeof data.accountType === 'string' && VALID_ACCOUNT_TYPES.has(data.accountType as AccountType)) {
        accountType = data.accountType as AccountType;
      }
      if (typeof data.city === 'string' && data.city.trim()) {
        city = data.city.trim();
      }
      if (typeof data.jobSpecialty === 'string' && data.jobSpecialty.trim()) {
        jobSpecialty = data.jobSpecialty.trim();
      }
      if (typeof data.photoUrl === 'string' && data.photoUrl.trim()) {
        photoUrl = data.photoUrl.trim();
      }
      if (typeof data.coverPhotoUrl === 'string' && data.coverPhotoUrl.trim()) {
        coverPhotoUrl = data.coverPhotoUrl.trim();
      }
      if (
        data.verificationStatus === 'pending' ||
        data.verificationStatus === 'approved' ||
        data.verificationStatus === 'rejected'
      ) {
        verificationStatus = data.verificationStatus;
      }
      if (typeof data.verificationNote === 'string' && data.verificationNote.trim()) {
        verificationNote = data.verificationNote.trim();
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  try {
    const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (privSnap.exists()) {
      const d = privSnap.data();
      profile = {
        fullName: String(d.fullName ?? ''),
        phone: String(d.phone ?? ''),
        governorate: String(d.governorate ?? 'جنوب سيناء'),
        city: String(d.city ?? city ?? 'طور سيناء'),
        district: String(d.district ?? ''),
        profession: String(d.profession ?? ''),
        skills: String(d.skills ?? ''),
        experience: String(d.experience ?? ''),
        qualification: String(d.qualification ?? ''),
        cvSummary: String(d.cvSummary ?? ''),
        cvFileName: d.cvFileName ? String(d.cvFileName) : undefined,
        hasOptionalPhoto: Boolean(d.hasOptionalPhoto),
        jobSpecialty: d.jobSpecialty ? String(d.jobSpecialty) : jobSpecialty ?? 'سياحة وفنادق',
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, privatePath);
  }

  return {
    exists,
    roles,
    accountType,
    city,
    jobSpecialty,
    photoUrl,
    coverPhotoUrl,
    verificationStatus,
    verificationNote,
    profile,
  };
}

export async function saveUserPublicDoc(
  user: User,
  displayName: string,
  roles: UserRole[],
  governorate: string,
  city: string,
  accountType?: AccountType | null,
  extras?: {
    jobSpecialty?: string;
    verificationStatus?: 'pending';
    hasNationalId?: boolean;
    photoUrl?: string;
    coverPhotoUrl?: string;
  }
): Promise<void> {
  const path = `users/${user.uid}`;
  const cleanName = safeTrim(displayName || user.displayName || 'مستخدم فرصة', 100);
  const finalName = cleanName.length >= 2 ? cleanName : 'مستخدم فرصة';
  const validRoles: UserRole[] = roles.length > 0 ? [roles[0]] : ['buyer'];

  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      // Never mutate roles/accountType from non-admin client flows (locked after registration).
      const updatePayload: Record<string, unknown> = {
        displayName: finalName,
        governorate: safeTrim(governorate, 80),
        city: safeTrim(city, 80),
        updatedAt: serverTimestamp(),
      };
      if (extras?.jobSpecialty) {
        updatePayload.jobSpecialty = safeTrim(extras.jobSpecialty, 80);
      }
      if (extras?.verificationStatus === 'pending') {
        updatePayload.verificationStatus = 'pending';
      }
      if (typeof extras?.hasNationalId === 'boolean') {
        updatePayload.hasNationalId = extras.hasNationalId;
      }
      if (extras?.photoUrl) {
        updatePayload.photoUrl = extras.photoUrl;
      }
      if (extras?.coverPhotoUrl) {
        updatePayload.coverPhotoUrl = extras.coverPhotoUrl;
      }
      await updateDoc(ref, updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        uid: user.uid,
        displayName: finalName,
        governorate: safeTrim(governorate, 80),
        city: safeTrim(city, 80),
        roles: validRoles,
        verificationStatus: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (accountType && VALID_ACCOUNT_TYPES.has(accountType)) {
        createPayload.accountType = accountType;
      }
      if (extras?.jobSpecialty) {
        createPayload.jobSpecialty = safeTrim(extras.jobSpecialty, 80);
      }
      if (typeof extras?.hasNationalId === 'boolean') {
        createPayload.hasNationalId = extras.hasNationalId;
      }
      if (extras?.photoUrl) {
        createPayload.photoUrl = extras.photoUrl;
      }
      if (extras?.coverPhotoUrl) {
        createPayload.coverPhotoUrl = extras.coverPhotoUrl;
      }
      await setDoc(ref, createPayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveUserAvatarUrl(
  user: User,
  photoUrl: string,
  fallbackDisplayName: string,
  fallbackRoles: UserRole[],
  fallbackCity: string,
  accountType?: AccountType | null
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        photoUrl,
        updatedAt: serverTimestamp(),
      });
    } else {
      await saveUserPublicDoc(
        user,
        fallbackDisplayName || user.displayName || 'مستخدم فرصة',
        fallbackRoles,
        'جنوب سيناء',
        fallbackCity || 'طور سيناء',
        accountType ?? 'buyer',
        { photoUrl, verificationStatus: 'pending' }
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveUserCoverUrl(
  user: User,
  coverPhotoUrl: string,
  fallbackDisplayName: string,
  fallbackRoles: UserRole[],
  fallbackCity: string,
  accountType?: AccountType | null
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        coverPhotoUrl,
        updatedAt: serverTimestamp(),
      });
    } else {
      await saveUserPublicDoc(
        user,
        fallbackDisplayName || user.displayName || 'مستخدم فرصة',
        fallbackRoles,
        'جنوب سيناء',
        fallbackCity || 'طور سيناء',
        accountType ?? 'buyer',
        { coverPhotoUrl, verificationStatus: 'pending' }
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveUserPrivateProfile(
  user: User,
  profile: JobSeekerProfile,
  roles: UserRole[],
  accountType?: AccountType | null
): Promise<void> {
  const normalizedPhone = normalizeEgyptPhone(profile.phone);
  if (!isValidEgyptPhone(normalizedPhone)) {
    throw new Error('رقم الهاتف يجب أن يكون مصرياً صحيحاً مكوناً من 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015.');
  }
  const cleanFullName = safeTrim(profile.fullName, 120);
  if (cleanFullName.length < 3) {
    throw new Error('الاسم الكامل يجب ألا يقل عن 3 أحرف.');
  }

  await saveUserPublicDoc(user, cleanFullName, roles, profile.governorate, profile.city, accountType, {
    jobSpecialty: profile.jobSpecialty,
  });

  const path = `users/${user.uid}/private/profile`;
  try {
    const payload: Record<string, unknown> = {
      uid: user.uid,
      fullName: cleanFullName,
      phone: normalizedPhone,
      email: safeTrim(user.email ?? '', 150),
      governorate: safeTrim(profile.governorate, 80),
      city: safeTrim(profile.city, 80),
      district: safeTrim(profile.district, 100),
      profession: safeTrim(profile.profession, 120),
      skills: safeTrim(profile.skills, 600),
      experience: safeTrim(profile.experience, 600),
      qualification: safeTrim(profile.qualification, 200),
      cvSummary: safeTrim(profile.cvSummary, LIMITS.CV_SUMMARY_MAX),
      cvFileName: safeTrim(profile.cvFileName, 200),
      hasOptionalPhoto: Boolean(profile.hasOptionalPhoto),
      jobSpecialty: safeTrim(profile.jobSpecialty, 80),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', user.uid, 'private', 'profile'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---- Favorite Jobs (Firestore subcollection) ----
export async function fetchMyFavoriteJobIds(uid: string): Promise<string[]> {
  assertValidId(uid);
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'favoriteJobs'), limit(100))
    );
    return snap.docs.map((d) => d.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/favoriteJobs`);
  }
}

export async function setFavoriteJobInFirestore(
  uid: string,
  jobId: string,
  isFavorite: boolean
): Promise<void> {
  assertValidId(uid);
  assertValidId(jobId);
  const path = `users/${uid}/favoriteJobs/${jobId}`;
  try {
    const ref = doc(db, 'users', uid, 'favoriteJobs', jobId);
    if (isFavorite) {
      await setDoc(ref, { jobId, createdAt: serverTimestamp() });
    } else {
      await deleteDoc(ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---- Shopping Cart (Firestore subcollection) ----
export async function fetchMyCart(uid: string): Promise<CartItem[]> {
  assertValidId(uid);
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'cart'), limit(50))
    );
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          productId: String(data.productId ?? d.id),
          quantity: Math.max(1, Math.min(99, Number(data.quantity ?? 1))),
        };
      })
      .filter((item) => Boolean(item.productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/cart`);
  }
}

export async function setCartItemQtyInFirestore(
  uid: string,
  productId: string,
  quantity: number
): Promise<void> {
  assertValidId(uid);
  assertValidId(productId);
  const path = `users/${uid}/cart/${productId}`;
  try {
    const ref = doc(db, 'users', uid, 'cart', productId);
    if (quantity <= 0) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        productId,
        quantity: Math.min(99, Math.max(1, Math.round(quantity))),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function clearCartInFirestore(uid: string, productIds: string[]): Promise<void> {
  assertValidId(uid);
  if (productIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const productId of productIds.slice(0, 50)) {
      if (VALID_DOC_ID_REGEX.test(productId)) {
        batch.delete(doc(db, 'users', uid, 'cart', productId));
      }
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/cart`);
  }
}

// ---- Jobs (Cursor-based pagination) ----
export async function fetchJobsPage(
  pageSize = JOBS_PAGE_SIZE,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedResult<FirestoreJobRecord>> {
  const safeSize = Math.min(Math.max(1, pageSize), 30);
  try {
    const q = cursor
      ? query(
          collection(db, 'jobs'),
          where('status', '==', 'active'),
          orderBy('createdAt', 'desc'),
          startAfter(cursor),
          limit(safeSize + 1)
        )
      : query(
          collection(db, 'jobs'),
          where('status', '==', 'active'),
          orderBy('createdAt', 'desc'),
          limit(safeSize + 1)
        );
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > safeSize;
    const pageDocs = hasMore ? snap.docs.slice(0, safeSize) : snap.docs;
    return {
      items: pageDocs.map(mapJobDoc),
      lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
    };
  } catch (err) {
    if (isMissingIndexError(err) && !cursor) {
      console.warn('Jobs composite index missing; run `firebase deploy --only firestore:indexes`.');
      const fallbackSnap = await getDocs(
        query(collection(db, 'jobs'), where('status', '==', 'active'), limit(safeSize))
      );
      const sorted = fallbackSnap.docs
        .slice()
        .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt));
      return {
        items: sorted.map(mapJobDoc),
        lastDoc: null,
        hasMore: false,
        indexPending: true,
      };
    }
    handleFirestoreError(err, OperationType.LIST, 'jobs');
  }
}

export async function createFirestoreJob(
  user: User,
  job: JobListing
): Promise<FirestoreJobRecord> {
  if (!Number.isFinite(job.salaryEgp) || job.salaryEgp <= 0) {
    throw new Error('الراتب حقل إجباري ويجب أن يكون أكبر من صفر.');
  }
  const title = safeTrim(job.title, LIMITS.TITLE_MAX);
  const employerName = safeTrim(job.employerName, LIMITS.EMPLOYER_MAX);
  const description = safeTrim(job.description, LIMITS.DESC_JOB_MAX);
  if (title.length < LIMITS.TITLE_MIN) throw new Error('المسمى الوظيفي قصير جداً.');
  if (employerName.length < LIMITS.EMPLOYER_MIN) throw new Error('اسم جهة العمل مطلوب.');
  if (description.length < LIMITS.DESC_JOB_MIN) throw new Error('تفاصيل الوظيفة يجب ألا تقل عن 15 حرفاً.');

  const jobRef = doc(collection(db, 'jobs'));
  try {
    await setDoc(jobRef, {
      ownerId: user.uid,
      title,
      employerName,
      employerVerified: false,
      employerRating: 0,
      category: safeTrim(job.category || 'خدمات', 80),
      jobType: job.jobType,
      governorate: safeTrim(job.governorate || 'جنوب سيناء', 80),
      city: safeTrim(job.city || 'طور سيناء', LIMITS.CITY_MAX),
      district: safeTrim(job.district, 100),
      salaryEgp: Number(job.salaryEgp),
      salaryPeriod: job.salaryPeriod,
      workHours: safeTrim(job.workHours, 120),
      ageRequirement: safeTrim(job.ageRequirement, 100),
      experienceRequired: safeTrim(job.experienceRequired, 200),
      workersNeeded: Math.max(1, Math.min(500, Math.round(job.workersNeeded || 1))),
      description,
      applicantsCount: 0,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...job,
      id: jobRef.id,
      ownerId: user.uid,
      employerVerified: false,
      employerRating: 0,
      applicantsCount: 0,
      postedAt: 'الآن',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `jobs/${jobRef.id}`);
  }
}

// ---- Job Applications (Atomic batch with counter increment) ----
export async function fetchMyApplications(uid: string): Promise<JobApplication[]> {
  try {
    const q = query(
      collection(db, 'jobApplications'),
      where('applicantId', '==', uid),
      limit(BOUNDED_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .slice()
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          jobId: String(d.jobId ?? ''),
          jobTitle: String(d.jobTitle ?? ''),
          employerName: String(d.employerName ?? ''),
          salaryEgp: Number(d.salaryEgp ?? 0),
          note: d.note ? String(d.note) : undefined,
          appliedAt: formatTimestampArabic(d.createdAt),
          status: (d.status ?? 'قيد المراجعة') as JobApplication['status'],
        };
      });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'jobApplications');
  }
}

export async function submitFirestoreApplication(
  user: User,
  job: FirestoreJobRecord,
  applicantName: string,
  note: string
): Promise<JobApplication> {
  const applicationId = `${job.id}_${user.uid}`;
  const appRef = doc(db, 'jobApplications', applicationId);
  const jobRef = doc(db, 'jobs', job.id);
  const cleanName = safeTrim(applicantName || user.displayName || 'متقدم فرصة', 120);
  const cleanNote = safeTrim(note, LIMITS.NOTE_MAX);

  try {
    const existingSnap = await getDoc(appRef);
    if (existingSnap.exists()) {
      throw new Error('لقد قمت بالتقديم على هذه الوظيفة مسبقاً.');
    }

    const batch = writeBatch(db);
    const payload: Record<string, unknown> = {
      applicantId: user.uid,
      jobId: job.id,
      jobOwnerId: job.ownerId,
      jobTitle: safeTrim(job.title, 150),
      employerName: safeTrim(job.employerName, 120),
      salaryEgp: Number(job.salaryEgp),
      applicantName: cleanName.length >= 2 ? cleanName : 'متقدم فرصة',
      note: cleanNote,
      status: 'قيد المراجعة',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(appRef, payload);
    batch.update(jobRef, {
      applicantsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      id: applicationId,
      jobId: job.id,
      jobTitle: job.title,
      employerName: job.employerName,
      salaryEgp: job.salaryEgp,
      note: cleanNote || undefined,
      appliedAt: 'الآن',
      status: 'قيد المراجعة',
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('مسبقاً')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `jobApplications/${applicationId}`);
  }
}

// ---- Stores & Products (Cursor-based pagination) ----
export async function fetchStores(): Promise<FirestoreStoreRecord[]> {
  try {
    const q = query(
      collection(db, 'stores'),
      where('ownerId', '!=', ''),
      limit(BOUNDED_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(d.ownerId ?? ''),
        name: String(d.name ?? ''),
        ownerName: String(d.ownerName ?? ''),
        specialty: (d.specialty ?? 'متجر متنوع') as Storefront['specialty'],
        governorate: String(d.governorate ?? ''),
        city: String(d.city ?? ''),
        rating: Number(d.rating ?? 0),
        reviewsCount: Number(d.reviewsCount ?? 0),
        verified: Boolean(d.verified),
        description: String(d.description ?? ''),
        accentHue: 'sky',
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'stores');
  }
}

async function ensureUserStorefront(
  user: User,
  storeName: string,
  specialty: ProductCategory,
  governorate: string,
  city: string
): Promise<{ storeId: string; storeName: string; isNew: boolean; record?: FirestoreStoreRecord }> {
  const storeId = `store_${user.uid}`;
  const storeRef = doc(db, 'stores', storeId);
  try {
    const snap = await getDoc(storeRef);
    if (snap.exists()) {
      return { storeId, storeName: String(snap.data().name ?? storeName), isNew: false };
    }
    const cleanStoreName = safeTrim(storeName || `متجر ${user.displayName ?? 'فرصة'}`, 120);
    const finalName = cleanStoreName.length >= 2 ? cleanStoreName : 'متجر فرصة';
    const ownerName = safeTrim(user.displayName ?? 'بائع فرصة', 100);
    const safeGov = safeTrim(governorate || 'جنوب سيناء', 80);
    const safeCity = safeTrim(city || 'طور سيناء', 80);
    await setDoc(storeRef, {
      ownerId: user.uid,
      name: finalName,
      ownerName: ownerName.length >= 2 ? ownerName : 'بائع فرصة',
      specialty,
      governorate: safeGov,
      city: safeCity,
      description: 'متجر عضو مسجل في سوق فرصة.',
      rating: 0,
      reviewsCount: 0,
      verified: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      storeId,
      storeName: finalName,
      isNew: true,
      record: {
        id: storeId,
        ownerId: user.uid,
        name: finalName,
        ownerName: ownerName.length >= 2 ? ownerName : 'بائع فرصة',
        specialty,
        governorate: safeGov,
        city: safeCity,
        description: 'متجر عضو مسجل في سوق فرصة.',
        rating: 0,
        reviewsCount: 0,
        verified: false,
        accentHue: 'sky',
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `stores/${storeId}`);
  }
}

export async function fetchProductsPage(
  pageSize = PRODUCTS_PAGE_SIZE,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedResult<FirestoreProductRecord>> {
  const safeSize = Math.min(Math.max(1, pageSize), 30);
  try {
    const q = cursor
      ? query(
          collection(db, 'products'),
          where('status', '==', 'active'),
          orderBy('createdAt', 'desc'),
          startAfter(cursor),
          limit(safeSize + 1)
        )
      : query(
          collection(db, 'products'),
          where('status', '==', 'active'),
          orderBy('createdAt', 'desc'),
          limit(safeSize + 1)
        );
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > safeSize;
    const pageDocs = hasMore ? snap.docs.slice(0, safeSize) : snap.docs;
    return {
      items: pageDocs.map(mapProductDoc),
      lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
    };
  } catch (err) {
    if (isMissingIndexError(err) && !cursor) {
      console.warn('Products composite index missing; run `firebase deploy --only firestore:indexes`.');
      const fallbackSnap = await getDocs(
        query(collection(db, 'products'), where('status', '==', 'active'), limit(safeSize))
      );
      const sorted = fallbackSnap.docs
        .slice()
        .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt));
      return {
        items: sorted.map(mapProductDoc),
        lastDoc: null,
        hasMore: false,
        indexPending: true,
      };
    }
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export async function createFirestoreProduct(
  user: User,
  product: MarketProduct
): Promise<{ product: FirestoreProductRecord; newStore?: FirestoreStoreRecord }> {
  if (!Number.isFinite(product.priceEgp) || product.priceEgp <= 0) {
    throw new Error('السعر حقل إجباري ويجب أن يكون أكبر من صفر.');
  }
  const description = safeTrim(product.description, LIMITS.DESC_PRODUCT_MAX);
  if (description.length < LIMITS.DESC_PRODUCT_MIN) {
    throw new Error('وصف المنتج يجب ألا يقل عن 10 أحرف.');
  }

  const ensuredStore = await ensureUserStorefront(
    user,
    product.storeName,
    product.category,
    product.governorate,
    product.city
  );

  const productRef = doc(collection(db, 'products'));
  try {
    await setDoc(productRef, {
      ownerId: user.uid,
      storeId: ensuredStore.storeId,
      storeName: ensuredStore.storeName,
      title: safeTrim(product.title, LIMITS.TITLE_MAX),
      category: product.category,
      priceEgp: Number(product.priceEgp),
      quantity: Math.max(1, Math.min(100000, Math.round(product.quantity || 1))),
      governorate: safeTrim(product.governorate || 'جنوب سيناء', 80),
      city: safeTrim(product.city || 'طور سيناء', 80),
      description,
      rating: 0,
      reviewsCount: 0,
      sellerVerified: false,
      fallbackIcon: product.fallbackIcon || 'gift',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      product: {
        ...product,
        id: productRef.id,
        ownerId: user.uid,
        storeId: ensuredStore.storeId,
        storeName: ensuredStore.storeName,
        rating: 0,
        reviewsCount: 0,
        sellerVerified: false,
        postedAt: 'الآن',
      },
      newStore: ensuredStore.isNew ? ensuredStore.record : undefined,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${productRef.id}`);
  }
}

// ---- Community Social Posts (Cursor-based pagination + atomic likes) ----
export async function fetchPostsPage(
  pageSize = POSTS_PAGE_SIZE,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedResult<FirestorePostRecord>> {
  const safeSize = Math.min(Math.max(1, pageSize), 25);
  try {
    const q = cursor
      ? query(
          collection(db, 'posts'),
          where('status', '==', 'active'),
          orderBy('createdAt', 'desc'),
          startAfter(cursor),
          limit(safeSize + 1)
        )
      : query(
          collection(db, 'posts'),
          where('status', '==', 'active'),
          orderBy('createdAt', 'desc'),
          limit(safeSize + 1)
        );
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > safeSize;
    const pageDocs = hasMore ? snap.docs.slice(0, safeSize) : snap.docs;
    return {
      items: pageDocs.map(mapPostDoc),
      lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
    };
  } catch (err) {
    if (isMissingIndexError(err) && !cursor) {
      console.warn('Posts composite index missing; run `firebase deploy --only firestore:indexes`.');
      const fallbackSnap = await getDocs(
        query(collection(db, 'posts'), where('status', '==', 'active'), limit(safeSize))
      );
      const sorted = fallbackSnap.docs
        .slice()
        .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt));
      return {
        items: sorted.map(mapPostDoc),
        lastDoc: null,
        hasMore: false,
        indexPending: true,
      };
    }
    handleFirestoreError(err, OperationType.LIST, 'posts');
  }
}

export interface CreatePostOptions {
  authorAvatar?: string | null;
  postType?: 'general' | 'seller';
  governorate?: string;
  city?: string;
  mediaType?: 'image' | 'video';
  mediaUrl?: string;
  mediaUrls?: string[];
  priceEgp?: number;
  contactPhone?: string;
  linkedTab?: AppTab;
  linkedLabel?: string;
}

export async function createFirestorePost(
  user: User,
  content: string,
  authorName: string,
  authorRole: string,
  location: string,
  options?: CreatePostOptions
): Promise<FirestorePostRecord> {
  const cleanContent = safeTrim(content, 1500);
  if (cleanContent.length < 5) {
    throw new Error('اكتب منشوراً لا يقل عن 5 أحرف.');
  }
  const cleanAuthor = safeTrim(authorName || user.displayName || 'مستخدم فرصة', 120);
  const cleanRole = safeTrim(authorRole || 'عضو', 80);
  const gov = options?.governorate ? safeTrim(options.governorate, 80) : undefined;
  const cty = options?.city ? safeTrim(options.city, 80) : undefined;
  const defaultLoc = safeTrim(location || 'طور سيناء', 120);
  const cleanLocation = gov ? (cty ? `${gov} · ${cty}` : gov) : defaultLoc;

  const postType: 'general' | 'seller' = options?.postType === 'seller' ? 'seller' : 'general';
  const cleanPhone = options?.contactPhone ? safeTrim(options.contactPhone, 25) : undefined;
  const cleanPrice =
    options?.priceEgp && Number.isFinite(options.priceEgp) && options.priceEgp > 0
      ? Math.round(options.priceEgp)
      : undefined;
  const postRef = doc(collection(db, 'posts'));
  try {
    const payload: Record<string, unknown> = {
      authorId: user.uid,
      authorName: cleanAuthor.length >= 2 ? cleanAuthor : 'مستخدم فرصة',
      authorRole: cleanRole.length >= 2 ? cleanRole : 'عضو',
      location: cleanLocation.length >= 2 ? cleanLocation : 'طور سيناء',
      content: cleanContent,
      postType,
      likesCount: 0,
      commentsCount: 0,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (gov) {
      payload.governorate = gov;
    }
    if (cty) {
      payload.city = cty;
    }
    if (options?.authorAvatar) {
      payload.authorAvatar = options.authorAvatar;
    }
    const cleanMediaUrls =
      options?.mediaUrls && options.mediaUrls.length > 0
        ? options.mediaUrls.slice(0, 4)
        : undefined;
    const primaryMediaUrl = options?.mediaUrl || cleanMediaUrls?.[0];
    const resolvedMediaType =
      options?.mediaType || (cleanMediaUrls ? 'image' : undefined);

    if (resolvedMediaType && primaryMediaUrl) {
      payload.mediaType = resolvedMediaType;
      payload.mediaUrl = primaryMediaUrl;
    }
    if (cleanMediaUrls && cleanMediaUrls.length > 0) {
      payload.mediaUrls = cleanMediaUrls;
    }
    if (cleanPrice) {
      payload.priceEgp = cleanPrice;
    }
    if (cleanPhone) {
      payload.contactPhone = cleanPhone;
    }
    if (options?.linkedTab) {
      payload.linkedTab = options.linkedTab;
      payload.linkedLabel = safeTrim(options.linkedLabel || 'فتح القسم', 80);
    }
    await setDoc(postRef, payload);
    return {
      id: postRef.id,
      authorId: user.uid,
      authorName: String(payload.authorName),
      authorAvatar: options?.authorAvatar || undefined,
      authorRole: String(payload.authorRole),
      location: String(payload.location),
      governorate: gov,
      city: cty,
      content: cleanContent,
      postedAt: 'الآن',
      likes: 0,
      comments: 0,
      postType,
      mediaType: resolvedMediaType,
      mediaUrl: primaryMediaUrl,
      mediaUrls: cleanMediaUrls,
      priceEgp: cleanPrice,
      contactPhone: cleanPhone,
      linkedTab: options?.linkedTab,
      linkedLabel: options?.linkedTab ? String(payload.linkedLabel) : undefined,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `posts/${postRef.id}`);
  }
}

export interface UpdatePostInput {
  content: string;
  governorate: string;
  city?: string;
  priceEgp?: number;
  contactPhone?: string;
}

export async function updateFirestorePost(
  postId: string,
  input: UpdatePostInput
): Promise<{
  content: string;
  location: string;
  governorate: string;
  city: string;
  priceEgp?: number;
  contactPhone?: string;
}> {
  assertValidId(postId);
  const cleanContent = safeTrim(input.content, 1500);
  if (cleanContent.length < 5) {
    throw new Error('اكتب نصاً واضحاً للمنشور (5 أحرف على الأقل).');
  }
  const gov = safeTrim(input.governorate || 'القاهرة', 80);
  const cty = safeTrim(input.city || '', 80);
  const location = safeTrim(cty ? `${gov} · ${cty}` : gov, 120);

  const payload: Record<string, unknown> = {
    content: cleanContent,
    location,
    governorate: gov,
    city: cty,
    updatedAt: serverTimestamp(),
  };

  let cleanPrice: number | undefined;
  if (input.priceEgp !== undefined && Number.isFinite(input.priceEgp) && input.priceEgp > 0) {
    cleanPrice = Math.round(input.priceEgp);
    payload.priceEgp = cleanPrice;
  }

  let cleanPhone: string | undefined;
  if (input.contactPhone !== undefined && input.contactPhone.trim().length > 0) {
    cleanPhone = safeTrim(input.contactPhone, 25);
    payload.contactPhone = cleanPhone;
  }

  try {
    await updateDoc(doc(db, 'posts', postId), payload);
    return {
      content: cleanContent,
      location,
      governorate: gov,
      city: cty,
      priceEgp: cleanPrice,
      contactPhone: cleanPhone,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function deleteFirestorePostWithComments(postId: string): Promise<void> {
  assertValidId(postId);
  try {
    const commentsSnap = await getDocs(collection(db, 'posts', postId, 'comments'));
    const commentDocs = commentsSnap.docs;
    const CHUNK_SIZE = 450;
    for (let i = 0; i < commentDocs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      for (const cDoc of commentDocs.slice(i, i + CHUNK_SIZE)) {
        batch.delete(cDoc.ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'posts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function fetchMyLikedPostIdsForPage(
  uid: string,
  postIds: string[]
): Promise<string[]> {
  assertValidId(uid);
  if (postIds.length === 0) return [];
  const checks = await Promise.allSettled(
    postIds.slice(0, 25).map(async (postId) => {
      if (!VALID_DOC_ID_REGEX.test(postId)) return null;
      const snap = await getDoc(doc(db, 'posts', postId, 'likes', uid));
      return snap.exists() ? postId : null;
    })
  );
  return checks
    .filter((r): r is PromiseFulfilledResult<string | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((id): id is string => Boolean(id));
}

export async function togglePostLikeAtomic(
  user: User,
  postId: string,
  currentlyLiked: boolean
): Promise<void> {
  assertValidId(postId);
  const postRef = doc(db, 'posts', postId);
  const likeRef = doc(db, 'posts', postId, 'likes', user.uid);
  try {
    const batch = writeBatch(db);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(postRef, {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(likeRef, {
        userId: user.uid,
        createdAt: serverTimestamp(),
      });
      batch.update(postRef, {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `posts/${postId}/likes/${user.uid}`);
  }
}

export async function fetchPostComments(postId: string): Promise<PostComment[]> {
  assertValidId(postId);
  try {
    const snap = await getDocs(
      query(collection(db, 'posts', postId, 'comments'), limit(50))
    );
    return snap.docs
      .slice()
      .sort((a, b) => toMillis(a.data().createdAt) - toMillis(b.data().createdAt))
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          postId,
          authorId: String(d.authorId ?? ''),
          authorName: String(d.authorName ?? 'مستخدم فرصة'),
          authorAvatar: d.authorAvatar ? String(d.authorAvatar) : undefined,
          text: String(d.text ?? ''),
          createdAt: formatTimestampArabic(d.createdAt),
        };
      });
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      throw new Error(
        'قراءة التعليقات متوقفة حالياً لأن قواعد Firestore لا تتضمن قاعدة التعليقات بعد.'
      );
    }
    handleFirestoreError(err, OperationType.LIST, `posts/${postId}/comments`);
  }
}

export async function createPostComment(
  user: User,
  postId: string,
  text: string,
  authorName: string,
  authorAvatar?: string | null
): Promise<PostComment> {
  assertValidId(postId);
  const cleanText = safeTrim(text, 600);
  if (!cleanText) {
    throw new Error('اكتب نص التعليق أولاً.');
  }
  const cleanAuthor = safeTrim(authorName || user.displayName || 'مستخدم فرصة', 120);
  const finalAuthor = cleanAuthor.length >= 2 ? cleanAuthor : 'مستخدم فرصة';
  const commentRef = doc(collection(db, 'posts', postId, 'comments'));
  try {
    const payload: Record<string, unknown> = {
      postId,
      authorId: user.uid,
      authorName: finalAuthor,
      text: cleanText,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (authorAvatar) {
      payload.authorAvatar = authorAvatar;
    }
    await setDoc(commentRef, payload);
    return {
      id: commentRef.id,
      postId,
      authorId: user.uid,
      authorName: finalAuthor,
      authorAvatar: authorAvatar || undefined,
      text: cleanText,
      createdAt: 'الآن',
    };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      throw new Error(
        'حفظ التعليق متوقف حالياً لأن قواعد Firestore لا تتضمن قاعدة التعليقات بعد.'
      );
    }
    handleFirestoreError(err, OperationType.CREATE, `posts/${postId}/comments/${commentRef.id}`);
  }
}

// ---- Orders ----
export async function fetchMyOrders(uid: string): Promise<MarketOrder[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      where('buyerId', '==', uid),
      limit(BOUNDED_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .slice()
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((docSnap) => {
        const d = docSnap.data();
        const rawStatus = String(d.status ?? 'تم استلام الطلب');
        const status: MarketOrder['status'] =
          rawStatus === 'جاري التجهيز'
            ? 'جاري التجهيز'
            : rawStatus === 'تم التسليم'
            ? 'تم التسليم'
            : rawStatus === 'ملغي'
            ? 'ملغي'
            : 'تم استلام الطلب';
        return {
          id: docSnap.id,
          items: [
            {
              productId: docSnap.id,
              title: String(d.summary ?? 'طلب شراء'),
              priceEgp: Number(d.totalEgp ?? 0),
              quantity: 1,
            },
          ],
          totalEgp: Number(d.totalEgp ?? 0),
          paymentMethod: 'نقداً عند الاستلام',
          status,
          createdAt: formatTimestampArabic(d.createdAt),
          deliveryCity: String(d.deliveryCity ?? ''),
        };
      });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function createFirestoreOrder(
  user: User,
  items: { productId: string; title: string; priceEgp: number; quantity: number }[],
  deliveryCity: string
): Promise<MarketOrder> {
  const totalEgp = items.reduce((sum, i) => sum + i.priceEgp * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const summary = safeTrim(items.map((i) => `${i.title} ×${i.quantity}`).join('، '), 500);
  const orderRef = doc(collection(db, 'orders'));
  try {
    await setDoc(orderRef, {
      buyerId: user.uid,
      itemCount: Math.max(1, Math.min(100, itemCount)),
      summary: summary || 'طلب شراء من سوق فرصة',
      totalEgp: Number(totalEgp),
      paymentMethod: 'نقداً عند الاستلام',
      status: 'تم استلام الطلب',
      deliveryCity: safeTrim(deliveryCity || 'طور سيناء', 150),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: orderRef.id,
      items,
      totalEgp,
      paymentMethod: 'نقداً عند الاستلام',
      status: 'تم استلام الطلب',
      createdAt: 'الآن',
      deliveryCity,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${orderRef.id}`);
  }
}

// ---- Available Couriers ----
export async function fetchAvailableCouriers(): Promise<CourierProfile[]> {
  try {
    const q = query(
      collection(db, 'couriers'),
      where('available', '==', true),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: String(d.name ?? 'مندوب فرصة'),
        phoneMasked: 'متاح بعد قبول العرض',
        city: String(d.city ?? ''),
        rating: Number(d.rating ?? 0),
        completedTrips: Number(d.completedTrips ?? 0),
        motorcycleModel: String(d.motorcycleModel ?? ''),
        motorcycleColor: String(d.motorcycleColor ?? ''),
        plateNumber: String(d.plateNumber ?? ''),
        licenseVerified: Boolean(d.licenseVerified),
        phoneVerified: true,
        available: Boolean(d.available),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'couriers');
  }
}

// ---- Delivery Requests & Bids ----
export async function fetchOpenDeliveryRequests(): Promise<FirestoreDeliveryRecord[]> {
  try {
    const q = query(
      collection(db, 'deliveryRequests'),
      where('status', '==', 'مفتوح للعروض'),
      limit(20)
    );
    const snap = await getDocs(q);
    const sortedDocs = snap.docs
      .slice()
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt));
    const results: FirestoreDeliveryRecord[] = [];
    for (const docSnap of sortedDocs) {
      const d = docSnap.data();
      let bids: DeliveryBid[] = [];
      try {
        const bidsSnap = await getDocs(
          query(collection(db, 'deliveryRequests', docSnap.id, 'bids'), limit(15))
        );
        bids = bidsSnap.docs.map((bSnap) => {
          const bd = bSnap.data();
          return {
            id: bSnap.id,
            courierId: String(bd.courierId ?? ''),
            courierName: String(bd.courierName ?? ''),
            courierRating: Number(bd.courierRating ?? 0),
            priceEgp: Number(bd.priceEgp ?? 0),
            distanceKm: Number(bd.distanceKm ?? 0),
            etaMinutes: Number(bd.etaMinutes ?? 15),
            note: String(bd.note ?? ''),
            createdAt: formatTimestampArabic(bd.createdAt),
          };
        });
      } catch (bidErr) {
        handleFirestoreError(bidErr, OperationType.LIST, `deliveryRequests/${docSnap.id}/bids`);
      }
      results.push({
        id: docSnap.id,
        customerId: String(d.customerId ?? ''),
        customerName: String(d.customerName ?? ''),
        pickupLocation: String(d.pickupLocation ?? ''),
        dropoffLocation: String(d.dropoffLocation ?? ''),
        city: String(d.city ?? ''),
        itemDescription: String(d.itemDescription ?? ''),
        suggestedPriceEgp: Number(d.suggestedPriceEgp ?? 0),
        cashOnDeliveryAmountEgp: Number(d.cashOnDeliveryAmountEgp ?? 0),
        paymentMethod: 'نقداً عند الاستلام',
        status: d.status === 'تم تعيين المندوب' ? 'تم تعيين المندوب' : 'مفتوح للعروض',
        acceptedBidId: d.acceptedBidId ? String(d.acceptedBidId) : undefined,
        bids,
        postedAt: formatTimestampArabic(d.createdAt),
      });
    }
    return results;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'deliveryRequests');
  }
}

export async function createFirestoreDeliveryRequest(
  user: User,
  req: DeliveryRequest
): Promise<FirestoreDeliveryRecord> {
  const ref = doc(collection(db, 'deliveryRequests'));
  try {
    await setDoc(ref, {
      customerId: user.uid,
      customerName: safeTrim(req.customerName || user.displayName || 'عميل فرصة', 120),
      pickupLocation: safeTrim(req.pickupLocation, 220),
      dropoffLocation: safeTrim(req.dropoffLocation, 220),
      city: safeTrim(req.city || 'طور سيناء', 80),
      itemDescription: safeTrim(req.itemDescription, 1000),
      suggestedPriceEgp: Math.max(1, Number(req.suggestedPriceEgp)),
      cashOnDeliveryAmountEgp: Math.max(0, Number(req.cashOnDeliveryAmountEgp || 0)),
      paymentMethod: 'نقداً عند الاستلام',
      status: 'مفتوح للعروض',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...req,
      id: ref.id,
      customerId: user.uid,
      bids: [],
      postedAt: 'الآن',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `deliveryRequests/${ref.id}`);
  }
}

export async function submitFirestoreBid(
  user: User,
  deliveryId: string,
  bid: DeliveryBid
): Promise<DeliveryBid> {
  const bidRef = doc(collection(db, 'deliveryRequests', deliveryId, 'bids'));
  try {
    await setDoc(bidRef, {
      courierId: user.uid,
      courierName: safeTrim(bid.courierName || user.displayName || 'مندوب فرصة', 120),
      courierRating: Math.min(5, Math.max(0, Number(bid.courierRating || 0))),
      priceEgp: Math.max(1, Number(bid.priceEgp)),
      distanceKm: Math.max(0, Math.min(500, Number(bid.distanceKm || 1))),
      etaMinutes: Math.max(1, Math.min(300, Math.round(bid.etaMinutes || 15))),
      note: safeTrim(bid.note, 400),
      createdAt: serverTimestamp(),
    });
    return {
      ...bid,
      id: bidRef.id,
      courierId: user.uid,
      createdAt: 'الآن',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `deliveryRequests/${deliveryId}/bids/${bidRef.id}`);
  }
}

export async function acceptFirestoreBid(deliveryId: string, bidId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'deliveryRequests', deliveryId), {
      status: 'تم تعيين المندوب',
      acceptedBidId: bidId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `deliveryRequests/${deliveryId}`);
  }
}

// ---- Notifications ----
export async function fetchMyNotifications(uid: string): Promise<AppNotification[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(BOUNDED_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .slice()
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: String(d.title ?? ''),
          body: String(d.body ?? ''),
          time: formatTimestampArabic(d.createdAt),
          read: Boolean(d.read),
          targetTab: (d.targetTab ?? 'account') as AppTab,
        };
      });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
  }
}

export async function createFirestoreNotification(
  user: User,
  title: string,
  body: string,
  targetTab: AppTab
): Promise<AppNotification> {
  const ref = doc(collection(db, 'notifications'));
  try {
    await setDoc(ref, {
      userId: user.uid,
      title: safeTrim(title, 160),
      body: safeTrim(body, 600),
      targetTab,
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: ref.id,
      title,
      body,
      time: 'الآن',
      read: false,
      targetTab,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `notifications/${ref.id}`);
  }
}

export async function markFirestoreNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

// ---- Jobs Near You (exact match by city + job category/type) ----
export async function fetchJobsNearYou(
  city: string,
  category: string,
  pageSize = 20
): Promise<{ items: FirestoreJobRecord[]; indexPending?: boolean }> {
  const safeCity = safeTrim(city, 80);
  const safeCategory = safeTrim(category, 80);
  if (!safeCity || !safeCategory) {
    return { items: [] };
  }
  const safeSize = Math.min(Math.max(1, pageSize), 40);
  try {
    const q = query(
      collection(db, 'jobs'),
      where('status', '==', 'active'),
      where('city', '==', safeCity),
      where('category', '==', safeCategory),
      orderBy('createdAt', 'desc'),
      limit(safeSize)
    );
    const snap = await getDocs(q);
    return { items: snap.docs.map(mapJobDoc) };
  } catch (err) {
    if (isMissingIndexError(err)) {
      console.warn('Jobs near you composite index missing; run `firebase deploy --only firestore:indexes`.');
      const fallbackSnap = await getDocs(
        query(collection(db, 'jobs'), where('status', '==', 'active'), limit(50))
      );
      const matched = fallbackSnap.docs
        .map(mapJobDoc)
        .filter((j) => j.city === safeCity && j.category === safeCategory)
        .slice(0, safeSize);
      return { items: matched, indexPending: true };
    }
    handleFirestoreError(err, OperationType.LIST, 'jobs');
  }
}

// ---- Verification Requests (National ID Only) ----
function mapVerificationDoc(docSnap: QueryDocumentSnapshot<DocumentData>): VerificationRequestRecord {
  const d = docSnap.data();
  const rawType = String(d.accountType ?? 'buyer') as SingleAccountType;
  const accountType: SingleAccountType = VALID_SINGLE_ACCOUNT_TYPES.has(rawType) ? rawType : 'buyer';
  const rawStatus = String(d.status ?? 'pending');
  const status: VerificationStatus =
    rawStatus === 'approved' ? 'approved' : rawStatus === 'rejected' ? 'rejected' : 'pending';
  return {
    uid: String(d.uid ?? docSnap.id),
    fullName: String(d.fullName ?? 'مستخدم فرصة'),
    email: String(d.email ?? ''),
    accountType,
    city: String(d.city ?? ''),
    jobSpecialty: String(d.jobSpecialty ?? ''),
    nationalIdUrl: d.nationalIdUrl ? String(d.nationalIdUrl) : undefined,
    nationalIdData: d.nationalIdData ? String(d.nationalIdData) : undefined,
    nationalIdFileName: String(d.nationalIdFileName ?? 'national_id.jpg'),
    status,
    rejectionReason: d.rejectionReason ? String(d.rejectionReason) : undefined,
    reviewedBy: d.reviewedBy ? String(d.reviewedBy) : undefined,
    submittedAt: formatTimestampArabic(d.updatedAt ?? d.createdAt),
    reviewedAt: d.reviewedAt ? formatTimestampArabic(d.reviewedAt) : undefined,
  };
}

export async function submitVerificationRequest(
  user: User,
  params: {
    fullName: string;
    accountType: SingleAccountType;
    city: string;
    jobSpecialty?: string;
    nationalId: UploadedVerificationResult;
  }
): Promise<void> {
  assertValidId(user.uid);
  if (!params.nationalId.url && !params.nationalId.dataUrl) {
    throw new Error('صورة البطاقة الشخصية مطلوبة لإتمام التسجيل.');
  }

  const reqRef = doc(db, 'verificationRequests', user.uid);
  const path = `verificationRequests/${user.uid}`;
  try {
    const existing = await getDoc(reqRef);
    const payload: Record<string, unknown> = {
      uid: user.uid,
      fullName: safeTrim(params.fullName || user.displayName || 'مستخدم فرصة', 120),
      email: safeTrim(user.email ?? '', 150),
      city: safeTrim(params.city, 80),
      jobSpecialty: safeTrim(params.jobSpecialty ?? '', 80),
      nationalIdFileName: safeTrim(params.nationalId.fileName, 150) || 'national_id.jpg',
      status: 'pending',
      updatedAt: serverTimestamp(),
    };
    if (params.nationalId.url) {
      payload.nationalIdUrl = params.nationalId.url;
    } else if (params.nationalId.dataUrl) {
      payload.nationalIdData = params.nationalId.dataUrl;
    }

    if (existing.exists()) {
      await updateDoc(reqRef, payload);
    } else {
      payload.accountType = params.accountType;
      payload.createdAt = serverTimestamp();
      await setDoc(reqRef, payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchVerificationRequestsForAdmin(
  statusFilter: 'all' | VerificationStatus = 'pending'
): Promise<VerificationRequestRecord[]> {
  const byUid = new Map<string, VerificationRequestRecord>();
  let reqError: unknown = null;

  try {
    const q =
      statusFilter === 'all'
        ? query(collection(db, 'verificationRequests'), limit(50))
        : query(
            collection(db, 'verificationRequests'),
            where('status', '==', statusFilter),
            limit(50)
          );
    const snap = await getDocs(q);
    const sorted = snap.docs
      .slice()
      .sort(
        (a, b) =>
          toMillis(b.data().updatedAt ?? b.data().createdAt) -
          toMillis(a.data().updatedAt ?? a.data().createdAt)
      );
    for (const docSnap of sorted) {
      const mapped = mapVerificationDoc(docSnap);
      byUid.set(mapped.uid, mapped);
    }
  } catch (err) {
    reqError = err;
  }

  try {
    const usersQuery =
      statusFilter === 'all'
        ? query(collection(db, 'users'), limit(50))
        : query(
            collection(db, 'users'),
            where('verificationStatus', '==', statusFilter),
            limit(50)
          );
    const usersSnap = await getDocs(usersQuery);
    for (const uSnap of usersSnap.docs) {
      const d = uSnap.data();
      const uid = String(d.uid ?? uSnap.id);
      if (byUid.has(uid)) continue;
      const rawType = String(d.accountType ?? 'buyer') as SingleAccountType;
      const accountType: SingleAccountType = VALID_SINGLE_ACCOUNT_TYPES.has(rawType) ? rawType : 'buyer';
      const rawStatus = String(d.verificationStatus ?? 'pending');
      const status: VerificationStatus =
        rawStatus === 'approved' ? 'approved' : rawStatus === 'rejected' ? 'rejected' : 'pending';
      byUid.set(uid, {
        uid,
        fullName: String(d.displayName ?? 'مستخدم فرصة'),
        email: '',
        accountType,
        city: String(d.city ?? ''),
        jobSpecialty: String(d.jobSpecialty ?? ''),
        nationalIdFileName: d.hasNationalId ? 'national_id.jpg' : 'لم يتم رفع البطاقة بعد',
        status,
        rejectionReason: d.verificationNote ? String(d.verificationNote) : undefined,
        submittedAt: formatTimestampArabic(d.updatedAt ?? d.createdAt),
      });
    }
  } catch (usersErr) {
    if (reqError) {
      handleFirestoreError(usersErr, OperationType.LIST, 'users');
    }
  }

  return Array.from(byUid.values());
}

export async function reviewVerificationRequest(
  adminUser: User,
  targetUid: string,
  decision: 'approved' | 'rejected',
  rejectionReason = ''
): Promise<void> {
  assertValidId(targetUid);
  const cleanReason = safeTrim(rejectionReason, 500);
  const reqRef = doc(db, 'verificationRequests', targetUid);
  const userRef = doc(db, 'users', targetUid);
  const notifRef = doc(collection(db, 'notifications'));
  try {
    const [reqSnap, userSnap] = await Promise.all([getDoc(reqRef), getDoc(userRef)]);
    const batch = writeBatch(db);
    if (reqSnap.exists()) {
      const reqUpdate: Record<string, unknown> = {
        status: decision,
        reviewedBy: adminUser.uid,
        reviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (decision === 'rejected' && cleanReason) {
        reqUpdate.rejectionReason = cleanReason;
      } else if (decision === 'approved') {
        reqUpdate.rejectionReason = '';
      }
      batch.update(reqRef, reqUpdate);
    }

    if (userSnap.exists()) {
      batch.update(userRef, {
        verificationStatus: decision,
        verificationNote: decision === 'rejected' ? cleanReason : '',
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(notifRef, {
      userId: targetUid,
      title: decision === 'approved' ? 'تمت الموافقة على حسابك' : 'تم رفض طلب توثيق حسابك',
      body:
        decision === 'approved'
          ? 'تمت مراجعة صورة البطاقة الشخصية والموافقة على حسابك في منصة فرصة.'
          : cleanReason
          ? `سبب الرفض: ${cleanReason}`
          : 'يرجى مراجعة صورة البطاقة الشخصية وإعادة رفعها بوضوح من صفحة حسابي.',
      targetTab: 'account',
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `verificationRequests/${targetUid}`);
  }
}

// ---- Role Change Support Requests ----
function mapRoleChangeDoc(id: string, d: DocumentData): RoleChangeRequestRecord {
  const rawCurrent = String(d.currentType ?? 'buyer') as SingleAccountType;
  const rawRequested = String(d.requestedType ?? 'buyer') as SingleAccountType;
  const rawStatus = String(d.status ?? 'pending');
  return {
    uid: String(d.uid ?? id),
    fullName: String(d.fullName ?? 'مستخدم فرصة'),
    email: String(d.email ?? ''),
    currentType: VALID_SINGLE_ACCOUNT_TYPES.has(rawCurrent) ? rawCurrent : 'buyer',
    requestedType: VALID_SINGLE_ACCOUNT_TYPES.has(rawRequested) ? rawRequested : 'buyer',
    reason: String(d.reason ?? ''),
    status: rawStatus === 'approved' ? 'approved' : rawStatus === 'rejected' ? 'rejected' : 'pending',
    adminNote: d.adminNote ? String(d.adminNote) : undefined,
    reviewedBy: d.reviewedBy ? String(d.reviewedBy) : undefined,
    submittedAt: formatTimestampArabic(d.updatedAt ?? d.createdAt),
    reviewedAt: d.reviewedAt ? formatTimestampArabic(d.reviewedAt) : undefined,
  };
}

export async function fetchMyRoleChangeRequest(uid: string): Promise<RoleChangeRequestRecord | null> {
  assertValidId(uid);
  try {
    const snap = await getDoc(doc(db, 'roleChangeRequests', uid));
    if (!snap.exists()) return null;
    return mapRoleChangeDoc(snap.id, snap.data());
  } catch {
    return null;
  }
}

export async function submitRoleChangeRequest(
  user: User,
  params: {
    fullName: string;
    currentType: SingleAccountType;
    requestedType: SingleAccountType;
    reason: string;
  }
): Promise<RoleChangeRequestRecord> {
  assertValidId(user.uid);
  if (params.currentType === params.requestedType) {
    throw new Error('يرجى اختيار فئة مختلفة عن فئتك الحالية.');
  }
  const ref = doc(db, 'roleChangeRequests', user.uid);
  const path = `roleChangeRequests/${user.uid}`;
  const cleanName = safeTrim(params.fullName || user.displayName || 'مستخدم فرصة', 120);
  const cleanReason = safeTrim(params.reason, 500);
  try {
    const existing = await getDoc(ref);
    const payload: Record<string, unknown> = {
      uid: user.uid,
      fullName: cleanName.length >= 2 ? cleanName : 'مستخدم فرصة',
      email: safeTrim(user.email ?? '', 150),
      currentType: params.currentType,
      requestedType: params.requestedType,
      reason: cleanReason,
      status: 'pending',
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      payload.createdAt = serverTimestamp();
      await setDoc(ref, payload);
    }
    return {
      uid: user.uid,
      fullName: String(payload.fullName),
      email: String(payload.email),
      currentType: params.currentType,
      requestedType: params.requestedType,
      reason: cleanReason,
      status: 'pending',
      submittedAt: 'الآن',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchRoleChangeRequestsForAdmin(
  statusFilter: 'all' | VerificationStatus = 'pending'
): Promise<RoleChangeRequestRecord[]> {
  try {
    const q =
      statusFilter === 'all'
        ? query(collection(db, 'roleChangeRequests'), limit(50))
        : query(
            collection(db, 'roleChangeRequests'),
            where('status', '==', statusFilter),
            limit(50)
          );
    const snap = await getDocs(q);
    return snap.docs
      .slice()
      .sort(
        (a, b) =>
          toMillis(b.data().updatedAt ?? b.data().createdAt) -
          toMillis(a.data().updatedAt ?? a.data().createdAt)
      )
      .map((docSnap) => mapRoleChangeDoc(docSnap.id, docSnap.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'roleChangeRequests');
  }
}

export async function reviewRoleChangeRequest(
  adminUser: User,
  req: RoleChangeRequestRecord,
  decision: 'approved' | 'rejected',
  adminNote = ''
): Promise<void> {
  assertValidId(req.uid);
  const cleanNote = safeTrim(adminNote, 500);
  const reqRef = doc(db, 'roleChangeRequests', req.uid);
  const userRef = doc(db, 'users', req.uid);
  const notifRef = doc(collection(db, 'notifications'));
  try {
    const [reqSnap, userSnap] = await Promise.all([getDoc(reqRef), getDoc(userRef)]);
    const batch = writeBatch(db);
    if (reqSnap.exists()) {
      batch.update(reqRef, {
        status: decision,
        adminNote: cleanNote,
        reviewedBy: adminUser.uid,
        reviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (decision === 'approved' && userSnap.exists()) {
      batch.update(userRef, {
        accountType: req.requestedType,
        roles: [accountTypeToRole(req.requestedType)],
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(notifRef, {
      userId: req.uid,
      title:
        decision === 'approved'
          ? 'تم تغيير فئة حسابك'
          : 'تم رفض طلب تغيير الفئة',
      body:
        decision === 'approved'
          ? `تمت الموافقة على طلبك وتغيير فئة حسابك إلى «${getAccountTypeLabel(req.requestedType)}».`
          : cleanNote
          ? `ملاحظة فريق الدعم: ${cleanNote}`
          : 'تعذر تغيير فئة حسابك حالياً. يمكنك التواصل مع فريق الدعم لمزيد من التفاصيل.',
      targetTab: 'account',
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `roleChangeRequests/${req.uid}`);
  }
}

// ---- Feedback & Suggestions (Public community ratings, no PII) ----
export async function fetchFeedbacks(): Promise<FeedbackRecord[]> {
  try {
    const q = query(
      collection(db, 'feedbacks'),
      where('status', 'in', ['new', 'reviewed']),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .slice()
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((docSnap) => {
        const d = docSnap.data();
        const rawCat = String(d.category ?? 'رأي');
        const category: FeedbackCategory =
          rawCat === 'اقتراح' ||
          rawCat === 'رأي' ||
          rawCat === 'إبلاغ عن مشكلة' ||
          rawCat === 'أخرى'
            ? rawCat
            : 'رأي';
        return {
          id: docSnap.id,
          userId: String(d.userId ?? ''),
          authorName: String(d.authorName ?? 'مستخدم فرصة'),
          authorAvatar: d.authorAvatar ? String(d.authorAvatar) : undefined,
          rating: Math.min(5, Math.max(1, Math.round(Number(d.rating ?? 5)))),
          category,
          message: String(d.message ?? ''),
          status: d.status === 'reviewed' ? 'reviewed' : 'new',
          createdAt: formatTimestampArabic(d.createdAt),
        };
      });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'feedbacks');
  }
}

export async function submitFeedback(
  user: User,
  params: {
    authorName: string;
    authorAvatar?: string | null;
    rating: number;
    category: FeedbackCategory;
    message: string;
  }
): Promise<FeedbackRecord> {
  const cleanMsg = safeTrim(params.message, 1000);
  if (cleanMsg.length < 5) {
    throw new Error('اكتب رأيك أو اقتراحك (5 أحرف على الأقل).');
  }
  const safeRating = Math.min(5, Math.max(1, Math.round(params.rating)));
  const cleanAuthor = safeTrim(params.authorName || user.displayName || 'مستخدم فرصة', 120);
  const finalAuthor = cleanAuthor.length >= 2 ? cleanAuthor : 'مستخدم فرصة';
  const ref = doc(collection(db, 'feedbacks'));
  try {
    const payload: Record<string, unknown> = {
      userId: user.uid,
      authorName: finalAuthor,
      rating: safeRating,
      category: params.category,
      message: cleanMsg,
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.authorAvatar) {
      payload.authorAvatar = params.authorAvatar;
    }
    await setDoc(ref, payload);
    return {
      id: ref.id,
      userId: user.uid,
      authorName: finalAuthor,
      authorAvatar: params.authorAvatar || undefined,
      rating: safeRating,
      category: params.category,
      message: cleanMsg,
      status: 'new',
      createdAt: 'الآن',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `feedbacks/${ref.id}`);
  }
}

// ---- Support Team Messages (Private to owner and admin) ----
export async function fetchMySupportMessages(uid: string): Promise<SupportMessageRecord[]> {
  assertValidId(uid);
  try {
    const q = query(
      collection(db, 'supportMessages'),
      where('userId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .slice()
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((docSnap) => {
        const d = docSnap.data();
        const rawStatus = String(d.status ?? 'open');
        const status: SupportMessageRecord['status'] =
          rawStatus === 'replied'
            ? 'replied'
            : rawStatus === 'closed'
            ? 'closed'
            : 'open';
        return {
          id: docSnap.id,
          userId: String(d.userId ?? ''),
          fullName: String(d.fullName ?? 'مستخدم فرصة'),
          contactPhone: d.contactPhone ? String(d.contactPhone) : undefined,
          subject: String(d.subject ?? ''),
          message: String(d.message ?? ''),
          status,
          adminReply: d.adminReply ? String(d.adminReply) : undefined,
          createdAt: formatTimestampArabic(d.createdAt),
        };
      });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'supportMessages');
  }
}

export async function submitSupportMessage(
  user: User,
  params: {
    fullName: string;
    contactPhone?: string;
    subject: string;
    message: string;
  }
): Promise<SupportMessageRecord> {
  const cleanSubject = safeTrim(params.subject, 150);
  const cleanMessage = safeTrim(params.message, 1500);
  const cleanName = safeTrim(params.fullName || user.displayName || 'مستخدم فرصة', 120);
  const finalName = cleanName.length >= 2 ? cleanName : 'مستخدم فرصة';
  const cleanPhone = params.contactPhone ? safeTrim(params.contactPhone, 25) : undefined;
  if (cleanSubject.length < 3) {
    throw new Error('اكتب عنوان الرسالة (3 أحرف على الأقل).');
  }
  if (cleanMessage.length < 5) {
    throw new Error('اكتب تفاصيل رسالتك (5 أحرف على الأقل).');
  }
  const ref = doc(collection(db, 'supportMessages'));
  try {
    const payload: Record<string, unknown> = {
      userId: user.uid,
      fullName: finalName,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanPhone) {
      payload.contactPhone = cleanPhone;
    }
    await setDoc(ref, payload);
    return {
      id: ref.id,
      userId: user.uid,
      fullName: finalName,
      contactPhone: cleanPhone,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'open',
      createdAt: 'الآن',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `supportMessages/${ref.id}`);
  }
}

// ---- User Transaction Ratings (Buyer / Seller / Courier) ----
export async function createUserRating(
  fromUser: User,
  data: {
    transactionId: string;
    transactionType: 'order' | 'delivery';
    toUserId: string;
    toUserName: string;
    toRole: 'seller' | 'buyer' | 'courier';
    rating: number;
    comment?: string;
  }
): Promise<UserRatingRecord> {
  const ratingId = `${data.transactionId}_${fromUser.uid}`;
  const ref = doc(db, 'userRatings', ratingId);
  const cleanComment = data.comment ? safeTrim(data.comment, 500) : undefined;
  const ratingNum = Math.max(1, Math.min(5, Math.round(data.rating)));
  try {
    const payload: Record<string, unknown> = {
      transactionId: safeTrim(data.transactionId, 128),
      transactionType: data.transactionType,
      fromUserId: fromUser.uid,
      fromUserName: safeTrim(fromUser.displayName || 'مستخدم فرصة', 120),
      toUserId: safeTrim(data.toUserId, 128),
      toUserName: safeTrim(data.toUserName, 120),
      toRole: data.toRole,
      rating: ratingNum,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanComment) {
      payload.comment = cleanComment;
    }
    await setDoc(ref, payload);
    return {
      id: ratingId,
      transactionId: data.transactionId,
      transactionType: data.transactionType,
      fromUserId: fromUser.uid,
      fromUserName: String(payload.fromUserName),
      toUserId: data.toUserId,
      toUserName: data.toUserName,
      toRole: data.toRole,
      rating: ratingNum,
      comment: cleanComment,
      createdAt: 'الآن',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `userRatings/${ratingId}`);
  }
}

export async function fetchUserRatings(userId: string): Promise<UserRatingRecord[]> {
  try {
    const q = query(
      collection(db, 'userRatings'),
      where('toUserId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .slice()
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          transactionId: String(d.transactionId ?? ''),
          transactionType: (d.transactionType ?? 'order') as 'order' | 'delivery',
          fromUserId: String(d.fromUserId ?? ''),
          fromUserName: String(d.fromUserName ?? 'عضو فرصة'),
          toUserId: String(d.toUserId ?? ''),
          toUserName: String(d.toUserName ?? ''),
          toRole: (d.toRole ?? 'buyer') as 'seller' | 'buyer' | 'courier',
          rating: Number(d.rating ?? 5),
          comment: d.comment ? String(d.comment) : undefined,
          createdAt: formatTimestampArabic(d.createdAt),
        };
      });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'userRatings');
  }
}

export async function fetchMyRatedTransactionIds(uid: string): Promise<Set<string>> {
  try {
    const q = query(
      collection(db, 'userRatings'),
      where('fromUserId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => String(d.data().transactionId ?? '')));
  } catch {
    return new Set();
  }
}


