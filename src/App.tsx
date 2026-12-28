import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { BottomNav } from './components/BottomNav';
import { SplashScreen } from './components/SplashScreen';
import { Toast, type ToastMessage } from './components/Toast';
import { useAuth, type AccountType } from './contexts/AuthContext';
import {
  DEMO_COURIERS,
  DEMO_DELIVERIES,
  DEMO_JOBS,
  DEMO_PRODUCTS,
  DEMO_SOCIAL_POSTS,
  DEMO_STORES,
  INITIAL_NOTIFICATIONS,
  INITIAL_SEEKER_PROFILE,
} from './data/demoData';
import { testFirestoreConnection } from './firebase';
import { createId, loadFromStorage, saveToStorage } from './lib/format';
import { AccountPage } from './pages/AccountPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { HomePage } from './pages/HomePage';
import { JobsPage } from './pages/JobsPage';
import { MarketPage } from './pages/MarketPage';
import {
  acceptFirestoreBid,
  createFirestoreDeliveryRequest,
  createFirestoreJob,
  createFirestoreNotification,
  createFirestoreOrder,
  createFirestoreProduct,
  fetchActiveJobs,
  fetchActiveProducts,
  fetchMyApplications,
  fetchMyNotifications,
  fetchMyOrders,
  fetchOpenDeliveryRequests,
  fetchStores,
  loadUserPublicAndPrivate,
  markFirestoreNotificationRead,
  saveUserPrivateProfile,
  saveUserPublicDoc,
  submitFirestoreApplication,
  submitFirestoreBid,
  type FirestoreDeliveryRecord,
  type FirestoreJobRecord,
  type FirestoreProductRecord,
  type FirestoreStoreRecord,
} from './services/forsaFirestore';
import type {
  AppNotification,
  AppTab,
  CartItem,
  DeliveryBid,
  DeliveryRequest,
  JobApplication,
  JobListing,
  JobSeekerProfile,
  MarketOrder,
  MarketProduct,
  Storefront,
  UserRole,
} from './types/forsa';

const STORAGE_KEYS = {
  jobs: 'forsa_jobs_v1',
  favoriteJobs: 'forsa_fav_jobs_v1',
  applications: 'forsa_applications_v1',
  seekerProfile: 'forsa_seeker_profile_v1',
  products: 'forsa_products_v1',
  cart: 'forsa_cart_v1',
  orders: 'forsa_orders_v1',
  deliveries: 'forsa_deliveries_v1',
  likedPosts: 'forsa_liked_posts_v1',
  roles: 'forsa_roles_v1',
  notifications: 'forsa_notifications_v1',
};

function extractSafeErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed?.error?.includes('permission')) {
        return 'تم رفض العملية بسبب الصلاحيات الأمنية. تأكد من تسجيل الدخول بحسابك أولاً.';
      }
      if (parsed?.error) return fallback;
    } catch {
      // Plain Arabic validation message
      if (/[\u0600-\u06FF]/.test(err.message)) return err.message;
    }
  }
  return fallback;
}

export default function App() {
  const {
    user,
    authReady,
    authLoading,
    authError,
    signInWithEmail,
    signUpWithEmail,
    resetPasswordByEmail,
    signOutUser,
    clearAuthError,
  } = useAuth();

  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [jobsInitialSubTab, setJobsInitialSubTab] = useState<'browse' | 'post' | 'profile' | 'saved'>('browse');
  const [jobsInitialSearch, setJobsInitialSearch] = useState('');
  const [jobsInitialJobId, setJobsInitialJobId] = useState<string | null>(null);
  const [jobsMountKey, setJobsMountKey] = useState(0);
  const [marketInitialStoreId, setMarketInitialStoreId] = useState<string | null>(null);
  const [marketMountKey, setMarketMountKey] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Local Phase 1 state (preserved for offline/unauthenticated preview & migration)
  const [localJobs, setLocalJobs] = useState<JobListing[]>(() => loadFromStorage(STORAGE_KEYS.jobs, DEMO_JOBS));
  const [favoriteJobIds, setFavoriteJobIds] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.favoriteJobs, ['job_1'])
  );
  const [localApplications, setLocalApplications] = useState<JobApplication[]>(() =>
    loadFromStorage(STORAGE_KEYS.applications, [])
  );
  const [seekerProfile, setSeekerProfile] = useState<JobSeekerProfile>(() =>
    loadFromStorage(STORAGE_KEYS.seekerProfile, INITIAL_SEEKER_PROFILE)
  );
  const [localProducts, setLocalProducts] = useState<MarketProduct[]>(() =>
    loadFromStorage(STORAGE_KEYS.products, DEMO_PRODUCTS)
  );
  const [cart, setCart] = useState<CartItem[]>(() => loadFromStorage(STORAGE_KEYS.cart, []));
  const [localOrders, setLocalOrders] = useState<MarketOrder[]>(() =>
    loadFromStorage(STORAGE_KEYS.orders, [])
  );
  const [localDeliveries, setLocalDeliveries] = useState<DeliveryRequest[]>(() =>
    loadFromStorage(STORAGE_KEYS.deliveries, DEMO_DELIVERIES)
  );
  const [likedPostIds, setLikedPostIds] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.likedPosts, [])
  );
  const [activeRoles, setActiveRoles] = useState<UserRole[]>(() =>
    loadFromStorage(STORAGE_KEYS.roles, ['job_seeker', 'buyer'])
  );
  const [localNotifications, setLocalNotifications] = useState<AppNotification[]>(() =>
    loadFromStorage(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );

  const [accountType, setAccountType] = useState<AccountType | null>(() =>
    loadFromStorage<AccountType | null>('forsa_account_type_v1', null)
  );

  // Real Cloud Firestore state (loaded ONLY when authenticated via Email/Password)
  const [cloudConnected, setCloudConnected] = useState<boolean | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [migratingProfile, setMigratingProfile] = useState(false);
  const [showDemoFallbackInCloud, setShowDemoFallbackInCloud] = useState(false);
  const [cloudJobs, setCloudJobs] = useState<FirestoreJobRecord[]>([]);
  const [cloudProducts, setCloudProducts] = useState<FirestoreProductRecord[]>([]);
  const [cloudStores, setCloudStores] = useState<FirestoreStoreRecord[]>([]);
  const [cloudDeliveries, setCloudDeliveries] = useState<FirestoreDeliveryRecord[]>([]);
  const [cloudApplications, setCloudApplications] = useState<JobApplication[]>([]);
  const [cloudOrders, setCloudOrders] = useState<MarketOrder[]>([]);
  const [cloudNotifications, setCloudNotifications] = useState<AppNotification[]>([]);

  useEffect(() => saveToStorage(STORAGE_KEYS.jobs, localJobs), [localJobs]);
  useEffect(() => saveToStorage(STORAGE_KEYS.favoriteJobs, favoriteJobIds), [favoriteJobIds]);
  useEffect(() => saveToStorage(STORAGE_KEYS.applications, localApplications), [localApplications]);
  useEffect(() => saveToStorage(STORAGE_KEYS.seekerProfile, seekerProfile), [seekerProfile]);
  useEffect(() => saveToStorage(STORAGE_KEYS.products, localProducts), [localProducts]);
  useEffect(() => saveToStorage(STORAGE_KEYS.cart, cart), [cart]);
  useEffect(() => saveToStorage(STORAGE_KEYS.orders, localOrders), [localOrders]);
  useEffect(() => saveToStorage(STORAGE_KEYS.deliveries, localDeliveries), [localDeliveries]);
  useEffect(() => saveToStorage(STORAGE_KEYS.likedPosts, likedPostIds), [likedPostIds]);
  useEffect(() => saveToStorage(STORAGE_KEYS.roles, activeRoles), [activeRoles]);
  useEffect(() => saveToStorage(STORAGE_KEYS.notifications, localNotifications), [localNotifications]);
  useEffect(() => saveToStorage('forsa_account_type_v1', accountType), [accountType]);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    setToast({ id: createId('toast'), text, tone });
  }, []);

  // Probe server connectivity once at startup
  useEffect(() => {
    let active = true;
    void testFirestoreConnection().then((res) => {
      if (active) setCloudConnected(res.ok);
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshCloudData = useCallback(async () => {
    if (!user) return;
    setCloudSyncing(true);
    try {
      const results = await Promise.allSettled([
        loadUserPublicAndPrivate(user.uid),
        fetchActiveJobs(),
        fetchActiveProducts(),
        fetchStores(),
        fetchOpenDeliveryRequests(),
        fetchMyApplications(user.uid),
        fetchMyOrders(user.uid),
        fetchMyNotifications(user.uid),
      ]);

      const [
        userDocsRes,
        jobsRes,
        productsRes,
        storesRes,
        deliveriesRes,
        appsRes,
        ordersRes,
        notifsRes,
      ] = results;

      if (userDocsRes.status === 'fulfilled') {
        if (userDocsRes.value.roles) setActiveRoles(userDocsRes.value.roles);
        if (userDocsRes.value.profile) setSeekerProfile(userDocsRes.value.profile);
      }
      if (jobsRes.status === 'fulfilled') setCloudJobs(jobsRes.value);
      if (productsRes.status === 'fulfilled') setCloudProducts(productsRes.value);
      if (storesRes.status === 'fulfilled') setCloudStores(storesRes.value);
      if (deliveriesRes.status === 'fulfilled') setCloudDeliveries(deliveriesRes.value);
      if (appsRes.status === 'fulfilled') setCloudApplications(appsRes.value);
      if (ordersRes.status === 'fulfilled') setCloudOrders(ordersRes.value);
      if (notifsRes.status === 'fulfilled') setCloudNotifications(notifsRes.value);

      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length === results.length) {
        setCloudConnected(false);
        showToast('تعذر مزامنة البيانات من Cloud Firestore حالياً.', 'info');
      } else {
        setCloudConnected(true);
        if (failed.length > 0) {
          showToast('تم تحميل معظم البيانات، وتعذر تحميل قسم واحد مؤقتاً.', 'info');
        }
      }
    } finally {
      setCloudSyncing(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (authReady && user) {
      void refreshCloudData();
    } else if (authReady && !user) {
      setCloudJobs([]);
      setCloudProducts([]);
      setCloudStores([]);
      setCloudDeliveries([]);
      setCloudApplications([]);
      setCloudOrders([]);
      setCloudNotifications([]);
    }
  }, [authReady, user, refreshCloudData]);

  // Display collections: never pretend demo data is real Firestore data.
  const jobs: JobListing[] = useMemo(() => {
    if (!user) return localJobs;
    return showDemoFallbackInCloud ? [...cloudJobs, ...DEMO_JOBS] : cloudJobs;
  }, [user, localJobs, cloudJobs, showDemoFallbackInCloud]);

  const products: MarketProduct[] = useMemo(() => {
    if (!user) return localProducts;
    return showDemoFallbackInCloud ? [...cloudProducts, ...DEMO_PRODUCTS] : cloudProducts;
  }, [user, localProducts, cloudProducts, showDemoFallbackInCloud]);

  const stores: Storefront[] = useMemo(() => {
    if (!user) return DEMO_STORES;
    return showDemoFallbackInCloud ? [...cloudStores, ...DEMO_STORES] : cloudStores;
  }, [user, cloudStores, showDemoFallbackInCloud]);

  const deliveries: DeliveryRequest[] = useMemo(() => {
    if (!user) return localDeliveries;
    return showDemoFallbackInCloud ? [...cloudDeliveries, ...DEMO_DELIVERIES] : cloudDeliveries;
  }, [user, localDeliveries, cloudDeliveries, showDemoFallbackInCloud]);

  const applications: JobApplication[] = user ? cloudApplications : localApplications;
  const orders: MarketOrder[] = user ? cloudOrders : localOrders;
  const notifications: AppNotification[] = user ? cloudNotifications : localNotifications;

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleNavigate = useCallback(
    (
      tab: AppTab,
      options?: {
        search?: string;
        jobsSubTab?: 'browse' | 'post' | 'profile' | 'saved';
        jobId?: string;
        storeId?: string;
      }
    ) => {
      if (tab === 'jobs') {
        setJobsInitialSubTab(options?.jobsSubTab ?? 'browse');
        setJobsInitialSearch(options?.search ?? '');
        setJobsInitialJobId(options?.jobId ?? null);
        setJobsMountKey((k) => k + 1);
      }
      if (tab === 'market') {
        setMarketInitialStoreId(options?.storeId ?? null);
        setMarketMountKey((k) => k + 1);
      }
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleToggleFavoriteJob = useCallback(
    (jobId: string) => {
      setFavoriteJobIds((prev) => {
        const exists = prev.includes(jobId);
        showToast(exists ? 'تمت إزالة الوظيفة من المفضلة' : 'تم حفظ الوظيفة في المفضلة', 'info');
        return exists ? prev.filter((id) => id !== jobId) : [...prev, jobId];
      });
    },
    [showToast]
  );

  const handleApplyJob = useCallback(
    (job: JobListing, note: string) => {
      const realJob = user ? cloudJobs.find((j) => j.id === job.id) : undefined;
      if (user && realJob) {
        void submitFirestoreApplication(user, realJob, seekerProfile.fullName, note)
          .then(async (savedApp) => {
            setCloudApplications((prev) => [savedApp, ...prev]);
            setCloudJobs((prev) =>
              prev.map((j) =>
                j.id === realJob.id ? { ...j, applicantsCount: j.applicantsCount + 1 } : j
              )
            );
            const notif = await createFirestoreNotification(
              user,
              'تم تسجيل طلبك للوظيفة في Cloud Firestore',
              `تم إرسال طلبك على "${realJob.title}" لدى ${realJob.employerName}.`,
              'jobs'
            );
            setCloudNotifications((prev) => [notif, ...prev]);
            showToast('تم إرسال طلب التقديم وحفظه في قاعدة البيانات بنجاح');
          })
          .catch((err) => {
            showToast(extractSafeErrorMessage(err, 'تعذر حفظ طلب التقديم الآن.'), 'info');
          });
        return;
      }

      if (user && !realJob) {
        showToast('هذه وظيفة تجريبية للمعاينة فقط. انشر وظيفة حقيقية أو طبّق على الوظائف المحفوظة في Firebase.', 'info');
        return;
      }

      setLocalApplications((prev) => {
        if (prev.some((a) => a.jobId === job.id)) return prev;
        return [
          {
            id: createId('app'),
            jobId: job.id,
            jobTitle: job.title,
            employerName: job.employerName,
            salaryEgp: job.salaryEgp,
            note: note || undefined,
            appliedAt: 'الآن',
            status: 'قيد المراجعة',
          },
          ...prev,
        ];
      });
      setLocalJobs((prev) =>
        prev.map((j) =>
          j.id === job.id ? { ...j, applicantsCount: j.applicantsCount + 1 } : j
        )
      );
      setLocalNotifications((prev) => [
        {
          id: createId('notif'),
          title: 'تم تسجيل طلبك للوظيفة (تجريبياً)',
          body: `تم إرسال ملفك للتقديم على وظيفة "${job.title}" لدى ${job.employerName}.`,
          time: 'الآن',
          read: false,
          targetTab: 'jobs',
        },
        ...prev,
      ]);
      showToast('تم إرسال طلب التقديم محلياً (سجّل الدخول لحفظه في Firebase)');
    },
    [user, cloudJobs, seekerProfile.fullName, showToast]
  );

  const handleCreateJob = useCallback(
    (job: JobListing) => {
      if (user) {
        void createFirestoreJob(user, job)
          .then((saved) => {
            setCloudJobs((prev) => [saved, ...prev]);
            showToast('تم نشر الوظيفة وحفظها في Cloud Firestore بنجاح');
          })
          .catch((err) => {
            showToast(extractSafeErrorMessage(err, 'تعذر حفظ الوظيفة في قاعدة البيانات.'), 'info');
          });
        return;
      }

      setLocalJobs((prev) => [job, ...prev]);
      showToast('تم نشر إعلان الوظيفة محلياً (سجّل الدخول لنشره في Firebase)');
    },
    [user, showToast]
  );

  const handleSaveSeekerProfile = useCallback(
    (profile: JobSeekerProfile) => {
      setSeekerProfile(profile);
      if (user) {
        void saveUserPrivateProfile(user, profile, activeRoles)
          .then(() => {
            showToast('تم حفظ ملفك وسيرتك الذاتية بشكل خاص وآمن على Firebase');
          })
          .catch((err) => {
            showToast(extractSafeErrorMessage(err, 'تم الحفظ محلياً فقط. تعذر الرفع إلى Firebase.'), 'info');
          });
        return;
      }
      showToast('تم حفظ ملف الباحث عن عمل محلياً (سجّل الدخول لحفظه بشكل محمي)');
    },
    [user, activeRoles, showToast]
  );

  const handleMigrateLocalProfile = useCallback(() => {
    if (!user) return;
    setMigratingProfile(true);
    void saveUserPrivateProfile(user, seekerProfile, activeRoles)
      .then(() => {
        showToast('تم نقل ملفك الشخصي المحلي إلى Cloud Firestore بنجاح');
      })
      .catch((err) => {
        showToast(extractSafeErrorMessage(err, 'تعذر نقل الملف المحلي. تأكد من صحة رقم الهاتف المصري.'), 'info');
      })
      .finally(() => setMigratingProfile(false));
  }, [user, seekerProfile, activeRoles, showToast]);

  const handleAddToCart = useCallback(
    (productId: string) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === productId);
        if (existing) {
          return prev.map((i) =>
            i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        return [...prev, { productId, quantity: 1 }];
      });
      showToast('تمت إضافة المنتج إلى السلة');
    },
    [showToast]
  );

  const handleUpdateCartQty = useCallback((productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const handlePlaceOrder = useCallback(
    (deliveryCity: string) => {
      const detailedItems = cart
        .map((item) => {
          const product = products.find((p) => p.id === item.productId);
          return product
            ? {
                productId: product.id,
                title: product.title,
                priceEgp: product.priceEgp,
                quantity: item.quantity,
              }
            : null;
        })
        .filter((x): x is { productId: string; title: string; priceEgp: number; quantity: number } => Boolean(x));

      if (detailedItems.length === 0) return;

      if (user) {
        void createFirestoreOrder(user, detailedItems, deliveryCity)
          .then((savedOrder) => {
            setCloudOrders((prev) => [savedOrder, ...prev]);
            setCart([]);
            showToast('تم تسجيل طلب الشراء في Cloud Firestore (الدفع نقداً عند الاستلام)');
          })
          .catch((err) => {
            showToast(extractSafeErrorMessage(err, 'تعذر تسجيل الطلب في قاعدة البيانات.'), 'info');
          });
        return;
      }

      const totalEgp = detailedItems.reduce((sum, i) => sum + i.priceEgp * i.quantity, 0);
      const order: MarketOrder = {
        id: createId('order'),
        items: detailedItems,
        totalEgp,
        paymentMethod: 'نقداً عند الاستلام',
        status: 'تم استلام الطلب (تجريبي)',
        createdAt: 'الآن',
        deliveryCity,
      };
      setLocalOrders((prev) => [order, ...prev]);
      setCart([]);
      showToast('تم تسجيل طلب الشراء محلياً (الدفع نقداً عند الاستلام)');
    },
    [cart, products, user, showToast]
  );

  const handleCreateProduct = useCallback(
    (product: MarketProduct) => {
      if (user) {
        void createFirestoreProduct(user, product)
          .then((saved) => {
            setCloudProducts((prev) => [saved, ...prev]);
            showToast('تم نشر المنتج وحفظه في Cloud Firestore بسعره المحدد');
          })
          .catch((err) => {
            showToast(extractSafeErrorMessage(err, 'تعذر نشر المنتج في قاعدة البيانات.'), 'info');
          });
        return;
      }

      setLocalProducts((prev) => [product, ...prev]);
      showToast('تم نشر المنتج محلياً بسعره المحدد');
    },
    [user, showToast]
  );

  const handleCreateDelivery = useCallback(
    (req: DeliveryRequest) => {
      if (user) {
        void createFirestoreDeliveryRequest(user, req)
          .then((saved) => {
            setCloudDeliveries((prev) => [saved, ...prev]);
            showToast('تم نشر طلب التوصيل في Cloud Firestore بنجاح');
          })
          .catch((err) => {
            showToast(extractSafeErrorMessage(err, 'تعذر حفظ طلب التوصيل الآن.'), 'info');
          });
        return;
      }

      setLocalDeliveries((prev) => [req, ...prev]);
      showToast('تم نشر طلب التوصيل محلياً وأصبح جاهزاً لعروض المناديب');
    },
    [user, showToast]
  );

  const handleAcceptBid = useCallback(
    (deliveryId: string, bidId: string) => {
      const realReq = user ? cloudDeliveries.find((d) => d.id === deliveryId) : undefined;
      if (user && realReq) {
        void acceptFirestoreBid(deliveryId, bidId)
          .then(() => {
            setCloudDeliveries((prev) =>
              prev.map((d) =>
                d.id === deliveryId
                  ? { ...d, status: 'تم تعيين المندوب', acceptedBidId: bidId }
                  : d
              )
            );
            showToast('تم تعيين المندوب وتثبيت العرض في Cloud Firestore');
          })
          .catch((err) => {
            showToast(extractSafeErrorMessage(err, 'تعذر تثبيت العرض في قاعدة البيانات.'), 'info');
          });
        return;
      }

      setLocalDeliveries((prev) =>
        prev.map((d) =>
          d.id === deliveryId
            ? { ...d, status: 'تم تعيين المندوب', acceptedBidId: bidId }
            : d
        )
      );
      showToast('تم اختيار المندوب وتثبيت العرض محلياً');
    },
    [user, cloudDeliveries, showToast]
  );

  const handleSubmitBid = useCallback(
    (deliveryId: string, bid: DeliveryBid) => {
      const realReq = user ? cloudDeliveries.find((d) => d.id === deliveryId) : undefined;
      if (user && realReq) {
        void submitFirestoreBid(user, deliveryId, bid)
          .then((savedBid) => {
            setCloudDeliveries((prev) =>
              prev.map((d) =>
                d.id === deliveryId ? { ...d, bids: [...d.bids, savedBid] } : d
              )
            );
            showToast('تمت إضافة عرض السعر في Cloud Firestore بنجاح');
          })
          .catch((err) => {
            showToast(extractSafeErrorMessage(err, 'تعذر إرسال العرض الآن.'), 'info');
          });
        return;
      }

      setLocalDeliveries((prev) =>
        prev.map((d) =>
          d.id === deliveryId ? { ...d, bids: [...d.bids, bid] } : d
        )
      );
      showToast('تمت إضافة عرض السعر التجريبي للمقارنة');
    },
    [user, cloudDeliveries, showToast]
  );

  const handleToggleLikePost = useCallback((postId: string) => {
    setLikedPostIds((prev) =>
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]
    );
  }, []);

  const handleToggleRole = useCallback(
    (role: UserRole) => {
      if (activeRoles.includes(role) && activeRoles.length === 1) {
        showToast('يجب الإبقاء على دور واحد مفعل على الأقل', 'info');
        return;
      }
      const next = activeRoles.includes(role)
        ? activeRoles.filter((r) => r !== role)
        : [...activeRoles, role];
      setActiveRoles(next);
      if (user) {
        void saveUserPublicDoc(
          user,
          seekerProfile.fullName || user.displayName || 'مستخدم فرصة',
          next,
          seekerProfile.governorate,
          seekerProfile.city
        ).catch(() => {
          // Silent retry on next save; keep UI responsive.
        });
      }
    },
    [activeRoles, showToast, user, seekerProfile.fullName, seekerProfile.governorate, seekerProfile.city]
  );

  const handleMarkAllRead = useCallback(() => {
    if (user) {
      const unread = cloudNotifications.filter((n) => !n.read);
      setCloudNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      void Promise.all(unread.map((n) => markFirestoreNotificationRead(n.id))).catch(() => {
        // Keep optimistic state readable.
      });
      showToast('تم تحديد جميع الإشعارات كمقروءة', 'info');
      return;
    }
    setLocalNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('تم تحديد جميع الإشعارات كمقروءة', 'info');
  }, [user, cloudNotifications, showToast]);

  const handleMarkRead = useCallback(
    (notifId: string) => {
      if (user) {
        setCloudNotifications((prev) =>
          prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
        );
        void markFirestoreNotificationRead(notifId).catch(() => {
          // Ignore single read-mark transient error.
        });
        return;
      }
      setLocalNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
      );
    },
    [user]
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {showSplash && <SplashScreen onDismiss={() => setShowSplash(false)} />}

      <AppHeader
        activeTab={activeTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        unreadNotifications={unreadCount}
        onOpenNotifications={() => handleNavigate('account')}
        onQuickSearch={() => handleNavigate('jobs', { jobsSubTab: 'browse' })}
        onQuickPostJob={() => handleNavigate('jobs', { jobsSubTab: 'post' })}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-6 pt-5 pb-24 lg:pb-12">
        {activeTab === 'home' && (
          <HomePage
            posts={DEMO_SOCIAL_POSTS}
            jobs={jobs}
            products={products}
            stores={stores}
            deliveries={deliveries}
            favoriteJobIds={favoriteJobIds}
            likedPostIds={likedPostIds}
            onToggleLikePost={handleToggleLikePost}
            onToggleFavoriteJob={handleToggleFavoriteJob}
            onAddToCart={handleAddToCart}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'jobs' && (
          <JobsPage
            key={jobsMountKey}
            jobs={jobs}
            favoriteJobIds={favoriteJobIds}
            applications={applications}
            seekerProfile={seekerProfile}
            initialSubTab={jobsInitialSubTab}
            initialSearch={jobsInitialSearch}
            initialJobId={jobsInitialJobId}
            onToggleFavoriteJob={handleToggleFavoriteJob}
            onApplyJob={handleApplyJob}
            onCreateJob={handleCreateJob}
            onSaveSeekerProfile={handleSaveSeekerProfile}
          />
        )}

        {activeTab === 'market' && (
          <MarketPage
            key={marketMountKey}
            products={products}
            stores={stores}
            cart={cart}
            orders={orders}
            initialStoreId={marketInitialStoreId}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onPlaceOrder={handlePlaceOrder}
            onCreateProduct={handleCreateProduct}
          />
        )}

        {activeTab === 'delivery' && (
          <DeliveryPage
            deliveries={deliveries}
            couriers={DEMO_COURIERS}
            onCreateDelivery={handleCreateDelivery}
            onAcceptBid={handleAcceptBid}
            onSubmitBid={handleSubmitBid}
          />
        )}

        {activeTab === 'account' && (
          <AccountPage
            userName={seekerProfile.fullName}
            user={user}
            authLoading={authLoading}
            authError={authError}
            accountType={accountType}
            cloudConnected={cloudConnected}
            cloudSyncing={cloudSyncing}
            cloudSyncedStats={{
              jobs: cloudJobs.length,
              products: cloudProducts.length,
              deliveries: cloudDeliveries.length,
            }}
            onSignInEmail={(email, password) => {
              void signInWithEmail(email, password).then((signedIn) => {
                if (signedIn) {
                  showToast('تم تسجيل الدخول بنجاح');
                  handleNavigate('home');
                }
              });
            }}
            onSignUpEmail={(name, email, password, chosenType) => {
              void signUpWithEmail(name, email, password, chosenType).then((createdUser) => {
                if (createdUser) {
                  const mappedRoles: UserRole[] =
                    chosenType === 'worker' ? ['job_seeker', 'seller'] : ['buyer'];
                  setAccountType(chosenType);
                  setActiveRoles(mappedRoles);
                  setSeekerProfile((prev) => ({ ...prev, fullName: name.trim() || prev.fullName }));
                  void saveUserPublicDoc(
                    createdUser,
                    name.trim(),
                    mappedRoles,
                    seekerProfile.governorate,
                    seekerProfile.city
                  ).catch(() => {
                    // Non-blocking: user can still use the app while rules sync in console.
                  });
                  showToast('تم إنشاء حسابك وتسجيل الدخول بنجاح');
                  handleNavigate('home');
                }
              });
            }}
            onResetPassword={async (email) => {
              const sent = await resetPasswordByEmail(email);
              if (sent) {
                showToast('تم إرسال رابط إعادة تعيين كلمة السر إلى بريدك', 'info');
              }
              return sent;
            }}
            onSignOut={() => {
              void signOutUser().then(() => {
                showToast('تم تسجيل الخروج والعودة للمعاينة المحلية', 'info');
              });
            }}
            onClearAuthError={clearAuthError}
            onRefreshCloud={() => void refreshCloudData()}
            onMigrateLocalProfile={handleMigrateLocalProfile}
            migratingProfile={migratingProfile}
            showDemoFallbackInCloud={showDemoFallbackInCloud}
            onToggleDemoFallback={() => setShowDemoFallbackInCloud((prev) => !prev)}
            activeRoles={activeRoles}
            notifications={notifications}
            applicationsCount={applications.length}
            favoriteJobsCount={favoriteJobIds.length}
            orders={orders}
            applications={applications}
            onToggleRole={handleToggleRole}
            onMarkAllRead={handleMarkAllRead}
            onMarkRead={handleMarkRead}
            onNavigate={(tab, options) => handleNavigate(tab, options)}
            onReplaySplash={() => setShowSplash(true)}
          />
        )}
      </main>

      <footer className="hidden lg:block border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-4 text-xs text-slate-500">
          <span>© 2026 فرصة — FORSA · انطلاقاً من طور سيناء وجنوب سيناء إلى كل مصر</span>
          <span>
            {user
              ? showDemoFallbackInCloud
                ? 'متصل بـ Cloud Firestore مع عرض بيانات معاينة إضافية'
                : 'متصل بـ Cloud Firestore — بيانات حقيقية فقط'
              : 'وضع المعاينة المحلية — سجّل الدخول بالإيميل للحفظ في Firebase'}
          </span>
        </div>
      </footer>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        cartCount={totalCartItems}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
