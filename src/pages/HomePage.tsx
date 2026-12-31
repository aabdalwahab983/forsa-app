import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Bike,
  Bookmark,
  Briefcase,
  ChevronDown,
  Headphones,
  MapPin,
  Megaphone,
  MessageSquareHeart,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Star,
  Users,
  X,
} from 'lucide-react';
import damanhourCraftsImg from '../assets/images/damanhour_crafts_1798684746108.jpg';
import damanhourPotteryImg from '../assets/images/damanhour_pottery_1798684746908.jpg';
import damanhourTagineImg from '../assets/images/damanhour_tagine_1798684745761.jpg';
import { PostCard } from '../components/PostCard';
import { SafeImage } from '../components/SafeImage';
import { SellerPostComposer, type PostSubmitPayload } from '../components/SellerPostComposer';
import { ALL_EGYPT_GOVERNORATES_LABEL, GOVERNORATES } from '../data/constants';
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
  currentUser?: User | null;
  isSignedIn: boolean;
  isSeller: boolean;
  userPhotoUrl?: string | null;
  userName?: string;
  userPhone?: string;
  postsHasMore: boolean;
  postsLoadingMore: boolean;
  onLoadMorePosts: () => void;
  onCreatePost: (payload: PostSubmitPayload) => Promise<boolean>;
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

type HomeMainTab = 'market' | 'jobs' | 'community';

const DAMANHOUR_HIGHLIGHTS = [
  {
    id: 'crafts',
    title: 'المنتجات اليدوية',
    subtitle: 'سلال ومنسوجات وتطريز مصري أصيل',
    image: damanhourCraftsImg,
    alt: 'منتجات يدوية مصرية من سوق دمنهور',
  },
  {
    id: 'tagines',
    title: 'الطواجن الفخار',
    subtitle: 'طواجن طبخ بلدي جاهزة للفرن والمائدة',
    image: damanhourTagineImg,
    alt: 'طواجن فخار مصرية تقليدية من دمنهور',
  },
  {
    id: 'pottery',
    title: 'الفخار والخزف',
    subtitle: 'أوانٍ وأباريق وخزف مزجج بصناعة يدوية',
    image: damanhourPotteryImg,
    alt: 'فخار وأوانٍ خزفية مصرية مصنوعة يدوياً',
  },
];

function matchesGovernorate(
  selectedGov: string,
  gov?: string,
  city?: string,
  location?: string
): boolean {
  if (selectedGov === ALL_EGYPT_GOVERNORATES_LABEL) return true;
  const target = selectedGov.trim();
  if (gov && gov.trim() === target) return true;
  if (city && city.includes(target)) return true;
  if (location && location.includes(target)) return true;
  return false;
}

export const HomePage: React.FC<HomePageProps> = ({
  posts,
  jobs,
  products,
  stores,
  deliveries,
  favoriteJobIds,
  likedPostIds,
  currentUser = null,
  isSignedIn,
  isSeller,
  userPhotoUrl,
  userName,
  userPhone,
  postsHasMore,
  postsLoadingMore,
  onLoadMorePosts,
  onCreatePost,
  onToggleLikePost,
  onToggleFavoriteJob,
  onAddToCart,
  onToast,
  onOpenFeedback,
  onOpenSupport,
  onShareApp,
  onNavigate,
}) => {
  const [selectedGovernorate, setSelectedGovernorate] = useState<string>(
    ALL_EGYPT_GOVERNORATES_LABEL
  );
  const [searchInput, setSearchInput] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [activeHomeTab, setActiveHomeTab] = useState<HomeMainTab>('market');

  const likedSet = useMemo(() => new Set(likedPostIds), [likedPostIds]);
  const favJobSet = useMemo(() => new Set(favoriteJobIds), [favoriteJobIds]);
  const q = searchInput.trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!matchesGovernorate(selectedGovernorate, p.governorate, p.city)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.storeName.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.governorate.toLowerCase().includes(q)
      );
    });
  }, [products, selectedGovernorate, q]);

  const filteredSellerPosts = useMemo(() => {
    return posts.filter((p) => {
      const isSellerItem =
        p.postType === 'seller' || Boolean(p.priceEgp) || Boolean(p.contactPhone);
      if (!isSellerItem) return false;
      if (!matchesGovernorate(selectedGovernorate, p.governorate, p.city, p.location)) {
        return false;
      }
      if (!q) return true;
      return (
        p.content.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      );
    });
  }, [posts, selectedGovernorate, q]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (!matchesGovernorate(selectedGovernorate, j.governorate, j.city)) return false;
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.employerName.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q) ||
        j.city.toLowerCase().includes(q) ||
        j.governorate.toLowerCase().includes(q)
      );
    });
  }, [jobs, selectedGovernorate, q]);

  const filteredCommunityPosts = useMemo(() => {
    return posts.filter((p) => {
      if (!matchesGovernorate(selectedGovernorate, p.governorate, p.city, p.location)) {
        return false;
      }
      if (!q) return true;
      return (
        p.content.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      );
    });
  }, [posts, selectedGovernorate, q]);

  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((d) => {
      if (!matchesGovernorate(selectedGovernorate, undefined, d.city)) return false;
      if (!q) return true;
      return (
        d.itemDescription.toLowerCase().includes(q) ||
        d.pickupLocation.toLowerCase().includes(q) ||
        d.dropoffLocation.toLowerCase().includes(q) ||
        d.city.toLowerCase().includes(q)
      );
    });
  }, [deliveries, selectedGovernorate, q]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <div className="space-y-5 animate-forsa-fade-up">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* 1. TOPMOST: "جميع محافظات مصر" + البحث السريع */}
          <section
            aria-label="تصفية المحافظة والبحث السريع"
            className="bg-white rounded-3xl border border-[#E5D7C4] shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] p-4 sm:p-5"
          >
            <form
              onSubmit={handleSearchSubmit}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
            >
              {/* Governorate Select */}
              <div className="sm:col-span-5 relative">
                <label htmlFor="home-governorate-filter" className="sr-only">
                  اختر المحافظة
                </label>
                <MapPin className="w-4 h-4 text-[#1F7A6D] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="home-governorate-filter"
                  value={selectedGovernorate}
                  onChange={(e) => setSelectedGovernorate(e.target.value)}
                  className="w-full min-h-[46px] appearance-none rounded-2xl border border-[#DAC7AE] bg-[#FAF6F0] pr-10 pl-9 text-sm font-bold text-[#3E2A1E] focus:outline-none focus:border-[#1F7A6D] cursor-pointer"
                >
                  <option value={ALL_EGYPT_GOVERNORATES_LABEL}>
                    {ALL_EGYPT_GOVERNORATES_LABEL}
                  </option>
                  {GOVERNORATES.map((gov) => (
                    <option key={gov} value={gov}>
                      {gov}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#8B5E3C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Quick Search */}
              <div className="sm:col-span-7 relative flex items-center">
                <label htmlFor="home-quick-search" className="sr-only">
                  البحث السريع
                </label>
                <Search className="w-4 h-4 text-[#8B5E3C] absolute right-3.5 pointer-events-none" />
                <input
                  id="home-quick-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="البحث السريع: ابحث عن منتج، وظيفة، أو منشور..."
                  className="w-full min-h-[46px] rounded-2xl border border-[#DAC7AE] bg-[#FAF6F0] pr-10 pl-16 text-sm text-[#3E2A1E] placeholder:text-[#8A6D53] focus:outline-none focus:border-[#1F7A6D]"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label="مسح البحث"
                    className="absolute left-2 min-h-[32px] px-2.5 rounded-xl bg-[#EFE4D6] hover:bg-[#E5D7C4] text-xs font-bold text-[#5C3D25] cursor-pointer"
                  >
                    مسح
                  </button>
                )}
              </div>
            </form>

            {selectedGovernorate !== ALL_EGYPT_GOVERNORATES_LABEL && (
              <div className="mt-3 pt-2.5 border-t border-[#EFE4D6] flex items-center justify-between gap-2 text-xs">
                <span className="text-[#5C3D25]">
                  يتم عرض منشورات ومنتجات ووظائف محافظة:{' '}
                  <strong className="text-[#1F7A6D] font-bold">{selectedGovernorate}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedGovernorate(ALL_EGYPT_GOVERNORATES_LABEL)}
                  className="text-[#8B5E3C] font-bold hover:underline cursor-pointer"
                >
                  عرض جميع المحافظات
                </button>
              </div>
            )}
          </section>

          {/* 2. BELOW IT: زر "إضافة منشور / أضف إعلانك" */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setComposerOpen((v) => !v)}
                className="flex-1 min-w-[220px] min-h-[50px] px-5 rounded-2xl bg-[#1F7A6D] hover:bg-[#176156] text-white font-display text-base font-extrabold shadow-[0_6px_18px_-6px_rgba(31,122,109,0.5)] flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
              >
                {composerOpen ? (
                  <>
                    <X className="w-5 h-5" />
                    <span>إغلاق صندوق النشر</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5" />
                    <span>إضافة منشور / أضف إعلانك</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('market', { marketTab: 'add' })}
                className="min-h-[50px] px-4 rounded-2xl bg-[#8B5E3C] hover:bg-[#6D472B] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>أضف منتج</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('jobs', { jobsSubTab: 'post' })}
                className="min-h-[50px] px-4 rounded-2xl bg-[#D4A017] hover:bg-[#B58710] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Briefcase className="w-4 h-4" />
                <span>أضف وظيفة</span>
              </button>
            </div>

            {composerOpen && (
              <div className="animate-forsa-fade-up">
                <SellerPostComposer
                  isSignedIn={isSignedIn}
                  isSeller={isSeller}
                  userPhotoUrl={userPhotoUrl}
                  userName={userName}
                  defaultPhone={userPhone}
                  onSubmitPost={async (payload) => {
                    const ok = await onCreatePost(payload);
                    if (ok) setComposerOpen(false);
                    return ok;
                  }}
                  onRequireSignIn={() => onNavigate('account')}
                />
              </div>
            )}
          </section>

          {/* 3. BELOW IT: تبويبات: السوق - وظائف - المجتمع */}
          <nav
            aria-label="التبويبات الرئيسية"
            className="grid grid-cols-3 gap-2.5 bg-white rounded-2xl border border-[#E5D7C4] p-2 shadow-[0_4px_16px_-6px_rgba(139,94,60,0.12)]"
          >
            {[
              {
                id: 'market' as const,
                label: 'السوق',
                count: filteredProducts.length + filteredSellerPosts.length,
                Icon: ShoppingBag,
              },
              {
                id: 'jobs' as const,
                label: 'وظائف',
                count: filteredJobs.length,
                Icon: Briefcase,
              },
              {
                id: 'community' as const,
                label: 'المجتمع',
                count: filteredCommunityPosts.length,
                Icon: Users,
              },
            ].map(({ id, label, count, Icon }) => {
              const active = activeHomeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveHomeTab(id)}
                  className={`min-h-[46px] px-3 rounded-xl font-display text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    active
                      ? 'bg-[#8B5E3C] text-white shadow-sm'
                      : 'bg-transparent text-[#3E2A1E] hover:bg-[#F5EFE6]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#F5EFE6] text-[#8B5E3C]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* 4. BELOW IT: المنتجات والمنشورات من الأحدث للأقدم */}
          {activeHomeTab === 'market' && (
            <section className="space-y-6">
              {/* Seller Ad Posts */}
              {filteredSellerPosts.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="font-display text-lg font-extrabold text-[#8B5E3C] flex items-center gap-2">
                      <Megaphone className="w-5 h-5 text-[#D4A017]" />
                      <span>إعلانات البائعين (من الأحدث للأقدم)</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('market', { marketTab: 'seller_posts' })}
                      className="text-xs font-bold text-[#1F7A6D] hover:underline cursor-pointer"
                    >
                      عرض الكل في السوق
                    </button>
                  </div>
                  <div className="space-y-4">
                    {filteredSellerPosts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        isLiked={likedSet.has(post.id)}
                        onToggleLike={onToggleLikePost}
                        onNavigate={(tab) => onNavigate(tab)}
                        currentUser={currentUser}
                        isSignedIn={isSignedIn}
                        currentUserName={userName}
                        currentUserAvatar={userPhotoUrl}
                        onRequireSignIn={() => onNavigate('account')}
                        onToast={onToast}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Market Products */}
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#8B5E3C]">
                    أحدث منتجات السوق
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('market', { marketTab: 'products' })}
                    className="text-xs sm:text-sm font-bold text-[#8C6708] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>كل المنتجات</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>

                {filteredProducts.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredProducts.map((product) => (
                      <article key={product.id} className="souq-card overflow-hidden flex flex-col">
                        <div className="p-3 pb-0">
                          <div className="aspect-[16/10] w-full rounded-[20px] bg-[#FBF4E9] overflow-hidden">
                            <SafeImage
                              src={product.image}
                              alt={product.title}
                              fallbackIcon={product.fallbackIcon}
                              fallbackLabel={product.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                        <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-1.5 text-xs text-[#7D5E44] flex-wrap">
                              <span className="font-semibold text-[#8B5E3C]">{product.storeName}</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5 font-medium text-[#1F7A6D]">
                                <MapPin className="w-3 h-3" />
                                {product.governorate
                                  ? `${product.governorate}${product.city ? ` · ${product.city}` : ''}`
                                  : product.city}
                              </span>
                            </div>
                            <h3 className="mt-1 font-display text-lg font-extrabold text-[#3E2A1E]">
                              {product.title}
                            </h3>
                            <p className="mt-1 text-xs text-[#6E4E34] line-clamp-2">
                              {product.description}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#EFE4D6]">
                            <span className="font-display text-lg font-extrabold text-[#8B5E3C] tabular-nums">
                              {formatEgp(product.priceEgp)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onAddToCart(product.id)}
                              className="min-h-[40px] px-4 rounded-full bg-[#1F7A6D] hover:bg-[#176156] text-white text-sm font-bold cursor-pointer transition-colors shadow-sm"
                            >
                              شراء / للسلة
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="souq-card p-8 text-center text-sm text-[#6E4E34]">
                    {selectedGovernorate !== ALL_EGYPT_GOVERNORATES_LABEL
                      ? `لا توجد منتجات أو إعلانات مسجلة في محافظة ${selectedGovernorate} حالياً.`
                      : 'لا توجد منتجات مطابقة للبحث حالياً.'}
                  </div>
                )}
              </div>

              {/* Discover in Damanhour Section */}
              {(selectedGovernorate === ALL_EGYPT_GOVERNORATES_LABEL ||
                selectedGovernorate === 'البحيرة') && (
                <section className="space-y-4 pt-2">
                  <div className="flex items-center justify-between px-1">
                    <div>
                      <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#8B5E3C]">
                        اكتشف في دمنهور
                      </h2>
                      <p className="text-xs sm:text-sm text-[#7D5E44] mt-0.5">
                        منتجات يدوية وطواجن وفخار من قلب دمنهور بالبحيرة
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('market')}
                      className="text-xs sm:text-sm font-bold text-[#8C6708] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>ادخل السوق</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {DAMANHOUR_HIGHLIGHTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigate('market')}
                        className="souq-card overflow-hidden text-right flex flex-col group cursor-pointer hover:border-[#D4A017] hover:-translate-y-0.5 transition-all"
                      >
                        <div className="p-2.5 pb-0 w-full">
                          <div className="aspect-[16/10] w-full rounded-[20px] bg-[#FBF4E9] overflow-hidden">
                            <SafeImage
                              src={item.image}
                              alt={item.alt}
                              fallbackLabel={item.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          </div>
                        </div>
                        <div className="p-4 space-y-1 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="font-display text-base font-extrabold text-[#8B5E3C] group-hover:text-[#6D472B]">
                              {item.title}
                            </h3>
                            <p className="text-xs text-[#6E4E34] leading-snug">{item.subtitle}</p>
                          </div>
                          <span className="pt-2 inline-flex items-center gap-1 text-xs font-bold text-[#8C6708]">
                            <span>تصفح في السوق</span>
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </section>
          )}

          {activeHomeTab === 'jobs' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#8B5E3C]">
                  أحدث الوظائف المضافة
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })}
                  className="text-xs sm:text-sm font-bold text-[#8C6708] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>كل الوظائف</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>

              {filteredJobs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredJobs.map((job) => (
                    <article key={job.id} className="souq-card p-5 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm text-[#7D5E44] font-medium">
                            {job.employerName}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleFavoriteJob(job.id)}
                            aria-label={favJobSet.has(job.id) ? 'إزالة من المفضلة' : 'حفظ الوظيفة'}
                            className="min-w-[40px] min-h-[40px] -m-1.5 rounded-full flex items-center justify-center text-[#846348] hover:bg-[#FBF4E9] cursor-pointer"
                          >
                            <Bookmark
                              className={`w-4.5 h-4.5 ${
                                favJobSet.has(job.id) ? 'fill-[#D4A017] text-[#D4A017]' : ''
                              }`}
                            />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate('jobs', { jobsSubTab: 'browse', jobId: job.id })
                          }
                          className="mt-1 text-right block font-display text-lg font-extrabold text-[#3E2A1E] hover:text-[#8B5E3C] leading-snug cursor-pointer"
                        >
                          {job.title}
                        </button>
                        <div className="mt-1.5 flex items-center gap-1.5 flex-wrap text-xs text-[#7D5E44]">
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#1F7A6D]">
                            <MapPin className="w-3.5 h-3.5" />
                            {job.governorate
                              ? `${job.governorate}${job.city ? ` · ${job.city}` : ''}`
                              : job.city}
                          </span>
                          <span>·</span>
                          <span>{job.jobType}</span>
                          <span>·</span>
                          <span>{job.postedAt}</span>
                        </div>
                      </div>
                      <div className="pt-3 border-t border-[#EFE4D6] flex items-center justify-between gap-2">
                        <span className="font-display text-lg font-extrabold text-[#8B5E3C] tabular-nums">
                          {formatEgp(job.salaryEgp)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate('jobs', { jobsSubTab: 'browse', jobId: job.id })
                          }
                          className="min-h-[38px] px-4 rounded-full bg-[#1F7A6D] hover:bg-[#176156] text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                        >
                          قدم الآن
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="souq-card p-8 text-center text-sm text-[#6E4E34]">
                  {selectedGovernorate !== ALL_EGYPT_GOVERNORATES_LABEL
                    ? `لا توجد وظائف مسجلة في محافظة ${selectedGovernorate} حالياً.`
                    : 'لا توجد وظائف مطابقة للبحث حالياً. كن أول من ينشر وظيفة براتب معلن.'}
                </div>
              )}

              {/* Delivery Requests snippet inside Jobs/Services or below */}
              {filteredDeliveries.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="font-display text-base font-extrabold text-[#8B5E3C] flex items-center gap-1.5">
                      <Bike className="w-4 h-4 text-[#D4A017]" />
                      <span>طلبات التوصيل المفتوحة</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => onNavigate('delivery')}
                      className="text-xs font-bold text-[#1F7A6D] hover:underline cursor-pointer"
                    >
                      قسم التوصيل
                    </button>
                  </div>
                  {filteredDeliveries.slice(0, 2).map((del) => (
                    <article key={del.id} className="souq-card p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7D5E44]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#1F7A6D]">
                          <MapPin className="w-3.5 h-3.5" />
                          {del.city}
                        </span>
                        <span className="font-bold text-[#8B5E3C] tabular-nums">
                          {formatEgp(del.suggestedPriceEgp)}
                        </span>
                      </div>
                      <p className="font-display text-sm font-bold text-[#3E2A1E]">
                        {del.pickupLocation} ← {del.dropoffLocation}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-xs text-[#6E4E34] truncate">{del.itemDescription}</span>
                        <button
                          type="button"
                          onClick={() => onNavigate('delivery')}
                          className="min-h-[34px] px-3.5 rounded-full bg-[#FBF4DC] hover:bg-[#F6E8B8] text-[#8C6708] text-xs font-bold shrink-0 cursor-pointer"
                        >
                          تقديم عرض
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeHomeTab === 'community' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#8B5E3C]">
                  منشورات المجتمع (من الأحدث للأقدم)
                </h2>
              </div>

              {filteredCommunityPosts.length > 0 ? (
                <div className="space-y-4">
                  {filteredCommunityPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      isLiked={likedSet.has(post.id)}
                      onToggleLike={onToggleLikePost}
                      onNavigate={(tab) => onNavigate(tab)}
                      currentUser={currentUser}
                      isSignedIn={isSignedIn}
                      currentUserName={userName}
                      currentUserAvatar={userPhotoUrl}
                      onRequireSignIn={() => onNavigate('account')}
                      onToast={onToast}
                    />
                  ))}

                  {postsHasMore && (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        disabled={postsLoadingMore}
                        onClick={onLoadMorePosts}
                        className="min-h-[44px] px-6 rounded-full bg-white border border-[#E5D7C4] hover:border-[#D4A017] text-sm font-bold text-[#8B5E3C] shadow-sm cursor-pointer disabled:opacity-60"
                      >
                        {postsLoadingMore ? 'جاري تحميل المزيد...' : 'عرض المزيد من المنشورات'}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="souq-card p-8 text-center text-sm text-[#6E4E34]">
                  {selectedGovernorate !== ALL_EGYPT_GOVERNORATES_LABEL
                    ? `لا توجد منشورات مجتمعية في محافظة ${selectedGovernorate} حالياً.`
                    : 'لا توجد منشورات بعد. شارك أول منشور في مجتمع فرصة!'}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Desktop Side Rail */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="souq-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#8B5E3C]">
                متاجر مميزة في السوق
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('market')}
                className="text-sm font-bold text-[#8C6708] hover:underline cursor-pointer"
              >
                السوق
              </button>
            </div>
            {stores.length > 0 ? (
              <ul className="divide-y divide-[#EFE4D6]">
                {stores.slice(0, 4).map((store) => (
                  <li key={store.id} className="py-1 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onNavigate('market', { storeId: store.id })}
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-right hover:bg-[#FBF4E9] rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[15px] font-bold text-[#3E2A1E] truncate">
                          {store.name}
                        </p>
                        <p className="text-xs text-[#7D5E44]">
                          {store.specialty} · {store.governorate || store.city}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#5C3D25] tabular-nums shrink-0">
                        <Star className="w-4 h-4 fill-[#D4A017] text-[#D4A017]" />
                        {store.rating.toFixed(1)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#7D5E44]">
                ستظهر هنا المتاجر المسجلة تلقائياً فور إضافة أول منتج.
              </p>
            )}
          </div>

          {(onOpenFeedback || onOpenSupport || onShareApp) && (
            <div className="souq-card p-5 space-y-2.5">
              <h2 className="font-display text-base font-extrabold text-[#8B5E3C] mb-1">
                مساعدة ومشاركة
              </h2>
              {onOpenFeedback && (
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#FBF4DC] hover:bg-[#F6E8B8] text-[#6D472B] text-sm font-bold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageSquareHeart className="w-4.5 h-4.5 text-[#D4A017]" />
                    <span>آراء واقتراحات وتقييم التطبيق</span>
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              {onOpenSupport && (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F5EFE6] hover:bg-[#EDE1D0] text-[#3E2A1E] text-sm font-bold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Headphones className="w-4.5 h-4.5 text-[#8B5E3C]" />
                    <span>فريق الدعم الفني</span>
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              {onShareApp && (
                <button
                  type="button"
                  onClick={onShareApp}
                  className="w-full min-h-[46px] px-4 rounded-2xl border border-[#E5D7C4] hover:bg-[#FBF4E9] text-[#8B5E3C] text-sm font-bold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Share2 className="w-4.5 h-4.5 text-[#D4A017]" />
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
