import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Bike,
  Bookmark,
  Briefcase,
  Headphones,
  MapPin,
  MessageSquareHeart,
  Search,
  Share2,
  ShoppingBag,
  Star,
  Users,
} from 'lucide-react';
import damanhourCraftsImg from '../assets/images/damanhour_crafts_1798684746108.jpg';
import damanhourPotteryImg from '../assets/images/damanhour_pottery_1798684746908.jpg';
import damanhourTagineImg from '../assets/images/damanhour_tagine_1798684745761.jpg';
import { PostCard } from '../components/PostCard';
import { SafeImage } from '../components/SafeImage';
import { SellerPostComposer, type PostSubmitPayload } from '../components/SellerPostComposer';
import { HERO_TOR_SINAI_IMAGE } from '../data/constants';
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
      jobId?: string;
      storeId?: string;
    }
  ) => void;
}

type FeedFilter = 'all' | 'jobs' | 'market' | 'delivery' | 'posts' | 'seller_posts';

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
  const [searchInput, setSearchInput] = useState('');
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');

  const likedSet = useMemo(() => new Set(likedPostIds), [likedPostIds]);
  const favJobSet = useMemo(() => new Set(favoriteJobIds), [favoriteJobIds]);
  const visiblePosts = useMemo(
    () =>
      feedFilter === 'seller_posts'
        ? posts.filter(
            (p) => p.postType === 'seller' || Boolean(p.priceEgp) || Boolean(p.contactPhone)
          )
        : posts,
    [posts, feedFilter]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    onNavigate('jobs', { search: searchInput.trim(), jobsSubTab: 'browse' });
  };

  const handleFocusCommunity = () => {
    setFeedFilter('posts');
    const el = document.getElementById('community-feed');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-7 animate-forsa-fade-up">
      {/* Main Feed + Desktop Side Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-7">
          {/* 1. FIRST AT TOP: Community & Seller Posts Feed with Composer & Circular Categories */}
          <section id="community-feed" className="space-y-5 scroll-mt-20">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <h1 className="font-display text-2xl sm:text-[28px] font-extrabold text-[#8B5E3C] leading-snug">
                {feedFilter === 'seller_posts' ? 'منشورات وإعلانات البائعين' : 'منشورات وإعلانات المجتمع'}
              </h1>
            </div>

            <SellerPostComposer
              isSignedIn={isSignedIn}
              isSeller={isSeller}
              userPhotoUrl={userPhotoUrl}
              userName={userName}
              defaultPhone={userPhone}
              onSubmitPost={onCreatePost}
              onRequireSignIn={() => onNavigate('account')}
            />

            {/* Circular Category Buttons: وظائف، سوق، توصيل، مجتمع */}
            <nav aria-label="أقسام السوق السريعة" className="bg-white/75 rounded-3xl border border-[#E5D7C4] p-4 shadow-[0_4px_20px_-8px_rgba(139,94,60,0.12)]">
              <div className="grid grid-cols-4 gap-3 text-center">
                <button
                  type="button"
                  onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })}
                  className="flex flex-col items-center gap-2 group cursor-pointer"
                >
                  <span className="w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-[#8B5E3C] group-hover:bg-[#6D472B] text-white flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(139,94,60,0.45)] transition-transform group-hover:-translate-y-0.5">
                    <Briefcase className="w-7 h-7" />
                  </span>
                  <span className="font-display text-[15px] font-bold text-[#3E2A1E] group-hover:text-[#8B5E3C]">
                    وظائف
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('market')}
                  className="flex flex-col items-center gap-2 group cursor-pointer"
                >
                  <span className="w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-[#D4A017] group-hover:bg-[#B58710] text-white flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(212,160,23,0.45)] transition-transform group-hover:-translate-y-0.5">
                    <ShoppingBag className="w-7 h-7" />
                  </span>
                  <span className="font-display text-[15px] font-bold text-[#3E2A1E] group-hover:text-[#8B5E3C]">
                    سوق
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('delivery')}
                  className="flex flex-col items-center gap-2 group cursor-pointer"
                >
                  <span className="w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-[#FBF4E9] group-hover:bg-[#F2E5D3] text-[#8B5E3C] border-2 border-[#D4A017]/60 flex items-center justify-center shadow-[0_4px_12px_-4px_rgba(139,94,60,0.2)] transition-transform group-hover:-translate-y-0.5">
                    <Bike className="w-7 h-7" />
                  </span>
                  <span className="font-display text-[15px] font-bold text-[#3E2A1E] group-hover:text-[#8B5E3C]">
                    توصيل
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleFocusCommunity}
                  className="flex flex-col items-center gap-2 group cursor-pointer"
                >
                  <span className="w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-white group-hover:bg-[#FBF4E9] text-[#8B5E3C] border-2 border-[#8B5E3C]/35 flex items-center justify-center shadow-[0_4px_12px_-4px_rgba(139,94,60,0.18)] transition-transform group-hover:-translate-y-0.5">
                    <Users className="w-7 h-7" />
                  </span>
                  <span className="font-display text-[15px] font-bold text-[#3E2A1E] group-hover:text-[#8B5E3C]">
                    مجتمع
                  </span>
                </button>
              </div>
            </nav>

            {/* Feed Filter Segmented Bar */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {[
                { id: 'all' as const, label: 'الكل' },
                { id: 'posts' as const, label: 'منشورات المجتمع' },
                { id: 'seller_posts' as const, label: 'منشورات البائعين' },
                { id: 'jobs' as const, label: 'أحدث الوظائف' },
                { id: 'market' as const, label: 'أحدث المنتجات' },
                { id: 'delivery' as const, label: 'خدمات التوصيل' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFeedFilter(item.id)}
                  className={`min-h-[42px] px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    feedFilter === item.id
                      ? 'bg-[#8B5E3C] text-white shadow-[0_4px_12px_-4px_rgba(139,94,60,0.4)]'
                      : 'bg-white border border-[#E5D7C4] text-[#5C3D25] hover:bg-[#FBF4E9]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {(feedFilter === 'all' || feedFilter === 'posts' || feedFilter === 'seller_posts') && (
              visiblePosts.length > 0 ? (
                <div className="space-y-4">
                  {visiblePosts.map((post) => (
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
                <div className="souq-card p-8 text-center text-[15px] text-[#6E4E34]">
                  {feedFilter === 'seller_posts'
                    ? 'لا توجد منشورات بائعين بعد. يمكن لأي بائع نشر منتج بصورة أو فيديو مع السعر ورقم التواصل.'
                    : 'لا توجد منشورات بعد. شارك أول منشور في مجتمع فرصة!'}
                </div>
              )
            )}
          </section>

          {/* 2. Discover in Damanhour Section (Large artisan photo cards) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#8B5E3C]">
                  اكتشف في دمنهور
                </h2>
                <p className="text-sm text-[#7D5E44] mt-0.5">
                  روائع الصناعة المصرية الأصيلة: منتجات يدوية وطواجن وفخار
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('market')}
                className="text-sm font-bold text-[#8C6708] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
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
                  <div className="aspect-[4/3] w-full bg-[#FBF4E9] overflow-hidden">
                    <SafeImage
                      src={item.image}
                      alt={item.alt}
                      fallbackLabel={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-4 space-y-1 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-lg font-extrabold text-[#8B5E3C] group-hover:text-[#6D472B]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#6E4E34] leading-snug">
                        {item.subtitle}
                      </p>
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

          {/* 3. BELOW: Latest Jobs, Products & Delivery Requests (newest first) */}
          {(feedFilter === 'all' || feedFilter === 'jobs') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-xl font-extrabold text-[#8B5E3C]">أحدث الوظائف المضافة</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })}
                  className="text-sm font-bold text-[#8C6708] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>عرض الكل</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
              {jobs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {jobs.slice(0, 2).map((job) => (
                    <article key={job.id} className="souq-card p-5 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm text-[#7D5E44] font-medium">{job.employerName}</span>
                          <button
                            type="button"
                            onClick={() => onToggleFavoriteJob(job.id)}
                            aria-label={favJobSet.has(job.id) ? 'إزالة من المفضلة' : 'حفظ الوظيفة'}
                            className="min-w-[40px] min-h-[40px] -m-1.5 rounded-full flex items-center justify-center text-[#846348] hover:bg-[#FBF4E9] cursor-pointer"
                          >
                            <Bookmark className={`w-4.5 h-4.5 ${favJobSet.has(job.id) ? 'fill-[#D4A017] text-[#D4A017]' : ''}`} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('jobs', { jobsSubTab: 'browse', jobId: job.id })}
                          className="mt-1 text-right block font-display text-lg font-extrabold text-[#3E2A1E] hover:text-[#8B5E3C] leading-snug cursor-pointer"
                        >
                          {job.title}
                        </button>
                        <p className="mt-1 text-sm text-[#7D5E44]">
                          {job.city} · {job.jobType} · {job.postedAt}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-[#EFE4D6] flex items-center justify-between gap-2">
                        <span className="font-display text-lg font-extrabold text-[#8B5E3C] tabular-nums">
                          {formatEgp(job.salaryEgp)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('jobs', { jobsSubTab: 'browse', jobId: job.id })}
                          className="min-h-[38px] px-4 rounded-full bg-[#FBF4E9] hover:bg-[#F2E5D3] text-sm font-bold text-[#8B5E3C] cursor-pointer transition-colors"
                        >
                          التفاصيل
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="souq-card p-6 text-center text-[15px] text-[#6E4E34]">
                  لا توجد وظائف منشورة حالياً. كن أول من ينشر وظيفة براتب معلن.
                </div>
              )}
            </section>
          )}

          {(feedFilter === 'all' || feedFilter === 'market') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-xl font-extrabold text-[#8B5E3C]">أحدث منتجات سوق فرصة</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('market')}
                  className="text-sm font-bold text-[#8C6708] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>تصفح السوق</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
              {products.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {products.slice(0, 2).map((product) => (
                    <article key={product.id} className="souq-card overflow-hidden flex flex-col">
                      <div className="aspect-[4/3] bg-[#FBF4E9] overflow-hidden">
                        <SafeImage
                          src={product.image}
                          alt={product.title}
                          fallbackIcon={product.fallbackIcon}
                          fallbackLabel={product.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p className="text-sm text-[#7D5E44]">
                            {product.storeName} · {product.city}
                          </p>
                          <h3 className="mt-1 font-display text-lg font-extrabold text-[#3E2A1E]">
                            {product.title}
                          </h3>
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
                <div className="souq-card p-6 text-center text-[15px] text-[#6E4E34]">
                  لا توجد منتجات معروضة حالياً. يمكنك إضافة أول منتج من قسم السوق.
                </div>
              )}
            </section>
          )}

          {(feedFilter === 'all' || feedFilter === 'delivery') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-xl font-extrabold text-[#8B5E3C]">طلبات التوصيل المفتوحة</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('delivery')}
                  className="text-sm font-bold text-[#8C6708] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>كل الطلبات</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
              {deliveries.length > 0 ? deliveries.slice(0, 1).map((del) => (
                <article key={del.id} className="souq-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-[#7D5E44]">
                      {del.city} · {del.postedAt}
                    </span>
                    <span className="text-sm font-bold text-[#8B5E3C] tabular-nums">
                      السعر المقترح: {formatEgp(del.suggestedPriceEgp)}
                    </span>
                  </div>
                  <p className="font-display text-lg font-extrabold text-[#3E2A1E]">
                    {del.pickupLocation} ← {del.dropoffLocation}
                  </p>
                  <p className="text-[15px] text-[#5C3D25]">{del.itemDescription}</p>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFE4D6]">
                    <div className="text-sm text-[#6E4E34]">
                      عروض المناديب الحالية:{' '}
                      <span className="font-bold text-[#8B5E3C] tabular-nums">
                        {del.bids.length > 0
                          ? del.bids.map((b) => formatEgp(b.priceEgp)).join(' · ')
                          : 'في انتظار العروض'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('delivery')}
                      className="min-h-[40px] px-4 rounded-full bg-[#1F7A6D] hover:bg-[#176156] text-white text-sm font-bold cursor-pointer transition-colors"
                    >
                      مقارنة العروض
                    </button>
                  </div>
                </article>
              )) : (
                <div className="souq-card p-6 text-center text-[15px] text-[#6E4E34]">
                  لا توجد طلبات توصيل مفتوحة حالياً. أنشئ طلبك وحدد السعر المقترح.
                </div>
              )}
            </section>
          )}

          {/* Compact Search Banner below feed */}
          <section className="relative rounded-3xl overflow-hidden bg-[#6D472B] min-h-[200px] flex items-end shadow-[0_8px_24px_-8px_rgba(139,94,60,0.35)]">
            <SafeImage
              src={HERO_TOR_SINAI_IMAGE}
              alt="كورنيش طور سيناء وجنوب سيناء على البحر الأحمر"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#3E2A1E]/95 via-[#6D472B]/65 to-[#8B5E3C]/25" />
            <div className="relative z-10 w-full p-5 sm:p-6 flex flex-col gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-sm text-[#FBE6C5] font-medium">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>دمنهور · طور سيناء · جميع محافظات مصر</span>
                </div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-white">
                  ابحث بسرعة في فرص العمل أو السوق
                </p>
              </div>
              <form onSubmit={handleSearchSubmit} className="w-full max-w-md">
                <label htmlFor="home-search" className="sr-only">
                  ابحث في فرص العمل أو السوق
                </label>
                <div className="relative flex items-center">
                  <Search className="w-4.5 h-4.5 text-[#846348] absolute right-4 pointer-events-none" />
                  <input
                    id="home-search"
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="ابحث عن وظيفة أو منتج..."
                    className="w-full min-h-[48px] rounded-full bg-white pr-11 pl-24 text-[15px] text-[#3E2A1E] placeholder:text-[#9A7B5F] focus:outline-none focus:ring-2 focus:ring-[#1F7A6D]"
                  />
                  <button
                    type="submit"
                    className="absolute left-1.5 min-h-[38px] px-5 rounded-full bg-[#1F7A6D] hover:bg-[#176156] text-white text-sm font-bold cursor-pointer transition-colors"
                  >
                    بحث
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>

        {/* Desktop Side Rail (Quick Actions stay exclusively in AccountPage) */}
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
                        <p className="text-[15px] font-bold text-[#3E2A1E] truncate">{store.name}</p>
                        <p className="text-xs text-[#7D5E44]">
                          {store.specialty} · {store.city}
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
              <h2 className="font-display text-base font-extrabold text-[#8B5E3C] mb-1">مساعدة ومشاركة</h2>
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

          <div className="bg-[#EFE4D4] rounded-3xl p-4 text-xs text-[#5C3D25] leading-relaxed border border-[#E2D2BA]">
            <p className="font-bold text-[#8B5E3C] mb-1">بيانات حية ومباشرة</p>
            جميع الوظائف والمنتجات والمنشورات وطلبات التوصيل المعروضة هنا تأتي مباشرة من <strong>Firebase Cloud Firestore</strong> بدون أي بيانات تجريبية.
          </div>
        </aside>
      </div>
    </div>
  );
};
