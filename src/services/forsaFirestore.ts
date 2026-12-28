import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { isValidEgyptPhone, LIMITS, normalizeEgyptPhone, VALID_DOC_ID_REGEX } from './validation';
import type {
  AppNotification,
  AppTab,
  DeliveryBid,
  DeliveryRequest,
  JobApplication,
  JobListing,
  JobSeekerProfile,
  MarketOrder,
  MarketProduct,
  ProductCategory,
  Storefront,
  UserRole,
} from '../types/forsa';

const QUERY_LIMIT = 40;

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
  isRealFirestore: true;
}

export interface FirestoreProductRecord extends MarketProduct {
  ownerId: string;
  isRealFirestore: true;
}

export interface FirestoreStoreRecord extends Storefront {
  ownerId: string;
  isRealFirestore: true;
}

export interface FirestoreDeliveryRecord extends DeliveryRequest {
  customerId: string;
  isRealFirestore: true;
}

// ---- User Public & Private Profile ----
export async function loadUserPublicAndPrivate(uid: string): Promise<{
  roles: UserRole[] | null;
  profile: JobSeekerProfile | null;
}> {
  assertValidId(uid);
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/profile`;

  let roles: UserRole[] | null = null;
  let profile: JobSeekerProfile | null = null;

  try {
    const pubSnap = await getDoc(doc(db, 'users', uid));
    if (pubSnap.exists()) {
      const data = pubSnap.data();
      if (Array.isArray(data.roles) && data.roles.length > 0) {
        roles = data.roles as UserRole[];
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
        city: String(d.city ?? 'طور سيناء'),
        district: String(d.district ?? ''),
        profession: String(d.profession ?? ''),
        skills: String(d.skills ?? ''),
        experience: String(d.experience ?? ''),
        qualification: String(d.qualification ?? ''),
        cvSummary: String(d.cvSummary ?? ''),
        cvFileName: d.cvFileName ? String(d.cvFileName) : undefined,
        hasOptionalPhoto: Boolean(d.hasOptionalPhoto),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, privatePath);
  }

  return { roles, profile };
}

export async function saveUserPublicDoc(
  user: User,
  displayName: string,
  roles: UserRole[],
  governorate: string,
  city: string
): Promise<void> {
  const path = `users/${user.uid}`;
  const cleanName = safeTrim(displayName || user.displayName || 'مستخدم فرصة', 100);
  const finalName = cleanName.length >= 2 ? cleanName : 'مستخدم فرصة';
  const validRoles: UserRole[] = roles.length > 0 ? roles.slice(0, 5) : ['job_seeker'];

  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: finalName,
        governorate: safeTrim(governorate, 80),
        city: safeTrim(city, 80),
        roles: validRoles,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName: finalName,
        governorate: safeTrim(governorate, 80),
        city: safeTrim(city, 80),
        roles: validRoles,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveUserPrivateProfile(
  user: User,
  profile: JobSeekerProfile,
  roles: UserRole[]
): Promise<void> {
  const normalizedPhone = normalizeEgyptPhone(profile.phone);
  if (!isValidEgyptPhone(normalizedPhone)) {
    throw new Error('رقم الهاتف يجب أن يكون مصرياً صحيحاً مكوناً من 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015.');
  }
  const cleanFullName = safeTrim(profile.fullName, 120);
  if (cleanFullName.length < 3) {
    throw new Error('الاسم الكامل يجب ألا يقل عن 3 أحرف.');
  }

  // Ensure public user doc exists/stays in sync first
  await saveUserPublicDoc(user, cleanFullName, roles, profile.governorate, profile.city);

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
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', user.uid, 'private', 'profile'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---- Jobs ----
export async function fetchActiveJobs(): Promise<FirestoreJobRecord[]> {
  try {
    const q = query(
      collection(db, 'jobs'),
      where('status', '==', 'active'),
      limit(QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .slice()
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((docSnap) => {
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
        isRealFirestore: true,
      };
    });
  } catch (err) {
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
      isRealFirestore: true,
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
      limit(QUERY_LIMIT)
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

// ---- Stores & Products ----
export async function fetchStores(): Promise<FirestoreStoreRecord[]> {
  try {
    const q = query(
      collection(db, 'stores'),
      where('ownerId', '!=', ''),
      limit(QUERY_LIMIT)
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
        isRealFirestore: true,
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
): Promise<{ storeId: string; storeName: string }> {
  const storeId = `store_${user.uid}`;
  const storeRef = doc(db, 'stores', storeId);
  try {
    const snap = await getDoc(storeRef);
    if (snap.exists()) {
      return { storeId, storeName: String(snap.data().name ?? storeName) };
    }
    const cleanStoreName = safeTrim(storeName || `متجر ${user.displayName ?? 'فرصة'}`, 120);
    const finalName = cleanStoreName.length >= 2 ? cleanStoreName : 'متجر فرصة';
    await setDoc(storeRef, {
      ownerId: user.uid,
      name: finalName,
      ownerName: safeTrim(user.displayName ?? 'بائع فرصة', 100),
      specialty,
      governorate: safeTrim(governorate || 'جنوب سيناء', 80),
      city: safeTrim(city || 'طور سيناء', 80),
      description: 'متجر عضو مسجل في سوق فرصة.',
      rating: 0,
      reviewsCount: 0,
      verified: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { storeId, storeName: finalName };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `stores/${storeId}`);
  }
}

export async function fetchActiveProducts(): Promise<FirestoreProductRecord[]> {
  try {
    const q = query(
      collection(db, 'products'),
      where('status', '==', 'active'),
      limit(QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .slice()
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((docSnap) => {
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
        isRealFirestore: true,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export async function createFirestoreProduct(
  user: User,
  product: MarketProduct
): Promise<FirestoreProductRecord> {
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
      ...product,
      id: productRef.id,
      ownerId: user.uid,
      storeId: ensuredStore.storeId,
      storeName: ensuredStore.storeName,
      rating: 0,
      reviewsCount: 0,
      sellerVerified: false,
      postedAt: 'الآن',
      isRealFirestore: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${productRef.id}`);
  }
}

// ---- Orders ----
export async function fetchMyOrders(uid: string): Promise<MarketOrder[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      where('buyerId', '==', uid),
      limit(QUERY_LIMIT)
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
        isRealFirestore: true,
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
      isRealFirestore: true,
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
      limit(QUERY_LIMIT)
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
