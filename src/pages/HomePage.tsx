import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  Bookmark,
  Briefcase,
  MapPin,
  Search,
  ShoppingBag,
  Star,
} from 'lucide-react';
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

export const HomePage: React.FC<HomePageProps> = ({
  posts,
  jobs,
  products,
  stores,
  deliveries,
  favoriteJobIds,
  likedPostIds,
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

  return (
    <div className="space-y-6 animate-forsa-fade-up">
      {/* Hero Banner with El Tor South Sinai coastal photography and crisp scrim */}
      <section className="relative rounded-3xl overflow-hidden bg-[#0B2545] min-h-[220px] lg:min-h-[260px] flex items-end">
        <SafeImage
          src={HERO_TOR_SINAI_IMAGE}
          alt="كورنيش طور سيناء وجنوب سيناء على البحر الأحمر"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B2545]/95 via-[#0B2545]/55 to-[#0B2545]/20" />
        <div className="relative z-10 w-full p-5 sm:p-7 lg:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs text-sky-200 font-medium">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>طور سيناء · جنوب سيناء · مصر</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight [text-wrap:balance]">
              منصتك الأولى للوظائف والسوق والتوصيل في مصر
            </h1>
            <p className="text-sm text-slate-200 max-w-xl leading-relaxed">
              تواصل مع فرص عمل برواتب معلنة، وتسوق من متاجر محلية موثقة، واطلب مندوب موتوسيكل بأفضل عرض سعر.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full lg:max-w-sm">
            <label htmlFor="home-search" className="sr-only">
              ابحث في فرص العمل أو السوق
            </label>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
              <input
                id="home-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="ابحث عن وظيفة أو منتج..."
                className="w-full min-h-[46px] rounded-xl bg-white pr-10 pl-20 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]"
              />
              <button
                type="submit"
                className="absolute left-1.5 min-h-[36px] px-3.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                بحث
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Three Core Pillars Quick Access */}
      <section aria-label="الأقسام الرئيسية" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })}
          className="text-right bg-white rounded-2xl border border-slate-200 hover:border-[#0EA5E9] p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B2545] group-hover:text-[#0284C7] transition-colors">
              فرص العمل والتوظيف
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              <span className="tabular-nums font-semibold text-[#0B2545]">{jobs.length}</span> وظيفة براتب معلن وإجباري
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('market')}
          className="text-right bg-white rounded-2xl border border-slate-200 hover:border-[#0EA5E9] p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#15803D] flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B2545] group-hover:text-[#15803D] transition-colors">
              سوق فرصة
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              <span className="tabular-nums font-semibold text-[#0B2545]">{products.length}</span> منتج متاح في السوق
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('delivery')}
          className="text-right bg-white rounded-2xl border border-slate-200 hover:border-[#0EA5E9] p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#0B2545] flex items-center justify-center">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B2545] group-hover:text-[#0284C7] transition-colors">
              التوصيل بالموتوسيكل
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              <span className="tabular-nums font-semibold text-[#0B2545]">{deliveries.length}</span> طلبات مفتوحة لعروض الأسعار
            </p>
          </div>
        </button>
      </section>

      {/* Main Feed + Desktop Side Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* Feed Filter Segmented Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all' as const, label: 'الكل' },
              { id: 'jobs' as const, label: 'أحدث الوظائف' },
              { id: 'market' as const, label: 'أحدث المنتجات' },
              { id: 'delivery' as const, label: 'خدمات التوصيل' },
              { id: 'seller_posts' as const, label: 'منشورات البائعين' },
              { id: 'posts' as const, label: 'منشورات المجتمع' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFeedFilter(item.id)}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  feedFilter === item.id
                    ? 'bg-[#0B2545] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Latest Jobs Highlight */}
          {(feedFilter === 'all' || feedFilter === 'jobs') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">أحدث الوظائف المضافة</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('jobs', { jobsSubTab: 'browse' })}
                  className="text-xs font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>عرض الكل</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
              {jobs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {jobs.slice(0, 2).map((job) => (
                    <article key={job.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs text-slate-500">{job.employerName}</span>
                          <button
                            type="button"
                            onClick={() => onToggleFavoriteJob(job.id)}
                            aria-label={favJobSet.has(job.id) ? 'إزالة من المفضلة' : 'حفظ الوظيفة'}
                            className="min-w-[40px] min-h-[40px] -m-1.5 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
                          >
                            <Bookmark className={`w-4 h-4 ${favJobSet.has(job.id) ? 'fill-[#0284C7] text-[#0284C7]' : ''}`} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('jobs', { jobsSubTab: 'browse', jobId: job.id })}
                          className="mt-1 text-right block font-display text-base font-bold text-[#0B2545] hover:text-[#0284C7] leading-snug cursor-pointer"
                        >
                          {job.title}
                        </button>
                        <p className="mt-1 text-xs text-slate-500">
                          {job.city} · {job.jobType} · {job.postedAt}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="font-display text-base font-extrabold text-[#15803D] tabular-nums">
                          {formatEgp(job.salaryEgp)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('jobs', { jobsSubTab: 'browse', jobId: job.id })}
                          className="min-h-[36px] px-2 text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                        >
                          التفاصيل
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-600">
                  لا توجد وظائف منشورة حالياً. كن أول من ينشر وظيفة براتب معلن.
                </div>
              )}
            </section>
          )}

          {/* Latest Products Highlight */}
          {(feedFilter === 'all' || feedFilter === 'market') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">أحدث منتجات سوق فرصة</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('market')}
                  className="text-xs font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>تصفح السوق</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
              {products.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {products.slice(0, 2).map((product) => (
                    <article key={product.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
                      <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                        <SafeImage
                          src={product.image}
                          alt={product.title}
                          fallbackIcon={product.fallbackIcon}
                          fallbackLabel={product.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500">
                            {product.storeName} · {product.city}
                          </p>
                          <h3 className="mt-1 font-display text-base font-bold text-[#0B2545]">
                            {product.title}
                          </h3>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <span className="font-display text-base font-extrabold text-[#15803D] tabular-nums">
                            {formatEgp(product.priceEgp)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAddToCart(product.id)}
                            className="min-h-[38px] px-3.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6B] text-white text-xs font-semibold cursor-pointer transition-colors"
                          >
                            أضف للسلة
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-600">
                  لا توجد منتجات معروضة حالياً. يمكنك إضافة أول منتج من قسم السوق.
                </div>
              )}
            </section>
          )}

          {/* Live Delivery Requests Preview */}
          {(feedFilter === 'all' || feedFilter === 'delivery') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">طلبات التوصيل المفتوحة</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('delivery')}
                  className="text-xs font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>كل الطلبات</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
              {deliveries.length > 0 ? deliveries.slice(0, 1).map((del) => (
                <article key={del.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {del.city} · {del.postedAt}
                    </span>
                    <span className="text-xs font-semibold text-[#15803D] tabular-nums">
                      السعر المقترح: {formatEgp(del.suggestedPriceEgp)}
                    </span>
                  </div>
                  <p className="font-display text-base font-bold text-[#0B2545]">
                    {del.pickupLocation} ← {del.dropoffLocation}
                  </p>
                  <p className="text-sm text-slate-600">{del.itemDescription}</p>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="text-xs text-slate-600">
                      عروض المناديب الحالية:{' '}
                      <span className="font-bold text-[#0B2545] tabular-nums">
                        {del.bids.length > 0
                          ? del.bids.map((b) => formatEgp(b.priceEgp)).join(' · ')
                          : 'في انتظار العروض'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('delivery')}
                      className="min-h-[38px] px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284C7] text-xs font-semibold cursor-pointer"
                    >
                      مقارنة العروض
                    </button>
                  </div>
                </article>
              )) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-600">
                  لا توجد طلبات توصيل مفتوحة حالياً. أنشئ طلبك وحدد السعر المقترح.
                </div>
              )}
            </section>
          )}

          {/* Social & Seller Posts Feed */}
          {(feedFilter === 'all' || feedFilter === 'posts' || feedFilter === 'seller_posts') && (
            <section className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B2545] px-1">
                {feedFilter === 'seller_posts' ? 'منشورات وإعلانات البائعين' : 'منشورات وإعلانات المجتمع'}
              </h2>

              <SellerPostComposer
                isSignedIn={isSignedIn}
                isSeller={isSeller}
                userPhotoUrl={userPhotoUrl}
                userName={userName}
                defaultPhone={userPhone}
                onSubmitPost={onCreatePost}
                onRequireSignIn={() => onNavigate('account')}
              />

              {visiblePosts.length > 0 ? (
                <>
                  {visiblePosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      isLiked={likedSet.has(post.id)}
                      onToggleLike={onToggleLikePost}
                      onNavigate={(tab) => onNavigate(tab)}
                    />
                  ))}

                  {postsHasMore && (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        disabled={postsLoadingMore}
                        onClick={onLoadMorePosts}
                        className="min-h-[42px] px-6 rounded-xl bg-white border border-slate-200 hover:border-[#0EA5E9] text-sm font-semibold text-[#0B2545] cursor-pointer disabled:opacity-60"
                      >
                        {postsLoadingMore ? 'جاري تحميل المزيد...' : 'عرض المزيد من المنشورات'}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-600">
                  {feedFilter === 'seller_posts'
                    ? 'لا توجد منشورات بائعين بعد. يمكن لأي بائع نشر منتج بصورة أو فيديو مع السعر ورقم التواصل.'
                    : 'لا توجد منشورات بعد. شارك أول منشور في مجتمع فرصة!'}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Desktop Side Rail */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B2545]">
              إجراءات سريعة
            </h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('jobs', { jobsSubTab: 'post' })}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#0B2545] hover:bg-[#133B6B] text-white text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>نشر وظيفة براتب معلن</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('jobs', { jobsSubTab: 'profile' })}
                className="w-full min-h-[44px] px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284C7] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>إكمال ملف الباحث والسيرة الذاتية</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('delivery')}
                className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#15803D] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>طلب توصيل بالموتوسيكل</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B2545]">
                متاجر مميزة بجنوب سيناء
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('market')}
                className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
              >
                السوق
              </button>
            </div>
            {stores.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {stores.slice(0, 4).map((store) => (
                  <li key={store.id} className="py-1 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onNavigate('market', { storeId: store.id })}
                      className="w-full py-2 flex items-center justify-between gap-3 text-right hover:bg-slate-50 rounded-lg px-1.5 -mx-1.5 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0B2545] truncate">{store.name}</p>
                        <p className="text-xs text-slate-500">
                          {store.specialty} · {store.city}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {store.rating.toFixed(1)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                ستظهر هنا المتاجر المسجلة تلقائياً فور إضافة أول منتج.
              </p>
            )}
          </div>

          <div className="bg-slate-100 rounded-2xl p-4 text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-[#0B2545] mb-1">بيانات حية ومباشرة</p>
            جميع الوظائف والمنتجات والمنشورات وطلبات التوصيل المعروضة هنا تأتي مباشرة من <strong>Firebase Cloud Firestore</strong> بدون أي بيانات تجريبية.
          </div>
        </aside>
      </div>
    </div>
  );
};
