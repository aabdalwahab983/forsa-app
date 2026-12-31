import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  Bike,
  Bookmark,
  Briefcase,
  Building2,
  ChevronLeft,
  Headphones,
  Heart,
  MapPin,
  Megaphone,
  MessageSquareHeart,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Star,
  Store,
  X,
} from 'lucide-react';
import { ForsaLogo } from '../components/ForsaLogo';
import { PostCard } from '../components/PostCard';
import { SafeImage } from '../components/SafeImage';
import { SellerPostComposer, type PostSubmitPayload } from '../components/SellerPostComposer';
import {
  ALL_EGYPT_GOVERNORATES_LABEL,
  HERO_TOR_SINAI_IMAGE,
} from '../data/constants';
import { formatEgp } from '../lib/format';
import type {
  AppTab,
  DeliveryRequest,
  JobListing,
  MarketProduct,
  SocialPost,
  Storefront,
} from '../types/forsa';

interface HomePageProps {
  posts: SocialPost[];
  jobs: JobListing[];
  products: MarketProduct[];
  stores: Storefront[];
  deliveries: DeliveryRequest[];
  favoriteJobIds: string[];
  likedPostIds: string[];
  selectedGovernorate: string;
  selectedCity: string;
  onSelectLocation: (governorate: string, city: string) => void;
  onOpenLocationPicker: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  composerOpen: boolean;
  onSetComposerOpen: (open: boolean) => void;
  searchBarOpen: boolean;
  onSetSearchBarOpen: (open: boolean) => void;
  currentUser?: User | null;
  isSignedIn: boolean;
  isSeller: boolean;
  isPostAdmin?: boolean;
  userPhotoUrl?: string | null;
  userName?: string;
  userPhone?: string;
  postsHasMore: boolean;
  postsLoadingMore: boolean;
  onLoadMorePosts: () => void;
  onCreatePost: (payload: PostSubmitPayload) => Promise<boolean>;
  onUpdatePost?: (postId: string, payload: PostSubmitPayload) => Promise<boolean>;
  onDeletePost?: (postId: string) => Promise<boolean>;
  onToggleLikePost: (postId: string) => void;
  onToggleFavoriteJob: (jobId: string) => void;
  onAddToCart: (productId: string) => void;
  onToast?: (text: string, tone?: 'success' | 'info') => void;
  onOpenFeedback?: () => void;
  onOpenSupport?: () => void;
  onShareApp?: () => void;
  onNavigate: (
    tab: AppTab,
    options?: {
      search?: string;
      jobsSubTab?: 'browse' | 'post' | 'profile' | 'saved';
      marketTab?: 'seller_posts' | 'stores' | 'products' | 'cart' | 'add';
      jobId?: string;
      storeId?: string;
    }
  ) => void;
}

function matchesLocation(
  selectedGov: string,
  selectedCity: string,
  gov?: string,
  city?: string,
  location?: string
): boolean {
  if (selectedGov === ALL_EGYPT_GOVERNORATES_LABEL) return true;
  const targetGov = selectedGov.trim();
  const govMatches =
    (gov && gov.trim() === targetGov) ||
    (city && city.includes(targetGov)) ||
    (location && location.includes(targetGov));

  if (!govMatches) return false;

  if (!selectedCity.trim()) return true;
  const targetCity = selectedCity.trim();
  return (
    (city && city.includes(targetCity)) ||
    (location && location.includes(targetCity)) ||
    false
  );
}

export const HomePage: React.FC<HomePageProps> = ({
  posts,
  jobs,
  products,
  stores,
  favoriteJobIds,
  likedPostIds,
  selectedGovernorate,
  selectedCity,
  onSelectLocation,
  onOpenLocationPicker,
  unreadNotifications,
  onOpenNotifications,
  composerOpen,
  onSetComposerOpen,
  searchBarOpen,
  onSetSearchBarOpen,
  currentUser = null,
  isSignedIn,
  isSeller,
  isPostAdmin = false,
  userPhotoUrl,
  userName,
  userPhone,
  postsHasMore,
  postsLoadingMore,
  onLoadMorePosts,
  onCreatePost,
  onUpdatePost,
  onDeletePost,
  onToggleLikePost,
  onToggleFavoriteJob,
  onAddToCart,
  onToast,
  onOpenFeedback,
  onOpenSupport,
  onShareApp,
  onNavigate,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [savedProductIds, setSavedProductIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('forsa_saved_products');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const composerSectionRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const latestPostsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (searchBarOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);
      onSetSearchBarOpen(false);
    }
  }, [searchBarOpen, onSetSearchBarOpen]);

  useEffect(() => {
    if (composerOpen) {
      setTimeout(() => {
        composerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  }, [composerOpen]);

  const likedSet = useMemo(() => new Set(likedPostIds), [likedPostIds]);
  const favJobSet = useMemo(() => new Set(favoriteJobIds), [favoriteJobIds]);
  const savedProductSet = useMemo(() => new Set(savedProductIds), [savedProductIds]);
  const q = searchInput.trim().toLowerCase();

  const toggleSaveProduct = (productId: string) => {
    const exists = savedProductSet.has(productId);
    const next = exists
      ? savedProductIds.filter((id) => id !== productId)
      : [...savedProductIds, productId];
    setSavedProductIds(next);
    try {
      localStorage.setItem('forsa_saved_products', JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
    onToast?.(exists ? 'تمت إزالة المنتج من المفضلة' : 'تم حفظ المنتج في المفضلة', 'info');
  };

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (!matchesLocation(selectedGovernorate, selectedCity, p.governorate, p.city, p.location)) {
        return false;
      }
      if (!q) return true;
      const combined = `${p.content} ${p.authorName} ${p.location} ${p.governorate ?? ''} ${p.city ?? ''}`;
      return combined.toLowerCase().includes(q);
    });
  }, [posts, selectedGovernorate, selectedCity, q]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!matchesLocation(selectedGovernorate, selectedCity, p.governorate, p.city)) return false;
      if (!q) return true;
      const combined = `${p.title} ${p.description} ${p.category} ${p.storeName} ${p.governorate} ${p.city}`;
      return combined.toLowerCase().includes(q);
    });
  }, [products, selectedGovernorate, selectedCity, q]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (!matchesLocation(selectedGovernorate, selectedCity, j.governorate, j.city)) return false;
      if (!q) return true;
      const combined = `${j.title} ${j.employerName} ${j.description} ${j.governorate} ${j.city} ${j.jobType}`;
      return combined.toLowerCase().includes(q);
    });
  }, [jobs, selectedGovernorate, selectedCity, q]);

  const locationButtonLabel =
    selectedGovernorate === ALL_EGYPT_GOVERNORATES_LABEL
      ? 'حدد موقعك'
      : selectedCity
      ? `${selectedGovernorate}، ${selectedCity}`
      : selectedGovernorate;

  const scrollToLatestPosts = () => {
    latestPostsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-5 animate-forsa-fade-up">
      {/* 1. TOP GRADIENT BANNER: Navy #1E3A8A -> Blue #2563EB -> Turquoise #00A99D */}
      <section
        aria-label="رأس صفحة فرصة والبحث وتحديد الموقع"
        className="relative -mx-4 -mt-5 sm:mx-0 sm:mt-0 overflow-hidden rounded-b-[28px] sm:rounded-3xl bg-gradient-to-l from-[#1E3A8A] via-[#2563EB] to-[#00A99D] shadow-[0_12px_30px_-10px_rgba(30,58,138,0.38)] min-h-[205px] sm:min-h-[230px] flex flex-col justify-between p-4 sm:p-6"
      >
        {/* Subtle Background Coastal Texture */}
        <img
          src={HERO_TOR_SINAI_IMAGE}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-20 mix-blend-luminosity"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[#1E3A8A]/90 via-[#2563EB]/75 to-[#00A99D]/85"
        />

        {/* Top Bar inside Banner: Bell + Forsa Logo (Right) | "حدد موقعك" Pin Button (Left) */}
        <div className="relative z-10 flex items-center justify-between gap-2 pt-1">
          {/* Right in RTL: Notification Bell + Forsa Logo */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`الإشعارات${unreadNotifications > 0 ? ` (${unreadNotifications} غير مقروءة)` : ''}`}
              className="relative w-10 h-10 rounded-full bg-white hover:bg-[#F4F9FF] text-[#0A2463] shadow-md flex items-center justify-center cursor-pointer transition-transform active:scale-95 shrink-0"
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#FF8A00] ring-2 ring-white" />
              )}
            </button>

            <div className="flex items-center gap-2 select-none">
              <ForsaLogo size={38} className="shadow-md" />
              <div className="leading-tight drop-shadow-[0_2px_6px_rgba(10,36,99,0.35)]">
                <span className="block font-display text-lg sm:text-xl font-extrabold text-white tracking-tight">
                  Forsa
                </span>
                <span className="block text-[11px] font-bold text-[#CCFBF1] -mt-0.5">
                  فرصة
                </span>
              </div>
            </div>
          </div>

          {/* Left in RTL: "حدد موقعك" Pin Button (27 Governorates + Cities) */}
          <button
            type="button"
            onClick={onOpenLocationPicker}
            aria-label="تحديد الموقع من 27 محافظة مصرية"
            className="min-h-[38px] px-3.5 rounded-full bg-white hover:bg-[#F4F9FF] text-[#1D4ED8] shadow-md text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 max-w-[175px] sm:max-w-[230px] cursor-pointer transition-transform active:scale-95"
          >
            <span className="truncate">{locationButtonLabel}</span>
            <MapPin className="w-4 h-4 text-[#FF8A00] shrink-0" />
          </button>
        </div>

        {/* Bottom inside Banner: Search Bar */}
        <div className="relative z-10 mt-6 sm:mt-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              searchInputRef.current?.blur();
            }}
            className="bg-white/95 backdrop-blur-md rounded-2xl p-1.5 shadow-[0_8px_24px_-6px_rgba(10,36,99,0.28)] border border-white/80 flex items-center gap-2"
          >
            <Search className="w-4.5 h-4.5 text-[#6B7A90] mr-2 shrink-0" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ابحث عن وظيفة، منتج، خدمة..."
              className="flex-1 min-w-0 bg-transparent py-2 text-xs sm:text-sm font-medium text-[#0A2463] placeholder:text-[#6B7A90] focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="مسح البحث"
                className="w-7 h-7 rounded-full hover:bg-[#DBEAFE] text-[#1D4ED8] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLocationPicker}
              aria-label="تصفية حسب المحافظة والمدينة"
              title="تصفية حسب المحافظة"
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white flex items-center justify-center shadow-xs cursor-pointer transition-opacity shrink-0"
            >
              <SlidersHorizontal className="w-4.5 h-4.5" />
            </button>
          </form>
        </div>
      </section>

      {/* Active Location Filter Clear Bar */}
      {selectedGovernorate !== ALL_EGYPT_GOVERNORATES_LABEL && (
        <div className="flex items-center justify-between gap-2 bg-white rounded-2xl border border-[#DCE7F5] px-3.5 py-2 shadow-2xs">
          <p className="text-xs font-bold text-[#0A2463] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#FF8A00] shrink-0" />
            <span>
              نتائج {selectedGovernorate}
              {selectedCity ? ` · ${selectedCity}` : ''}
            </span>
          </p>
          <button
            type="button"
            onClick={() => onSelectLocation(ALL_EGYPT_GOVERNORATES_LABEL, '')}
            className="text-[11px] font-extrabold text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>عرض كل مصر</span>
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* 2. INTRO CTA ROW */}
      <section
        aria-label="كل فرصك في مكان واحد"
        className="flex items-center justify-between gap-3 pt-1"
      >
        <div className="text-right min-w-0">
          <h1 className="font-display text-lg sm:text-2xl font-extrabold text-[#0A2463] leading-snug inline-block relative">
            <span>كل فرصك في مكان واحد</span>
            <span
              aria-hidden="true"
              className="block h-[3px] w-28 sm:w-36 rounded-full bg-[#FF8A00] mt-0.5 mr-auto"
            />
          </h1>
          <p className="text-[11px] sm:text-sm font-medium text-[#6B7A90] mt-1">
            وظائف • منتجات • خدمات توصيل
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSetComposerOpen(!composerOpen)}
          className="min-h-[42px] px-3.5 sm:px-5 rounded-full bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white font-display text-xs sm:text-sm font-extrabold shadow-[0_8px_18px_-4px_rgba(37,99,235,0.45)] inline-flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer transition-transform active:scale-95"
        >
          <span>أضف منشورك الآن</span>
          <span className="w-5 h-5 rounded-full border border-white/80 flex items-center justify-center">
            <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
          </span>
        </button>
      </section>

      {/* Post Composer */}
      {composerOpen && (
        <div ref={composerSectionRef} className="animate-forsa-fade-up">
          <div className="flex items-center justify-between px-1 mb-2">
            <h2 className="font-display text-base font-extrabold text-[#0A2463]">
              إضافة منشور جديد (تحديد المحافظة والمدينة إجباري)
            </h2>
            <button
              type="button"
              onClick={() => onSetComposerOpen(false)}
              className="text-xs font-bold text-[#6B7A90] hover:text-[#1D4ED8] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>إغلاق</span>
            </button>
          </div>
          <SellerPostComposer
            isSignedIn={isSignedIn}
            isSeller={isSeller}
            userPhotoUrl={userPhotoUrl}
            userName={userName}
            defaultPhone={userPhone}
            onSubmitPost={async (payload) => {
              const ok = await onCreatePost(payload);
              if (ok) onSetComposerOpen(false);
              return ok;
            }}
            onRequireSignIn={() => onNavigate('account')}
          />
        </div>
      )}

      {/* 3. THREE GRADIENT CARDS: الوظائف (أزرق) - السوق (تركوازي/أخضر) - المندوبين (بنفسجي) */}
      <section
        aria-label="الأقسام السريعة"
        className="grid grid-cols-3 gap-2.5 sm:gap-4"
      >
        {/* 1. كارت الوظائف: تدرج أزرق فاتح #38BDF8 لأزرق غامق #1D4ED8 */}
        <button
          type="button"
          onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })}
          className="rounded-2xl bg-gradient-to-br from-[#38BDF8] to-[#1D4ED8] text-white p-3.5 sm:p-4 flex flex-col items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(29,78,216,0.42)] hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer"
        >
          <span className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
            <Briefcase className="w-6 h-6 stroke-[2.2]" />
          </span>
          <span className="font-display text-xs sm:text-sm font-extrabold text-center leading-tight">
            الوظائف
          </span>
        </button>

        {/* 2. كارت السوق: تدرج تركوازي #14B8A6 لأخضر #10B981 */}
        <button
          type="button"
          onClick={() => onNavigate('market', { marketTab: 'products' })}
          className="rounded-2xl bg-gradient-to-br from-[#14B8A6] to-[#10B981] text-white p-3.5 sm:p-4 flex flex-col items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.42)] hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer"
        >
          <span className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
            <Store className="w-6 h-6 stroke-[2.2]" />
          </span>
          <span className="font-display text-xs sm:text-sm font-extrabold text-center leading-tight">
            السوق
          </span>
        </button>

        {/* 3. كارت المندوبين: تدرج بنفسجي فاتح #8B5CF6 لبنفسجي غامق #6D28D9 */}
        <button
          type="button"
          onClick={() => onNavigate('delivery')}
          className="rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white p-3.5 sm:p-4 flex flex-col items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(109,40,217,0.42)] hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer"
        >
          <span className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
            <Bike className="w-6 h-6 stroke-[2.2]" />
          </span>
          <span className="font-display text-xs sm:text-sm font-extrabold text-center leading-tight">
            المندوبين
          </span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* 4. SECTION: أحدث المنشورات (أول قسم - شكل الإنستجرام الكامل) */}
          <section
            id="latest-posts"
            ref={latestPostsRef}
            aria-label="أحدث المنشورات"
            className="space-y-4 scroll-mt-20"
          >
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2463] shrink-0 flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-[#FF8A00]" />
                <span>أحدث المنشورات</span>
              </h2>
              <span className="flex-1 h-[1.5px] bg-[#DCE7F5]" aria-hidden="true" />
              <button
                type="button"
                onClick={scrollToLatestPosts}
                className="text-xs font-extrabold text-[#1D4ED8] hover:underline shrink-0 cursor-pointer sr-only"
              >
                الانتقال
              </button>
              <button
                type="button"
                onClick={() => onSetComposerOpen(true)}
                className="text-xs font-extrabold text-[#1D4ED8] hover:underline shrink-0 cursor-pointer"
              >
                + منشور جديد
              </button>
            </div>

            {filteredPosts.length > 0 ? (
              <div className="space-y-4">
                {filteredPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    isLiked={likedSet.has(post.id)}
                    onToggleLike={onToggleLikePost}
                    onNavigate={(tab) => onNavigate(tab)}
                    currentUser={currentUser}
                    isSignedIn={isSignedIn}
                    isPostAdmin={isPostAdmin}
                    currentUserName={userName}
                    currentUserAvatar={userPhotoUrl}
                    onRequireSignIn={() => onNavigate('account')}
                    onUpdatePost={onUpdatePost}
                    onDeletePost={onDeletePost}
                    onToast={onToast}
                  />
                ))}

                {postsHasMore && !q && (
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      disabled={postsLoadingMore}
                      onClick={onLoadMorePosts}
                      className="min-h-[44px] px-6 rounded-2xl bg-white border border-[#DCE7F5] hover:border-[#2563EB] text-sm font-bold text-[#1D4ED8] shadow-xs cursor-pointer disabled:opacity-60"
                    >
                      {postsLoadingMore ? 'جاري تحميل المزيد...' : 'عرض المزيد من المنشورات'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="souq-card p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-[#6B7A90]">
                  {selectedGovernorate !== ALL_EGYPT_GOVERNORATES_LABEL
                    ? `لا توجد منشورات في ${selectedGovernorate}${selectedCity ? ` (${selectedCity})` : ''} حتى الآن.`
                    : 'لا توجد منشورات مطابقة للبحث حالياً.'}
                </p>
                <button
                  type="button"
                  onClick={() => onSetComposerOpen(true)}
                  className="min-h-[40px] px-5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white text-xs font-extrabold cursor-pointer"
                >
                  أضف منشورك الآن
                </button>
              </div>
            )}
          </section>

          {/* 5. SECTION: فرص العمل */}
          <section aria-label="فرص العمل" className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2463] shrink-0">
                فرص العمل
              </h2>
              <span className="flex-1 h-[1.5px] bg-[#DCE7F5]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })}
                className="text-xs sm:text-sm font-bold text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
              >
                <span>عرض الكل</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {filteredJobs.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                {filteredJobs.slice(0, 4).map((job, idx) => {
                  const jobLoc = job.governorate
                    ? `${job.city ? `${job.city}، ` : ''}${job.governorate}`
                    : job.city;
                  const iconColor = idx % 2 === 0 ? 'text-[#2563EB]' : 'text-[#10B981]';
                  return (
                    <article
                      key={job.id}
                      className="bg-white rounded-2xl border border-[#DCE7F5] shadow-[0_4px_16px_-8px_rgba(10,36,99,0.12)] p-3 sm:p-4 flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate('jobs', { jobsSubTab: 'browse', jobId: job.id })
                            }
                            className="text-right block w-full font-display text-xs sm:text-sm font-extrabold text-[#0A2463] hover:text-[#1D4ED8] leading-snug line-clamp-1 cursor-pointer"
                          >
                            {job.title}
                          </button>

                          <p className="text-[10px] sm:text-xs text-[#6B7A90] flex items-center gap-1 truncate">
                            <Building2 className={`w-3 h-3 ${iconColor} shrink-0`} />
                            <span className="truncate">{job.employerName}</span>
                          </p>

                          <p className="text-[10px] sm:text-xs text-[#6B7A90] flex items-center gap-1 truncate">
                            <Briefcase className={`w-3 h-3 ${iconColor} shrink-0`} />
                            <span className="truncate">{job.jobType}</span>
                          </p>

                          <p className="text-[10px] sm:text-xs text-[#6B7A90] flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-[#FF8A00] shrink-0" />
                            <span className="truncate">{jobLoc || 'مصر'}</span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleFavoriteJob(job.id)}
                          aria-label={favJobSet.has(job.id) ? 'إزالة من المفضلة' : 'حفظ الوظيفة'}
                          className="w-7 h-7 rounded-lg bg-[#F4F9FF] hover:bg-[#DBEAFE] flex items-center justify-center text-[#1D4ED8] shrink-0 cursor-pointer"
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${
                              favJobSet.has(job.id) ? 'fill-[#FF8A00] text-[#FF8A00]' : ''
                            }`}
                          />
                        </button>
                      </div>

                      <div className="pt-2 border-t border-[#DCE7F5] flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-display text-xs sm:text-sm font-extrabold text-[#0FA3A3] tabular-nums">
                          {formatEgp(job.salaryEgp)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate('jobs', { jobsSubTab: 'browse', jobId: job.id })
                          }
                          className="px-2.5 py-1 rounded-lg bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[10px] font-bold text-[#1D4ED8] transition-colors cursor-pointer"
                        >
                          {job.postedAt || 'قدم الآن'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="souq-card p-5 text-center text-xs sm:text-sm text-[#6B7A90]">
                {selectedGovernorate !== ALL_EGYPT_GOVERNORATES_LABEL
                  ? `لا توجد وظائف في ${selectedGovernorate}${selectedCity ? ` (${selectedCity})` : ''} حالياً.`
                  : 'لا توجد وظائف مطابقة للبحث حالياً.'}
              </div>
            )}
          </section>

          {/* 6. SECTION: السوق */}
          <section aria-label="السوق" className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2463] shrink-0">
                السوق
              </h2>
              <span className="flex-1 h-[1.5px] bg-[#DCE7F5]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onNavigate('market', { marketTab: 'products' })}
                className="text-xs sm:text-sm font-bold text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
              >
                <span>عرض الكل</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredProducts.map((product) => {
                  const isSavedProd = savedProductSet.has(product.id);
                  const locationLabel = product.governorate
                    ? `${product.governorate}${product.city ? ` · ${product.city}` : ''}`
                    : product.city;

                  return (
                    <article
                      key={product.id}
                      className="-mx-4 sm:mx-0 bg-white rounded-none sm:rounded-2xl border-y sm:border border-[#DCE7F5] sm:shadow-[0_4px_18px_-8px_rgba(10,36,99,0.12)] overflow-hidden flex flex-col"
                    >
                      {/* Wide Edge-to-Edge Product Image */}
                      <div className="relative aspect-[16/10] w-full bg-[#F4F9FF] overflow-hidden">
                        <SafeImage
                          src={product.image}
                          alt={product.title}
                          fallbackIcon={product.fallbackIcon}
                          fallbackLabel={product.title}
                          className="w-full h-full object-cover"
                        />

                        {/* Heart Save */}
                        <button
                          type="button"
                          onClick={() => toggleSaveProduct(product.id)}
                          aria-label={isSavedProd ? 'إزالة من المحفوظات' : 'حفظ المنتج'}
                          aria-pressed={isSavedProd}
                          className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center cursor-pointer transition-transform active:scale-90"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isSavedProd
                                ? 'fill-rose-500 text-rose-500'
                                : 'text-[#0A2463]'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                        <div className="space-y-1">
                          <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0A2463] leading-snug line-clamp-1">
                            {product.title}
                          </h3>

                          <p className="font-display text-base sm:text-lg font-extrabold text-[#0FA3A3] tabular-nums">
                            {formatEgp(product.priceEgp)}
                          </p>

                          <p className="text-xs text-[#6B7A90] font-medium flex items-center gap-1 truncate">
                            <MapPin className="w-3.5 h-3.5 text-[#FF8A00] shrink-0" />
                            <span className="truncate">{locationLabel || 'مصر'}</span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onAddToCart(product.id)}
                          className="w-full min-h-[40px] px-4 rounded-xl bg-white hover:bg-[#DBEAFE] border border-[#DCE7F5] text-[#1D4ED8] text-xs font-extrabold cursor-pointer transition-colors"
                        >
                          شراء / إضافة للسلة
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="souq-card p-6 text-center text-xs sm:text-sm text-[#6B7A90]">
                {selectedGovernorate !== ALL_EGYPT_GOVERNORATES_LABEL
                  ? `لا توجد منتجات في ${selectedGovernorate}${selectedCity ? ` (${selectedCity})` : ''} حالياً.`
                  : 'لا توجد منتجات مطابقة للبحث حالياً.'}
              </div>
            )}
          </section>
        </div>

        {/* Side Rail (Stores + Help/Support) */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="souq-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#0A2463]">
                متاجر مميزة في السوق
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('market', { marketTab: 'stores' })}
                className="text-sm font-bold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                المتاجر
              </button>
            </div>
            {stores.length > 0 ? (
              <ul className="divide-y divide-[#DCE7F5]">
                {stores.slice(0, 4).map((store) => (
                  <li key={store.id} className="py-1 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onNavigate('market', { storeId: store.id })}
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-right hover:bg-[#F4F9FF] rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[15px] font-bold text-[#0A2463] truncate">
                          {store.name}
                        </p>
                        <p className="text-xs text-[#6B7A90]">
                          {store.specialty} · {store.governorate || store.city}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0A2463] tabular-nums shrink-0">
                        <Star className="w-4 h-4 fill-[#FF8A00] text-[#FF8A00]" />
                        {store.rating.toFixed(1)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#6B7A90]">
                ستظهر هنا المتاجر المسجلة تلقائياً فور إضافة أول منتج.
              </p>
            )}
          </div>

          {(onOpenFeedback || onOpenSupport || onShareApp) && (
            <div className="souq-card p-5 space-y-2.5">
              <h2 className="font-display text-base font-extrabold text-[#0A2463] mb-1">
                مساعدة ومشاركة
              </h2>
              {onOpenFeedback && (
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F4F9FF] hover:bg-[#DBEAFE] border border-[#DCE7F5] text-[#1D4ED8] text-sm font-bold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageSquareHeart className="w-4.5 h-4.5 text-[#FF8A00]" />
                    <span>آراء واقتراحات وتقييم التطبيق</span>
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              {onOpenSupport && (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-white hover:bg-[#F4F9FF] border border-[#DCE7F5] text-[#1D4ED8] text-sm font-bold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Headphones className="w-4.5 h-4.5 text-[#0FA3A3]" />
                    <span>فريق الدعم الفني</span>
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              {onShareApp && (
                <button
                  type="button"
                  onClick={onShareApp}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-white hover:bg-[#F4F9FF] border border-[#DCE7F5] text-[#1D4ED8] text-sm font-bold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Share2 className="w-4.5 h-4.5 text-[#FF8A00]" />
                    <span>مشاركة التطبيق</span>
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
