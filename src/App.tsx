import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  Headphones,
  MessageCircle,
  X,
} from 'lucide-react';
import { AppHeader } from './components/AppHeader';
import { BottomNav } from './components/BottomNav';
import { LocationPickerModal } from './components/LocationPickerModal';
import type { PostSubmitPayload } from './components/SellerPostComposer';
import { SplashScreen } from './components/SplashScreen';
import { Toast, type ToastMessage } from './components/Toast';
import { useAuth, type AccountType } from './contexts/AuthContext';
import {
  accountTypeToRole,
  ALL_EGYPT_GOVERNORATES_LABEL,
  EMPTY_SEEKER_PROFILE,
  WORKER_JOB_TYPES,
} from './data/constants';
import { testFirestoreConnection } from './firebase';
import { createId } from './lib/format';
import { shareForsaApp } from './lib/shareApp';
import { AccountPage, type SignUpPayload } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { HomePage } from './pages/HomePage';
import { JobsPage } from './pages/JobsPage';
import { MarketPage } from './pages/MarketPage';
import { SupportPage } from './pages/SupportPage';
import {
  acceptFirestoreBid,
  clearCartInFirestore,
  createFirestoreDeliveryRequest,
  createFirestoreJob,
  createFirestoreNotification,
  createFirestoreOrder,
  createFirestorePost,
  createFirestoreProduct,
  deleteFirestorePostWithComments,
  fetchAvailableCouriers,
  fetchJobsPage,
  fetchMyApplications,
  fetchMyCart,
  fetchMyFavoriteJobIds,
  fetchMyLikedPostIdsForPage,
  fetchMyNotifications,
  fetchMyOrders,
  fetchMyRatedTransactionIds,
  fetchMyRoleChangeRequest,
  fetchOpenDeliveryRequests,
  fetchPostsPage,
  fetchProductsPage,
  fetchStores,
  JOBS_PAGE_SIZE,
  loadUserPublicAndPrivate,
  markFirestoreNotificationRead,
  POSTS_PAGE_SIZE,
  PRODUCTS_PAGE_SIZE,
  saveUserAvatarUrl,
  saveUserCoverUrl,
  saveUserPrivateProfile,
  saveUserPublicDoc,
  setCartItemQtyInFirestore,
  setFavoriteJobInFirestore,
  submitFirestoreApplication,
  submitFirestoreBid,
  submitRoleChangeRequest,
  submitVerificationRequest,
  togglePostLikeAtomic,
  updateFirestorePost,
  type FirestoreDeliveryRecord,
  type FirestoreJobRecord,
  type FirestorePostRecord,
  type FirestoreProductRecord,
  type FirestoreStoreRecord,
} from './services/forsaFirestore';
import {
  uploadSellerPostImages,
  uploadSellerPostMedia,
  uploadUserAvatar,
  uploadUserCover,
} from './services/mediaUpload';
import {
  uploadVerificationDocument,
  type ProcessedVerificationDoc,
} from './services/verificationDocs';
import type {
  AppNotification,
  AppTab,
  CartItem,
  CourierProfile,
  DeliveryBid,
  DeliveryRequest,
  JobApplication,
  JobListing,
  JobSeekerProfile,
  MarketOrder,
  MarketProduct,
  RoleChangeRequestRecord,
  SingleAccountType,
  UserRole,
  VerificationStatus,
} from './types/forsa';

function extractSafeErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed?.error?.includes('permission')) {
        return 'تم رفض العملية بسبب الصلاحيات الأمنية. تأكد من تسجيل الدخول بحسابك أولاً.';
      }
      if (parsed?.error) return fallback;
    } catch {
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
  const [showAdminView, setShowAdminView] = useState(false);
  const [secondaryView, setSecondaryView] = useState<'none' | 'feedback' | 'support'>('none');
  const [jobsInitialSubTab, setJobsInitialSubTab] = useState<'browse' | 'post' | 'profile' | 'saved' | 'near_you'>('browse');
  const [jobsInitialSearch, setJobsInitialSearch] = useState('');
  const [jobsInitialJobId, setJobsInitialJobId] = useState<string | null>(null);
  const [jobsMountKey, setJobsMountKey] = useState(0);
  const [marketInitialStoreId, setMarketInitialStoreId] = useState<string | null>(null);
  const [marketInitialTab, setMarketInitialTab] = useState<'seller_posts' | 'stores' | 'products' | 'cart' | 'add' | null>(null);
  const [marketMountKey, setMarketMountKey] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [selectedGovernorate, setSelectedGovernorate] = useState<string>(ALL_EGYPT_GOVERNORATES_LABEL);
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [homeComposerOpen, setHomeComposerOpen] = useState(false);
  const [homeSearchOpen, setHomeSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Cloud Firestore connection & sync flags
  const [cloudConnected, setCloudConnected] = useState<boolean | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);

  // Paginated public catalog state (loaded directly from Firestore)
  const [jobs, setJobs] = useState<FirestoreJobRecord[]>([]);
  const [jobsCursor, setJobsCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [jobsHasMore, setJobsHasMore] = useState(false);
  const [jobsLoadingMore, setJobsLoadingMore] = useState(false);

  const [products, setProducts] = useState<FirestoreProductRecord[]>([]);
  const [productsCursor, setProductsCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [productsHasMore, setProductsHasMore] = useState(false);
  const [productsLoadingMore, setProductsLoadingMore] = useState(false);

  const [posts, setPosts] = useState<FirestorePostRecord[]>([]);
  const [postsCursor, setPostsCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [postsHasMore, setPostsHasMore] = useState(false);
  const [postsLoadingMore, setPostsLoadingMore] = useState(false);

  const [stores, setStores] = useState<FirestoreStoreRecord[]>([]);
  const [couriers, setCouriers] = useState<CourierProfile[]>([]);
  const [deliveries, setDeliveries] = useState<FirestoreDeliveryRecord[]>([]);

  // Authenticated user state (strictly from Firebase Auth + Firestore)
  const [accountType, setAccountType] = useState<AccountType | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | null>(null);
  const [verificationNote, setVerificationNote] = useState<string | null>(null);
  const [myRoleChangeRequest, setMyRoleChangeRequest] = useState<RoleChangeRequestRecord | null>(null);
  const [userCity, setUserCity] = useState<string>('طور سيناء');
  const [userJobSpecialty, setUserJobSpecialty] = useState<string>(WORKER_JOB_TYPES[0]);
  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);
  const [userCoverUrl, setUserCoverUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [activeRoles, setActiveRoles] = useState<UserRole[]>(['buyer']);
  const [seekerProfile, setSeekerProfile] = useState<JobSeekerProfile>(EMPTY_SEEKER_PROFILE);
  const [favoriteJobIds, setFavoriteJobIds] = useState<string[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [orders, setOrders] = useState<MarketOrder[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [ratedTransactionIds, setRatedTransactionIds] = useState<string[]>([]);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    setToast({ id: createId('toast'), text, tone });
  }, []);

  const requireAuth = useCallback(
    (actionLabel: string): boolean => {
      if (user) return true;
      showToast(`سجّل الدخول بالإيميل أولاً لـ ${actionLabel}.`, 'info');
      setActiveTab('account');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    },
    [user, showToast]
  );

  // Startup connection check
  useEffect(() => {
    let active = true;
    void testFirestoreConnection().then((res) => {
      if (active) setCloudConnected(res.ok);
    });
    return () => {
      active = false;
    };
  }, []);

  // Load initial public catalog pages from Firestore (works for both guests & signed-in users)
  const loadPublicCatalog = useCallback(async () => {
    setCloudSyncing(true);
    try {
      const results = await Promise.allSettled([
        fetchJobsPage(JOBS_PAGE_SIZE, null),
        fetchProductsPage(PRODUCTS_PAGE_SIZE, null),
        fetchPostsPage(POSTS_PAGE_SIZE, null),
        fetchStores(),
        fetchAvailableCouriers(),
      ]);

      const [jobsRes, productsRes, postsRes, storesRes, couriersRes] = results;

      if (jobsRes.status === 'fulfilled') {
        setJobs(jobsRes.value.items);
        setJobsCursor(jobsRes.value.lastDoc);
        setJobsHasMore(jobsRes.value.hasMore);
      }
      if (productsRes.status === 'fulfilled') {
        setProducts(productsRes.value.items);
        setProductsCursor(productsRes.value.lastDoc);
        setProductsHasMore(productsRes.value.hasMore);
      }
      if (postsRes.status === 'fulfilled') {
        setPosts(postsRes.value.items);
        setPostsCursor(postsRes.value.lastDoc);
        setPostsHasMore(postsRes.value.hasMore);
      }
      if (storesRes.status === 'fulfilled') {
        setStores(storesRes.value);
      }
      if (couriersRes.status === 'fulfilled') {
        setCouriers(couriersRes.value);
      }

      const anyOk = results.some((r) => r.status === 'fulfilled');
      setCloudConnected(anyOk);
    } finally {
      setCloudSyncing(false);
    }
  }, []);

  // Load private & authenticated user collections from Firestore
  const loadUserCloudData = useCallback(async () => {
    if (!user) return;
    setCloudSyncing(true);
    try {
      const results = await Promise.allSettled([
        loadUserPublicAndPrivate(user.uid),
        fetchMyFavoriteJobIds(user.uid),
        fetchMyCart(user.uid),
        fetchMyApplications(user.uid),
        fetchMyOrders(user.uid),
        fetchMyNotifications(user.uid),
        fetchOpenDeliveryRequests(),
        fetchMyRoleChangeRequest(user.uid),
        fetchMyRatedTransactionIds(user.uid),
      ]);

      const [userDocsRes, favsRes, cartRes, appsRes, ordersRes, notifsRes, deliveriesRes, roleReqRes, ratedIdsRes] = results;

      if (roleReqRes.status === 'fulfilled') setMyRoleChangeRequest(roleReqRes.value);
      if (ratedIdsRes.status === 'fulfilled') setRatedTransactionIds(Array.from(ratedIdsRes.value));

      if (userDocsRes.status === 'fulfilled') {
        if (userDocsRes.value.roles) setActiveRoles([userDocsRes.value.roles[0]]);
        if (userDocsRes.value.accountType) setAccountType(userDocsRes.value.accountType);
        if (userDocsRes.value.city) setUserCity(userDocsRes.value.city);
        if (userDocsRes.value.jobSpecialty) setUserJobSpecialty(userDocsRes.value.jobSpecialty);
        setUserPhotoUrl(userDocsRes.value.photoUrl || user.photoURL || null);
        setUserCoverUrl(userDocsRes.value.coverPhotoUrl || null);
        setVerificationStatus(userDocsRes.value.verificationStatus);
        setVerificationNote(userDocsRes.value.verificationNote);
        if (userDocsRes.value.profile) {
          setSeekerProfile(userDocsRes.value.profile);
          if (userDocsRes.value.profile.city) setUserCity(userDocsRes.value.profile.city);
          if (userDocsRes.value.profile.jobSpecialty) {
            setUserJobSpecialty(userDocsRes.value.profile.jobSpecialty);
          }
        }
        // Auto-create users/{uid} with pending status if the database was empty
        if (!userDocsRes.value.exists) {
          setVerificationStatus('pending');
          void saveUserPublicDoc(
            user,
            user.displayName || 'مستخدم فرصة',
            ['buyer'],
            'جنوب سيناء',
            'طور سيناء',
            'buyer',
            { verificationStatus: 'pending' }
          ).catch(() => {
            // Keep UI responsive; signup flow also creates the document.
          });
        }
      }
      if (favsRes.status === 'fulfilled') setFavoriteJobIds(favsRes.value);
      if (cartRes.status === 'fulfilled') setCart(cartRes.value);
      if (appsRes.status === 'fulfilled') setApplications(appsRes.value);
      if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value);
      if (notifsRes.status === 'fulfilled') setNotifications(notifsRes.value);
      if (deliveriesRes.status === 'fulfilled') setDeliveries(deliveriesRes.value);

      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length === results.length) {
        setCloudConnected(false);
        showToast('تعذر تحميل بيانات حسابك من Cloud Firestore حالياً.', 'info');
      } else {
        setCloudConnected(true);
      }
    } finally {
      setCloudSyncing(false);
    }
  }, [user, showToast]);

  const refreshCloudData = useCallback(async () => {
    await loadPublicCatalog();
    if (user) {
      await loadUserCloudData();
    }
  }, [loadPublicCatalog, loadUserCloudData, user]);

  useEffect(() => {
    void loadPublicCatalog();
  }, [loadPublicCatalog]);

  useEffect(() => {
    if (!authReady) return;
    if (user) {
      void loadUserCloudData();
    } else {
      setShowAdminView(false);
      setAccountType(null);
      setVerificationStatus(null);
      setVerificationNote(null);
      setMyRoleChangeRequest(null);
      setUserCity('طور سيناء');
      setUserJobSpecialty(WORKER_JOB_TYPES[0]);
      setUserPhotoUrl(null);
      setUserCoverUrl(null);
      setActiveRoles(['buyer']);
      setSeekerProfile(EMPTY_SEEKER_PROFILE);
      setFavoriteJobIds([]);
      setLikedPostIds([]);
      setCart([]);
      setApplications([]);
      setOrders([]);
      setNotifications([]);
      setDeliveries([]);
      setRatedTransactionIds([]);
    }
  }, [authReady, user, loadUserCloudData]);

  // Sync likedPostIds for currently loaded posts when authenticated
  const postIdsKey = useMemo(() => posts.map((p) => p.id).join(','), [posts]);
  useEffect(() => {
    if (!user || posts.length === 0) return;
    let active = true;
    const ids = postIdsKey.split(',').filter(Boolean);
    void fetchMyLikedPostIdsForPage(user.uid, ids).then((liked) => {
      if (active) setLikedPostIds(liked);
    });
    return () => {
      active = false;
    };
  }, [user, postIdsKey, posts.length]);

  // Pagination handlers
  const handleLoadMoreJobs = useCallback(() => {
    if (!jobsHasMore || jobsLoadingMore || !jobsCursor) return;
    setJobsLoadingMore(true);
    void fetchJobsPage(JOBS_PAGE_SIZE, jobsCursor)
      .then((res) => {
        setJobs((prev) => {
          const existingIds = new Set(prev.map((j) => j.id));
          return [...prev, ...res.items.filter((j) => !existingIds.has(j.id))];
        });
        setJobsCursor(res.lastDoc);
        setJobsHasMore(res.hasMore);
      })
      .catch((err) => {
        showToast(extractSafeErrorMessage(err, 'تعذر تحميل المزيد من الوظائف.'), 'info');
      })
      .finally(() => setJobsLoadingMore(false));
  }, [jobsHasMore, jobsLoadingMore, jobsCursor, showToast]);

  const handleLoadMoreProducts = useCallback(() => {
    if (!productsHasMore || productsLoadingMore || !productsCursor) return;
    setProductsLoadingMore(true);
    void fetchProductsPage(PRODUCTS_PAGE_SIZE, productsCursor)
      .then((res) => {
        setProducts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          return [...prev, ...res.items.filter((p) => !existingIds.has(p.id))];
        });
        setProductsCursor(res.lastDoc);
        setProductsHasMore(res.hasMore);
      })
      .catch((err) => {
        showToast(extractSafeErrorMessage(err, 'تعذر تحميل المزيد من المنتجات.'), 'info');
      })
      .finally(() => setProductsLoadingMore(false));
  }, [productsHasMore, productsLoadingMore, productsCursor, showToast]);

  const handleLoadMorePosts = useCallback(() => {
    if (!postsHasMore || postsLoadingMore || !postsCursor) return;
    setPostsLoadingMore(true);
    void fetchPostsPage(POSTS_PAGE_SIZE, postsCursor)
      .then((res) => {
        setPosts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          return [...prev, ...res.items.filter((p) => !existingIds.has(p.id))];
        });
        setPostsCursor(res.lastDoc);
        setPostsHasMore(res.hasMore);
      })
      .catch((err) => {
        showToast(extractSafeErrorMessage(err, 'تعذر تحميل المزيد من المنشورات.'), 'info');
      })
      .finally(() => setPostsLoadingMore(false));
  }, [postsHasMore, postsLoadingMore, postsCursor, showToast]);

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
        jobsSubTab?: 'browse' | 'post' | 'profile' | 'saved' | 'near_you';
        jobId?: string;
        storeId?: string;
        marketTab?: 'seller_posts' | 'stores' | 'products' | 'cart' | 'add';
      }
    ) => {
      setShowAdminView(false);
      setSecondaryView('none');
      if (tab === 'jobs') {
        setJobsInitialSubTab(options?.jobsSubTab ?? 'browse');
        setJobsInitialSearch(options?.search ?? '');
        setJobsInitialJobId(options?.jobId ?? null);
        setJobsMountKey((k) => k + 1);
      }
      if (tab === 'market') {
        setMarketInitialStoreId(options?.storeId ?? null);
        setMarketInitialTab(options?.marketTab ?? null);
        setMarketMountKey((k) => k + 1);
      }
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleOpenFeedback = useCallback(() => {
    setShowAdminView(false);
    setSecondaryView('feedback');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenSupport = useCallback(() => {
    setShowAdminView(false);
    setSecondaryView('support');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleShareApp = useCallback(() => {
    void shareForsaApp().then((res) => {
      if (res.method === 'clipboard') {
        showToast('تم نسخ رابط تطبيق فرصة للمشاركة');
      } else if (res.method === 'failed') {
        showToast('تعذر مشاركة الرابط الآن. يمكنك نسخه من شريط المتصفح.', 'info');
      }
    });
  }, [showToast]);

  const handleToggleFavoriteJob = useCallback(
    (jobId: string) => {
      if (!requireAuth('حفظ الوظائف في المفضلة') || !user) return;
      const currentlyFav = favoriteJobIds.includes(jobId);
      const nextFav = !currentlyFav;
      setFavoriteJobIds((prev) =>
        nextFav ? [...prev, jobId] : prev.filter((id) => id !== jobId)
      );
      void setFavoriteJobInFirestore(user.uid, jobId, nextFav)
        .then(() => {
          showToast(nextFav ? 'تم حفظ الوظيفة في المفضلة' : 'تمت إزالة الوظيفة من المفضلة', 'info');
        })
        .catch((err) => {
          setFavoriteJobIds((prev) =>
            currentlyFav ? [...prev, jobId] : prev.filter((id) => id !== jobId)
          );
          showToast(extractSafeErrorMessage(err, 'تعذر تحديث المفضلة.'), 'info');
        });
    },
    [requireAuth, user, favoriteJobIds, showToast]
  );

  const handleApplyJob = useCallback(
    (job: JobListing, note: string) => {
      if (!requireAuth('التقديم على الوظيفة') || !user) return;
      const realJob = jobs.find((j) => j.id === job.id);
      if (!realJob) return;
      void submitFirestoreApplication(user, realJob, seekerProfile.fullName, note)
        .then(async (savedApp) => {
          setApplications((prev) => [savedApp, ...prev]);
          setJobs((prev) =>
            prev.map((j) =>
              j.id === realJob.id ? { ...j, applicantsCount: j.applicantsCount + 1 } : j
            )
          );
          const notif = await createFirestoreNotification(
            user,
            'تم تسجيل طلبك للوظيفة',
            `تم إرسال طلبك على "${realJob.title}" لدى ${realJob.employerName}.`,
            'jobs'
          );
          setNotifications((prev) => [notif, ...prev]);
          showToast('تم إرسال طلب التقديم وحفظه في قاعدة البيانات بنجاح');
        })
        .catch((err) => {
          showToast(extractSafeErrorMessage(err, 'تعذر حفظ طلب التقديم الآن.'), 'info');
        });
    },
    [requireAuth, user, jobs, seekerProfile.fullName, showToast]
  );

  const handleCreateJob = useCallback(
    (job: JobListing) => {
      if (!requireAuth('نشر وظيفة جديدة') || !user) return;
      void createFirestoreJob(user, job)
        .then((saved) => {
          setJobs((prev) => [saved, ...prev]);
          showToast('تم نشر الوظيفة وحفظها في Cloud Firestore بنجاح');
        })
        .catch((err) => {
          showToast(extractSafeErrorMessage(err, 'تعذر حفظ الوظيفة في قاعدة البيانات.'), 'info');
        });
    },
    [requireAuth, user, showToast]
  );

  const handleSaveSeekerProfile = useCallback(
    (profile: JobSeekerProfile) => {
      if (!requireAuth('حفظ ملف الباحث عن عمل') || !user) return;
      void saveUserPrivateProfile(user, profile, activeRoles, accountType)
        .then(() => {
          setSeekerProfile(profile);
          if (profile.city) setUserCity(profile.city);
          if (profile.jobSpecialty) setUserJobSpecialty(profile.jobSpecialty);
          showToast('تم حفظ ملفك وسيرتك الذاتية بشكل خاص وآمن على Firebase');
        })
        .catch((err) => {
          showToast(extractSafeErrorMessage(err, 'تعذر حفظ ملف الباحث الآن.'), 'info');
        });
    },
    [requireAuth, user, activeRoles, accountType, showToast]
  );

  const handleSaveWorkerPreferences = useCallback(
    (city: string, jobType: string) => {
      if (!requireAuth('حفظ المدينة ونوع الوظيفة') || !user) return;
      setUserCity(city);
      setUserJobSpecialty(jobType);
      setSeekerProfile((prev) => ({ ...prev, city, jobSpecialty: jobType }));
      void saveUserPublicDoc(
        user,
        seekerProfile.fullName || user.displayName || 'مستخدم فرصة',
        activeRoles,
        seekerProfile.governorate,
        city,
        accountType,
        { jobSpecialty: jobType }
      )
        .then(() => {
          showToast('تم حفظ مدينتك ونوع الوظيفة بنجاح');
        })
        .catch((err) => {
          showToast(extractSafeErrorMessage(err, 'تعذر حفظ التفضيلات الآن.'), 'info');
        });
    },
    [requireAuth, user, seekerProfile.fullName, seekerProfile.governorate, activeRoles, accountType, showToast]
  );

  const handleAddToCart = useCallback(
    (productId: string) => {
      if (!requireAuth('إضافة منتجات إلى السلة') || !user) return;
      const existing = cart.find((i) => i.productId === productId);
      const nextQty = Math.min(99, (existing?.quantity ?? 0) + 1);
      setCart((prev) =>
        existing
          ? prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i))
          : [...prev, { productId, quantity: nextQty }]
      );
      void setCartItemQtyInFirestore(user.uid, productId, nextQty)
        .then(() => {
          showToast('تمت إضافة المنتج إلى السلة');
        })
        .catch((err) => {
          showToast(extractSafeErrorMessage(err, 'تعذر تحديث السلة.'), 'info');
        });
    },
    [requireAuth, user, cart, showToast]
  );

  const handleUpdateCartQty = useCallback(
    (productId: string, delta: number) => {
      if (!user) return;
      const existing = cart.find((i) => i.productId === productId);
      if (!existing) return;
      const nextQty = existing.quantity + delta;
      setCart((prev) =>
        nextQty <= 0
          ? prev.filter((i) => i.productId !== productId)
          : prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i))
      );
      void setCartItemQtyInFirestore(user.uid, productId, nextQty).catch((err) => {
        showToast(extractSafeErrorMessage(err, 'تعذر تحديث الكمية.'), 'info');
      });
    },
    [user, cart, showToast]
  );

  const handlePlaceOrder = useCallback(
    (deliveryCity: string) => {
      if (!requireAuth('تأكيد طلب الشراء') || !user) return;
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

      void createFirestoreOrder(user, detailedItems, deliveryCity)
        .then(async (savedOrder) => {
          setOrders((prev) => [savedOrder, ...prev]);
          const cartIds = cart.map((i) => i.productId);
          setCart([]);
          await clearCartInFirestore(user.uid, cartIds);
          showToast('تم تسجيل طلب الشراء بنجاح');
        })
        .catch((err) => {
          showToast(extractSafeErrorMessage(err, 'تعذر تسجيل الطلب في قاعدة البيانات.'), 'info');
        });
    },
    [requireAuth, user, cart, products, showToast]
  );

  const handleCreateProduct = useCallback(
    (product: MarketProduct) => {
      if (!requireAuth('إضافة منتج إلى السوق') || !user) return;
      void createFirestoreProduct(user, product)
        .then(({ product: saved, newStore }) => {
          setProducts((prev) => [saved, ...prev]);
          if (newStore) {
            setStores((prev) => [newStore, ...prev]);
          }
          showToast('تم نشر المنتج وحفظه في Cloud Firestore بسعره المحدد');
        })
        .catch((err) => {
          showToast(extractSafeErrorMessage(err, 'تعذر نشر المنتج في قاعدة البيانات.'), 'info');
        });
    },
    [requireAuth, user, showToast]
  );

  const handleUploadAvatar = useCallback(
    async (file: File) => {
      if (!requireAuth('تغيير الصورة الشخصية') || !user) return;
      setAvatarUploading(true);
      try {
        const uploaded = await uploadUserAvatar(user.uid, file);
        await saveUserAvatarUrl(
          user,
          uploaded.photoUrl,
          seekerProfile.fullName || user.displayName || 'مستخدم فرصة',
          activeRoles,
          userCity || seekerProfile.city,
          accountType
        );
        setUserPhotoUrl(uploaded.photoUrl);
        setPosts((prev) =>
          prev.map((p) =>
            p.authorId === user.uid ? { ...p, authorAvatar: uploaded.photoUrl } : p
          )
        );
        showToast('تم حفظ صورتك الشخصية وتحديثها في كل مكان بنجاح');
      } catch (err) {
        showToast(extractSafeErrorMessage(err, 'تعذر تحديث الصورة الشخصية الآن.'), 'info');
      } finally {
        setAvatarUploading(false);
      }
    },
    [requireAuth, user, seekerProfile.fullName, seekerProfile.city, activeRoles, userCity, accountType, showToast]
  );

  const handleUploadCover = useCallback(
    async (file: File) => {
      if (!requireAuth('تغيير صورة الغلاف') || !user) return;
      setCoverUploading(true);
      try {
        const uploaded = await uploadUserCover(user.uid, file);
        await saveUserCoverUrl(
          user,
          uploaded.coverPhotoUrl,
          seekerProfile.fullName || user.displayName || 'مستخدم فرصة',
          activeRoles,
          userCity || seekerProfile.city,
          accountType
        );
        setUserCoverUrl(uploaded.coverPhotoUrl);
        showToast('تم تحديث صورة الغلاف بنجاح');
      } catch (err) {
        showToast(extractSafeErrorMessage(err, 'تعذر تحديث صورة الغلاف الآن.'), 'info');
      } finally {
        setCoverUploading(false);
      }
    },
    [requireAuth, user, seekerProfile.fullName, seekerProfile.city, activeRoles, userCity, accountType, showToast]
  );

  const handleCreatePost = useCallback(
    async (payload: PostSubmitPayload): Promise<boolean> => {
      if (!requireAuth('نشر منشور جديد') || !user) return false;
      try {
        let mediaType: 'image' | 'video' | undefined;
        let mediaUrl: string | undefined;
        let mediaUrls: string[] | undefined;
        if (payload.videoUrl) {
          mediaType = 'video';
          mediaUrl = payload.videoUrl.trim();
        } else if (payload.mediaFiles && payload.mediaFiles.length > 0) {
          const uploadedUrls = await uploadSellerPostImages(user.uid, payload.mediaFiles);
          if (uploadedUrls.length > 0) {
            mediaType = 'image';
            mediaUrl = uploadedUrls[0];
            mediaUrls = uploadedUrls;
          }
        } else if (payload.mediaFile) {
          const uploaded = await uploadSellerPostMedia(user.uid, payload.mediaFile);
          mediaType = uploaded.mediaType;
          mediaUrl = uploaded.mediaUrl;
          mediaUrls = [uploaded.mediaUrl];
        }

        const isSellerPost = payload.postType === 'seller';
        const authorRole = isSellerPost
          ? 'بائع / صاحب متجر'
          : accountType === 'worker'
          ? 'صنايعي / مقدم خدمة'
          : 'عضو فرصة';

        const saved = await createFirestorePost(
          user,
          payload.content,
          seekerProfile.fullName || user.displayName || 'مستخدم فرصة',
          authorRole,
          payload.city ? `${payload.governorate} · ${payload.city}` : payload.governorate || userCity || seekerProfile.city || 'طور سيناء',
          {
            authorAvatar: userPhotoUrl,
            postType: payload.postType,
            governorate: payload.governorate,
            city: payload.city,
            mediaType,
            mediaUrl,
            mediaUrls,
            priceEgp: payload.priceEgp,
            contactPhone: payload.contactPhone,
          }
        );
        setPosts((prev) => [saved, ...prev]);
        showToast(isSellerPost ? 'تم نشر إعلان المتجر لجميع المستخدمين بنجاح' : 'تم نشر المنشور بنجاح');
        return true;
      } catch (err) {
        showToast(extractSafeErrorMessage(err, 'تعذر نشر المنشور الآن.'), 'info');
        return false;
      }
    },
    [requireAuth, user, accountType, seekerProfile.fullName, seekerProfile.city, userCity, userPhotoUrl, showToast]
  );

  const [isPostAdminClaim, setIsPostAdminClaim] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user) {
      setIsPostAdminClaim(false);
      return () => {
        active = false;
      };
    }
    void user
      .getIdTokenResult()
      .then((res) => {
        if (active) {
          setIsPostAdminClaim(res.claims.admin === true);
        }
      })
      .catch(() => {
        if (active) {
          setIsPostAdminClaim(false);
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleUpdatePost = useCallback(
    async (postId: string, payload: PostSubmitPayload): Promise<boolean> => {
      if (!requireAuth('تعديل المنشور') || !user) return false;
      try {
        const updated = await updateFirestorePost(postId, {
          content: payload.content,
          governorate: payload.governorate,
          city: payload.city,
          priceEgp: payload.priceEgp,
          contactPhone: payload.contactPhone,
        });
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  content: updated.content,
                  location: updated.location,
                  governorate: updated.governorate,
                  city: updated.city,
                  ...(updated.priceEgp !== undefined ? { priceEgp: updated.priceEgp } : {}),
                  ...(updated.contactPhone !== undefined
                    ? { contactPhone: updated.contactPhone }
                    : {}),
                }
              : p
          )
        );
        showToast('تم حفظ تعديلات المنشور بنجاح');
        return true;
      } catch (err) {
        showToast(extractSafeErrorMessage(err, 'تعذر تعديل المنشور الآن.'), 'info');
        return false;
      }
    },
    [requireAuth, user, showToast]
  );

  const handleDeletePost = useCallback(
    async (postId: string): Promise<boolean> => {
      if (!requireAuth('حذف المنشور') || !user) return false;
      try {
        await deleteFirestorePostWithComments(postId);
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        setLikedPostIds((prev) => prev.filter((id) => id !== postId));
        showToast('تم حذف المنشور والتعليقات بنجاح');
        return true;
      } catch (err) {
        showToast(extractSafeErrorMessage(err, 'تعذر حذف المنشور الآن.'), 'info');
        return false;
      }
    },
    [requireAuth, user, showToast]
  );

  const handleToggleLikePost = useCallback(
    (postId: string) => {
      if (!requireAuth('الإعجاب بالمنشورات') || !user) return;
      const currentlyLiked = likedPostIds.includes(postId);
      setLikedPostIds((prev) =>
        currentlyLiked ? prev.filter((id) => id !== postId) : [...prev, postId]
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likes: Math.max(0, p.likes + (currentlyLiked ? -1 : 1)) } : p
        )
      );
      void togglePostLikeAtomic(user, postId, currentlyLiked).catch((err) => {
        setLikedPostIds((prev) =>
          currentlyLiked ? [...prev, postId] : prev.filter((id) => id !== postId)
        );
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, likes: Math.max(0, p.likes + (currentlyLiked ? 1 : -1)) } : p
          )
        );
        showToast(extractSafeErrorMessage(err, 'تعذر تحديث الإعجاب الآن.'), 'info');
      });
    },
    [requireAuth, user, likedPostIds, showToast]
  );

  const handleCreateDelivery = useCallback(
    (req: DeliveryRequest) => {
      if (!requireAuth('إنشاء طلب توصيل') || !user) return;
      void createFirestoreDeliveryRequest(user, req)
        .then((saved) => {
          setDeliveries((prev) => [saved, ...prev]);
          showToast('تم نشر طلب التوصيل في Cloud Firestore بنجاح');
        })
        .catch((err) => {
          showToast(extractSafeErrorMessage(err, 'تعذر حفظ طلب التوصيل الآن.'), 'info');
        });
    },
    [requireAuth, user, showToast]
  );

  const handleAcceptBid = useCallback(
    (deliveryId: string, bidId: string) => {
      if (!requireAuth('قبول عرض المندوب') || !user) return;
      void acceptFirestoreBid(deliveryId, bidId)
        .then(() => {
          setDeliveries((prev) =>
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
    },
    [requireAuth, user, showToast]
  );

  const handleSubmitBid = useCallback(
    (deliveryId: string, bid: DeliveryBid) => {
      if (!requireAuth('إرسال عرض سعر كمندوب') || !user) return;
      void submitFirestoreBid(user, deliveryId, bid)
        .then((savedBid) => {
          setDeliveries((prev) =>
            prev.map((d) =>
              d.id === deliveryId ? { ...d, bids: [...d.bids, savedBid] } : d
            )
          );
          showToast('تمت إضافة عرض السعر في Cloud Firestore بنجاح');
        })
        .catch((err) => {
          showToast(extractSafeErrorMessage(err, 'تعذر إرسال العرض الآن.'), 'info');
        });
    },
    [requireAuth, user, showToast]
  );

  const handleRequestRoleChange = useCallback(
    async (requestedType: SingleAccountType, reason: string): Promise<boolean> => {
      if (!requireAuth('إرسال طلب تغيير الفئة') || !user) return false;
      const currentType: SingleAccountType =
        accountType && accountType !== 'client' ? accountType : 'buyer';
      try {
        const saved = await submitRoleChangeRequest(user, {
          fullName: seekerProfile.fullName || user.displayName || 'مستخدم فرصة',
          currentType,
          requestedType,
          reason,
        });
        setMyRoleChangeRequest(saved);
        showToast('تم إرسال طلب تغيير الفئة لفريق الدعم بنجاح');
        return true;
      } catch (err) {
        showToast(extractSafeErrorMessage(err, 'تعذر إرسال طلب تغيير الفئة الآن.'), 'info');
        return false;
      }
    },
    [requireAuth, user, accountType, seekerProfile.fullName, showToast]
  );

  const handleResubmitVerificationDocs = useCallback(
    async (
      chosenType: SingleAccountType,
      city: string,
      jobSpecialty: string,
      nationalIdDoc: ProcessedVerificationDoc
    ): Promise<boolean> => {
      if (!requireAuth('رفع مستندات التوثيق') || !user) return false;
      try {
        const uploadedId = await uploadVerificationDocument(user.uid, 'national_id', nationalIdDoc);
        await submitVerificationRequest(user, {
          fullName: seekerProfile.fullName || user.displayName || 'مستخدم فرصة',
          accountType: chosenType,
          city,
          jobSpecialty: chosenType === 'worker' ? jobSpecialty : '',
          nationalId: uploadedId,
        });
        await saveUserPublicDoc(
          user,
          seekerProfile.fullName || user.displayName || 'مستخدم فرصة',
          [accountTypeToRole(chosenType)],
          seekerProfile.governorate,
          city,
          chosenType,
          {
            jobSpecialty: chosenType === 'worker' ? jobSpecialty : undefined,
            verificationStatus: 'pending',
            hasNationalId: true,
          }
        );
        setVerificationStatus('pending');
        setVerificationNote(null);
        showToast('تم رفع صورة البطاقة بنجاح وهي الآن قيد مراجعة الإدارة');
        return true;
      } catch (err) {
        showToast(extractSafeErrorMessage(err, 'تعذر رفع صورة البطاقة الآن.'), 'info');
        return false;
      }
    },
    [requireAuth, user, seekerProfile.fullName, seekerProfile.governorate, showToast]
  );

  const handleSignUpWithDocs = useCallback(
    async (payload: SignUpPayload) => {
      const createdUser = await signUpWithEmail(
        payload.name,
        payload.email,
        payload.password,
        payload.accountType
      );
      if (!createdUser) return;

      const singleRole = accountTypeToRole(payload.accountType);
      setAccountType(payload.accountType);
      setActiveRoles([singleRole]);
      setUserCity(payload.city);
      setUserJobSpecialty(payload.jobSpecialty);
      setVerificationStatus('pending');
      setVerificationNote(null);
      setSeekerProfile((prev) => ({
        ...prev,
        fullName: payload.name.trim() || prev.fullName,
        city: payload.city,
        jobSpecialty: payload.jobSpecialty,
      }));

      // Immediately create users/{uid} with pending status before slow uploads
      try {
        await saveUserPublicDoc(
          createdUser,
          payload.name.trim(),
          [singleRole],
          seekerProfile.governorate,
          payload.city,
          payload.accountType,
          {
            jobSpecialty: payload.accountType === 'worker' ? payload.jobSpecialty : undefined,
            verificationStatus: 'pending',
            hasNationalId: false,
          }
        );
      } catch (err) {
        showToast(
          extractSafeErrorMessage(
            err,
            'تعذر إنشاء سجل حسابك في قاعدة البيانات الآن. تأكد من نشر firestore.rules.'
          ),
          'info'
        );
      }

      try {
        const uploadedId = await uploadVerificationDocument(
          createdUser.uid,
          'national_id',
          payload.nationalIdDoc
        );

        await saveUserPublicDoc(
          createdUser,
          payload.name.trim(),
          [singleRole],
          seekerProfile.governorate,
          payload.city,
          payload.accountType,
          {
            jobSpecialty: payload.accountType === 'worker' ? payload.jobSpecialty : undefined,
            verificationStatus: 'pending',
            hasNationalId: true,
          }
        );

        await submitVerificationRequest(createdUser, {
          fullName: payload.name.trim(),
          accountType: payload.accountType,
          city: payload.city,
          jobSpecialty: payload.accountType === 'worker' ? payload.jobSpecialty : '',
          nationalId: uploadedId,
        });

        showToast('تم إنشاء حسابك وإرسال صورة البطاقة الشخصية لمراجعة الإدارة');
      } catch (err) {
        showToast(
          extractSafeErrorMessage(
            err,
            'تم إنشاء الحساب، ولكن تعذر حفظ صورة البطاقة الآن. يمكنك إعادة رفعها من صفحة حسابي.'
          ),
          'info'
        );
      }
      handleNavigate('home');
    },
    [signUpWithEmail, seekerProfile.governorate, showToast, handleNavigate]
  );

  const handleMarkAllRead = useCallback(() => {
    if (!user) return;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    void Promise.all(unread.map((n) => markFirestoreNotificationRead(n.id))).catch(() => {
      // Keep UI responsive.
    });
    showToast('تم تحديد جميع الإشعارات كمقروءة', 'info');
  }, [user, notifications, showToast]);

  const handleMarkRead = useCallback(
    (notifId: string) => {
      if (!user) return;
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
      );
      void markFirestoreNotificationRead(notifId).catch(() => {
        // Keep UI responsive.
      });
    },
    [user]
  );

  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#0A2463] flex flex-col">
      {showSplash && (
        <SplashScreen
          onDismiss={(tab) => {
            setShowSplash(false);
            if (tab) handleNavigate(tab);
          }}
        />
      )}

      <AppHeader
        activeTab={activeTab}
        hideOnMobileHome={activeTab === 'home' && !showAdminView && secondaryView === 'none'}
        onSelectTab={(tab) => handleNavigate(tab)}
        unreadNotifications={unreadCount}
        selectedGovernorate={selectedGovernorate}
        selectedCity={selectedCity}
        onOpenLocationPicker={() => setLocationPickerOpen(true)}
        userPhotoUrl={userPhotoUrl}
        userName={seekerProfile.fullName || user?.displayName || ''}
        isSignedIn={Boolean(user)}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onQuickSearch={() => {
          setShowAdminView(false);
          setSecondaryView('none');
          if (activeTab !== 'home') {
            setActiveTab('home');
            setHomeSearchOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setHomeSearchOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-6 pt-5 pb-24 lg:pb-12">
        {showAdminView ? (
          <AdminPage
            user={user}
            onBack={() => setShowAdminView(false)}
            onToast={showToast}
          />
        ) : secondaryView === 'feedback' ? (
          <FeedbackPage
            user={user}
            userName={seekerProfile.fullName || user?.displayName || ''}
            userPhotoUrl={userPhotoUrl}
            onBack={() => setSecondaryView('none')}
            onRequireSignIn={() => handleNavigate('account')}
            onToast={showToast}
          />
        ) : secondaryView === 'support' ? (
          <SupportPage
            user={user}
            userName={seekerProfile.fullName || user?.displayName || ''}
            userPhone={seekerProfile.phone}
            onBack={() => setSecondaryView('none')}
            onRequireSignIn={() => handleNavigate('account')}
            onToast={showToast}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomePage
                posts={posts}
                jobs={jobs}
                products={products}
                stores={stores}
                deliveries={deliveries}
                favoriteJobIds={favoriteJobIds}
                likedPostIds={likedPostIds}
                selectedGovernorate={selectedGovernorate}
                selectedCity={selectedCity}
                onSelectLocation={(gov, city) => {
                  setSelectedGovernorate(gov);
                  setSelectedCity(city);
                }}
                onOpenLocationPicker={() => setLocationPickerOpen(true)}
                unreadNotifications={unreadCount}
                onOpenNotifications={() => setNotificationsOpen(true)}
                composerOpen={homeComposerOpen}
                onSetComposerOpen={setHomeComposerOpen}
                searchBarOpen={homeSearchOpen}
                onSetSearchBarOpen={setHomeSearchOpen}
                currentUser={user}
                isSignedIn={Boolean(user)}
                isSeller={accountType === 'seller' || activeRoles.includes('seller')}
                isPostAdmin={isPostAdminClaim}
                userPhotoUrl={userPhotoUrl}
                userName={seekerProfile.fullName || user?.displayName || ''}
                userPhone={seekerProfile.phone}
                postsHasMore={postsHasMore}
                postsLoadingMore={postsLoadingMore}
                onLoadMorePosts={handleLoadMorePosts}
                onCreatePost={handleCreatePost}
                onUpdatePost={handleUpdatePost}
                onDeletePost={handleDeletePost}
                onToggleLikePost={handleToggleLikePost}
                onToggleFavoriteJob={handleToggleFavoriteJob}
                onAddToCart={handleAddToCart}
                onToast={showToast}
                onOpenFeedback={handleOpenFeedback}
                onOpenSupport={handleOpenSupport}
                onShareApp={handleShareApp}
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
                jobsHasMore={jobsHasMore}
                jobsLoadingMore={jobsLoadingMore}
                onLoadMoreJobs={handleLoadMoreJobs}
                initialSubTab={jobsInitialSubTab}
                initialSearch={jobsInitialSearch}
                initialJobId={jobsInitialJobId}
                onToggleFavoriteJob={handleToggleFavoriteJob}
                onApplyJob={handleApplyJob}
                onCreateJob={handleCreateJob}
                onSaveSeekerProfile={handleSaveSeekerProfile}
                isSignedIn={Boolean(user)}
                isWorker={accountType === 'worker' || activeRoles.includes('job_seeker')}
                workerCity={userCity || seekerProfile.city}
                workerJobType={userJobSpecialty || seekerProfile.jobSpecialty || WORKER_JOB_TYPES[0]}
                onSaveWorkerPreferences={handleSaveWorkerPreferences}
                onGoToAccount={() => handleNavigate('account')}
              />
            )}

            {activeTab === 'market' && (
              <MarketPage
                key={marketMountKey}
                products={products}
                stores={stores}
                posts={posts}
                likedPostIds={likedPostIds}
                currentUser={user}
                isSignedIn={Boolean(user)}
                isSeller={accountType === 'seller' || activeRoles.includes('seller')}
                isPostAdmin={isPostAdminClaim}
                userPhotoUrl={userPhotoUrl}
                userName={seekerProfile.fullName || user?.displayName || ''}
                userPhone={seekerProfile.phone}
                cart={cart}
                orders={orders}
                productsHasMore={productsHasMore}
                productsLoadingMore={productsLoadingMore}
                onLoadMoreProducts={handleLoadMoreProducts}
                initialStoreId={marketInitialStoreId}
                initialTab={marketInitialTab}
                onAddToCart={handleAddToCart}
                onUpdateCartQty={handleUpdateCartQty}
                onPlaceOrder={handlePlaceOrder}
                onCreateProduct={handleCreateProduct}
                onCreatePost={handleCreatePost}
                onUpdatePost={handleUpdatePost}
                onDeletePost={handleDeletePost}
                onToggleLikePost={handleToggleLikePost}
                onGoToAccount={() => handleNavigate('account')}
                onToast={showToast}
                ratedTransactionIds={ratedTransactionIds}
                onTransactionRated={(txId) =>
                  setRatedTransactionIds((prev) => (prev.includes(txId) ? prev : [...prev, txId]))
                }
              />
            )}

            {activeTab === 'delivery' && (
              <DeliveryPage
                deliveries={deliveries}
                couriers={couriers}
                currentUserName={seekerProfile.fullName || user?.displayName || ''}
                currentUser={user}
                onCreateDelivery={handleCreateDelivery}
                onAcceptBid={handleAcceptBid}
                onSubmitBid={handleSubmitBid}
                onToast={showToast}
                ratedTransactionIds={ratedTransactionIds}
                onTransactionRated={(txId) =>
                  setRatedTransactionIds((prev) => (prev.includes(txId) ? prev : [...prev, txId]))
                }
              />
            )}

            {activeTab === 'account' && (
              <AccountPage
                userName={seekerProfile.fullName || user?.displayName || ''}
                user={user}
                userPhotoUrl={userPhotoUrl}
                userCoverUrl={userCoverUrl}
                avatarUploading={avatarUploading}
                coverUploading={coverUploading}
                onUploadAvatar={(file) => void handleUploadAvatar(file)}
                onUploadCover={(file) => void handleUploadCover(file)}
                authLoading={authLoading}
                authError={authError}
                accountType={accountType}
                verificationStatus={verificationStatus}
                verificationNote={verificationNote}
                myRoleChangeRequest={myRoleChangeRequest}
                onRequestRoleChange={handleRequestRoleChange}
                cloudConnected={cloudConnected}
                cloudSyncing={cloudSyncing}
                cloudSyncedStats={{
                  jobs: jobs.length,
                  products: products.length,
                  deliveries: deliveries.length,
                }}
                onSignInEmail={(email, password) => {
                  void signInWithEmail(email, password).then((signedIn) => {
                    if (signedIn) {
                      showToast('تم تسجيل الدخول بنجاح');
                      handleNavigate('home');
                    }
                  });
                }}
                onSignUpEmail={handleSignUpWithDocs}
                onResubmitDocs={handleResubmitVerificationDocs}
                onResetPassword={async (email) => {
                  const sent = await resetPasswordByEmail(email);
                  if (sent) {
                    showToast('تم إرسال رابط إعادة تعيين كلمة السر إلى بريدك', 'info');
                  }
                  return sent;
                }}
                onSignOut={() => {
                  void signOutUser().then(() => {
                    showToast('تم تسجيل الخروج بنجاح', 'info');
                  });
                }}
                onClearAuthError={clearAuthError}
                onRefreshCloud={() => void refreshCloudData()}
                activeRoles={activeRoles}
                notifications={notifications}
                applicationsCount={applications.length}
                favoriteJobsCount={favoriteJobIds.length}
                orders={orders}
                applications={applications}
                onOpenAdminPage={() => {
                  setShowAdminView(true);
                  setSecondaryView('none');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenFeedback={handleOpenFeedback}
                onOpenSupport={handleOpenSupport}
                onShareApp={handleShareApp}
                onMarkAllRead={handleMarkAllRead}
                onMarkRead={handleMarkRead}
                onNavigate={(tab, options) => handleNavigate(tab, options)}
                onReplaySplash={() => setShowSplash(true)}
                ratedTransactionIds={ratedTransactionIds}
                onTransactionRated={(txId) =>
                  setRatedTransactionIds((prev) => (prev.includes(txId) ? prev : [...prev, txId]))
                }
                onToast={showToast}
              />
            )}
          </>
        )}
      </main>

      <footer className="hidden lg:block border-t border-[#DCE7F5] bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-4 text-xs text-[#6B7A90]">
          <span>© 2026 فرصة — FORSA · انطلاقاً من طور سيناء وجنوب سيناء إلى كل مصر</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleOpenFeedback}
              className="hover:text-[#1D4ED8] font-medium cursor-pointer"
            >
              آراء واقتراحات
            </button>
            <button
              type="button"
              onClick={handleOpenSupport}
              className="hover:text-[#1D4ED8] font-medium cursor-pointer"
            >
              فريق الدعم
            </button>
            <button
              type="button"
              onClick={handleShareApp}
              className="hover:text-[#1D4ED8] font-medium cursor-pointer"
            >
              مشاركة التطبيق
            </button>
          </div>
        </div>
      </footer>

      <BottomNav
        activeTab={activeTab}
        cartCount={totalCartItems}
        onSelectTab={(tab) => {
          setNotificationsOpen(false);
          handleNavigate(tab);
        }}
      />

      <LocationPickerModal
        open={locationPickerOpen}
        selectedGovernorate={selectedGovernorate}
        selectedCity={selectedCity}
        onSelectLocation={(gov, city) => {
          setSelectedGovernorate(gov);
          setSelectedCity(city);
          if (activeTab !== 'home') {
            handleNavigate('home');
          }
        }}
        onClose={() => setLocationPickerOpen(false)}
      />

      {notificationsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="الإشعارات والرسائل"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setNotificationsOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-[#F4F9FF] rounded-t-3xl sm:rounded-3xl border border-[#DCE7F5] shadow-2xl p-5 pb-8 sm:pb-6 space-y-4 animate-forsa-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-[#DCE7F5] mx-auto sm:hidden" />

            <div className="flex items-center justify-between border-b border-[#DCE7F5] pb-3">
              <h2 className="font-display text-lg font-extrabold text-[#0A2463] flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-[#2563EB]" />
                <span>الإشعارات والرسائل</span>
              </h2>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full bg-white border border-[#DCE7F5] flex items-center justify-center text-[#0A2463] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {notifications.length > 0 ? (
              <ul className="divide-y divide-[#DCE7F5] max-h-60 overflow-y-auto bg-white rounded-2xl border border-[#DCE7F5] p-3">
                {notifications.slice(0, 8).map((n) => (
                  <li key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => {
                        handleMarkRead(n.id);
                        setNotificationsOpen(false);
                        handleNavigate(n.targetTab);
                      }}
                      className="w-full text-right cursor-pointer"
                    >
                      <p
                        className={`text-xs font-bold ${
                          n.read ? 'text-[#0A2463]' : 'text-[#1D4ED8]'
                        }`}
                      >
                        {n.title}
                      </p>
                      <p className="text-[11px] text-[#6B7A90] mt-0.5 line-clamp-2">{n.body}</p>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="bg-white rounded-2xl border border-[#DCE7F5] p-5 text-center text-xs text-[#6B7A90]">
                {user
                  ? 'لا توجد رسائل أو إشعارات جديدة حالياً.'
                  : 'سجّل الدخول لمتابعة رسائلك وإشعارات طلباتك.'}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(false);
                  handleOpenSupport();
                }}
                className="min-h-[44px] px-3 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Headphones className="w-4 h-4" />
                <span>مراسلة فريق الدعم</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(false);
                  handleNavigate('account');
                }}
                className="min-h-[44px] px-3 rounded-xl bg-white border border-[#DCE7F5] text-[#1D4ED8] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>حسابي وكل الإشعارات</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
