import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Megaphone,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Star,
  Store,
  Trash2,
} from 'lucide-react';
import { PostCard } from '../components/PostCard';
import { SafeImage } from '../components/SafeImage';
import { SellerPostComposer, type PostSubmitPayload } from '../components/SellerPostComposer';
import { LOCATIONS, PRODUCT_CATEGORIES } from '../data/constants';
import { createId, formatEgp } from '../lib/format';
import type {
  CartItem,
  MarketOrder,
  MarketProduct,
  ProductCategory,
  SocialPost,
  Storefront,
} from '../types/forsa';

interface MarketPageProps {
  products: MarketProduct[];
  stores: Storefront[];
  posts: SocialPost[];
  likedPostIds: string[];
  isSignedIn: boolean;
  isSeller: boolean;
  userPhotoUrl?: string | null;
  userName?: string;
  userPhone?: string;
  cart: CartItem[];
  orders: MarketOrder[];
  productsHasMore: boolean;
  productsLoadingMore: boolean;
  onLoadMoreProducts: () => void;
  initialStoreId?: string | null;
  onAddToCart: (productId: string) => void;
  onUpdateCartQty: (productId: string, delta: number) => void;
  onPlaceOrder: (deliveryCity: string) => void;
  onCreateProduct: (product: MarketProduct) => void;
  onCreatePost: (payload: PostSubmitPayload) => Promise<boolean>;
  onToggleLikePost: (postId: string) => void;
  onGoToAccount: () => void;
}

type MarketTab = 'products' | 'seller_posts' | 'stores' | 'cart' | 'add';

export const MarketPage: React.FC<MarketPageProps> = ({
  products,
  stores,
  posts,
  likedPostIds,
  isSignedIn,
  isSeller,
  userPhotoUrl,
  userName,
  userPhone,
  cart,
  orders,
  productsHasMore,
  productsLoadingMore,
  onLoadMoreProducts,
  initialStoreId = null,
  onAddToCart,
  onUpdateCartQty,
  onPlaceOrder,
  onCreateProduct,
  onCreatePost,
  onToggleLikePost,
  onGoToAccount,
}) => {
  const [tab, setTab] = useState<MarketTab>('products');
  const likedSet = useMemo(() => new Set(likedPostIds), [likedPostIds]);
  const sellerPosts = useMemo(
    () =>
      posts.filter(
        (p) => p.postType === 'seller' || Boolean(p.priceEgp) || Boolean(p.contactPhone)
      ),
    [posts]
  );
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'الكل' | ProductCategory>('الكل');
  const [city, setCity] = useState('الكل');
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(initialStoreId);
  const [deliveryCity, setDeliveryCity] = useState('طور سيناء');

  // Add Product Form state
  const [pTitle, setPTitle] = useState('');
  const [pCategory, setPCategory] = useState<ProductCategory>('ملابس');
  const [pPrice, setPPrice] = useState('');
  const [pQuantity, setPQuantity] = useState('1');
  const [pCity, setPCity] = useState('طور سيناء');
  const [pStoreName, setPStoreName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [formError, setFormError] = useState('');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedStoreId && p.storeId !== selectedStoreId) return false;
      if (category !== 'الكل' && p.category !== category) return false;
      if (city !== 'الكل' && p.city !== city) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.storeName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [products, search, category, city, selectedStoreId]);

  const cartDetails = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        return product ? { ...item, product } : null;
      })
      .filter((x): x is { productId: string; quantity: number; product: MarketProduct } => Boolean(x));
  }, [cart, products]);

  const cartTotal = useMemo(
    () => cartDetails.reduce((sum, item) => sum + item.product.priceEgp * item.quantity, 0),
    [cartDetails]
  );

  const totalCartItems = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const activeStore = stores.find((s) => s.id === selectedStoreId) ?? null;

  const resetFilters = () => {
    setSearch('');
    setCategory('الكل');
    setCity('الكل');
    setSelectedStoreId(null);
  };

  const handlePublishProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(pPrice.trim());
    const numericQty = Number(pQuantity.trim());
    if (pTitle.trim().length < 3) {
      setFormError('يرجى إدخال اسم واضح للمنتج (3 أحرف على الأقل).');
      document.getElementById('p-title')?.focus();
      return;
    }
    if (!pPrice.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError('السعر بالجنيه المصري إجباري ولا يُسمح بنشر منتج دون سعر واضح أكبر من صفر.');
      document.getElementById('p-price')?.focus();
      return;
    }
    if (!pQuantity.trim() || !Number.isFinite(numericQty) || numericQty < 1) {
      setFormError('يرجى إدخال كمية متاحة صحيحة (1 على الأقل).');
      document.getElementById('p-qty')?.focus();
      return;
    }
    if (pDesc.trim().length < 10) {
      setFormError('يرجى إضافة وصف واضح للمنتج (10 أحرف على الأقل).');
      document.getElementById('p-desc')?.focus();
      return;
    }
    const chosenStoreName = pStoreName.trim() || stores[0]?.name || 'متجر فرصة';
    onCreateProduct({
      id: createId('prod'),
      storeId: stores[0]?.id ?? '',
      storeName: chosenStoreName,
      title: pTitle.trim(),
      category: pCategory,
      priceEgp: Math.round(numericPrice),
      quantity: Math.round(numericQty),
      governorate: 'جنوب سيناء',
      city: pCity.trim() || 'طور سيناء',
      description: pDesc.trim(),
      rating: 0,
      reviewsCount: 0,
      fallbackIcon: pCategory === 'عطور' ? 'perfume' : pCategory === 'ملابس' ? 'apparel' : pCategory === 'مشغولات يدوية' ? 'craft' : pCategory === 'منتجات منزلية' ? 'home' : pCategory === 'هدايا' ? 'gift' : 'accessory',
      postedAt: 'الآن',
      sellerVerified: false,
    });
    setPTitle('');
    setPPrice('');
    setPQuantity('1');
    setPDesc('');
    setFormError('');
    setTab('products');
  };

  return (
    <div className="space-y-6 animate-forsa-fade-up">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#15803D]">سوق فرصة الإلكتروني</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
            منتجات محلية بأسعار واضحة بالجنيه المصري
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            ملابس، عطور، إكسسوارات، مشغولات يدوية، منتجات منزلية وهدايا مع التواصل المباشر مع البائعين.
          </p>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'products' as const, label: `المنتجات (${products.length})`, Icon: ShoppingBag },
          { id: 'seller_posts' as const, label: `منشورات البائعين (${sellerPosts.length})`, Icon: Megaphone },
          { id: 'stores' as const, label: `المتاجر (${stores.length})`, Icon: Store },
          { id: 'cart' as const, label: `السلة والطلبات (${totalCartItems})`, Icon: ShoppingCart },
          { id: 'add' as const, label: 'إضافة منتج', Icon: Plus },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              if (id === 'stores') setSelectedStoreId(null);
            }}
            className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer transition-colors ${
              tab === id
                ? 'bg-[#0B2545] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tab === 'products' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-8 relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث عن منتج أو متجر..."
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-3.5 text-sm focus:bg-white focus:border-[#0EA5E9] focus:outline-none"
                />
              </div>
              <div className="md:col-span-4">
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 focus:bg-white focus:border-[#0EA5E9] focus:outline-none"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc === 'الكل' ? 'كل المدن' : loc}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(['الكل', ...PRODUCT_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    category === cat
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {activeStore && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-700">
                  تصفح منتجات متجر: <strong className="text-[#0B2545]">{activeStore.name}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedStoreId(null)}
                  className="text-[#0284C7] font-semibold hover:underline cursor-pointer"
                >
                  عرض كل المتاجر
                </button>
              </div>
            )}
          </div>

          {filteredProducts.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProducts.map((product) => (
                  <article key={product.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                      <SafeImage
                        src={product.image}
                        alt={product.title}
                        fallbackIcon={product.fallbackIcon}
                        fallbackLabel={product.category}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="truncate flex items-center gap-1">
                            {product.storeName}
                            {product.sellerVerified && <CheckCircle2 className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />}
                          </span>
                          <span className="inline-flex items-center gap-0.5 tabular-nums shrink-0">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {product.rating.toFixed(1)}
                          </span>
                        </div>
                        <h2 className="font-display text-base font-bold text-[#0B2545] leading-snug">
                          {product.title}
                        </h2>
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>
                        <p className="text-xs text-slate-500">
                          {product.category} · {product.city} · المتاح <span className="tabular-nums">{product.quantity}</span>
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="font-display text-lg font-extrabold text-[#15803D] tabular-nums">
                          {formatEgp(product.priceEgp)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAddToCart(product.id)}
                          className="min-h-[42px] px-4 rounded-xl bg-[#0B2545] hover:bg-[#133B6B] text-white text-xs font-semibold cursor-pointer transition-colors"
                        >
                          أضف للسلة
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {productsHasMore && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={productsLoadingMore}
                    onClick={onLoadMoreProducts}
                    className="min-h-[44px] px-6 rounded-xl bg-white border border-slate-200 hover:border-[#0EA5E9] text-sm font-semibold text-[#0B2545] cursor-pointer disabled:opacity-60"
                  >
                    {productsLoadingMore ? 'جاري تحميل المزيد...' : 'عرض المزيد من المنتجات'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
              <p className="font-display text-lg font-bold text-[#0B2545]">
                لا توجد منتجات مطابقة لخيارات البحث الحالية
              </p>
              <p className="text-sm text-slate-600">
                جرّب تصنيفاً آخر أو أعد ضبط عوامل التصفية لعرض جميع المنتجات.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-5 rounded-xl bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#133B6B] cursor-pointer"
              >
                عرض كل المنتجات
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'seller_posts' && (
        <div className="space-y-5">
          {isSeller || !isSignedIn ? (
            <SellerPostComposer
              isSignedIn={isSignedIn}
              isSeller={isSeller}
              forceSellerMode={isSeller}
              userPhotoUrl={userPhotoUrl}
              userName={userName}
              defaultPhone={userPhone}
              onSubmitPost={onCreatePost}
              onRequireSignIn={onGoToAccount}
            />
          ) : (
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-xs text-slate-700 leading-relaxed">
              منشورات البائعين متاحة للمشاهدة والتواصل لكل المستخدمين. لنشر منشور متجر بصورة أو فيديو، اختر نوع الحساب <strong>«بائع / صاحب متجر»</strong> من صفحة حسابي.
            </div>
          )}

          {sellerPosts.length > 0 ? (
            <div className="space-y-4">
              {sellerPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isLiked={likedSet.has(post.id)}
                  onToggleLike={onToggleLikePost}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <p className="font-display text-lg font-bold text-[#0B2545]">لا توجد منشورات بائعين بعد</p>
              <p className="text-sm text-slate-600">
                يمكن للبائع نشر منتج بصورة أو فيديو مع السعر ورقم التواصل ليظهر هنا لكل المستخدمين.
              </p>
            </div>
          )}
        </div>
      )}

      {tab === 'stores' && (
        stores.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {stores.map((store) => (
              <article key={store.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
                <div className="h-36 bg-slate-100 overflow-hidden">
                  <SafeImage
                    src={store.image}
                    alt={store.name}
                    fallbackLabel={store.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-[#0B2545] flex items-center gap-1.5">
                        <span>{store.name}</span>
                        {store.verified && <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />}
                      </h2>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-slate-700">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {store.rating.toFixed(1)} ({store.reviewsCount})
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {store.specialty} · {store.city} · بإدارة {store.ownerName}
                    </p>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{store.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStoreId(store.id);
                      setTab('products');
                    }}
                    className="min-h-[42px] w-full rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284C7] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    عرض منتجات المتجر
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <p className="font-display text-lg font-bold text-[#0B2545]">لا توجد متاجر مسجلة بعد</p>
            <p className="text-sm text-slate-600">يتم إنشاء متجرك تلقائياً بمجرد نشر أول منتج في السوق.</p>
          </div>
        )
      )}

      {tab === 'cart' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0B2545]">سلة الشراء</h2>
            {cartDetails.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                سلتك فارغة حالياً. أضف منتجات من السوق لإرسال طلبك.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-slate-100">
                  {cartDetails.map(({ product, quantity }) => (
                    <li key={product.id} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0B2545] truncate">{product.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {formatEgp(product.priceEgp)} × {quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateCartQty(product.id, -1)}
                          aria-label="تقليل الكمية"
                          className="min-w-[40px] min-h-[40px] rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
                        >
                          {quantity === 1 ? <Trash2 className="w-4 h-4" /> : '-'}
                        </button>
                        <span className="w-7 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateCartQty(product.id, 1)}
                          aria-label="زيادة الكمية"
                          className="min-w-[40px] min-h-[40px] rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">الإجمالي</span>
                    <strong className="font-display text-xl font-extrabold text-[#15803D] tabular-nums">
                      {formatEgp(cartTotal)}
                    </strong>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={deliveryCity}
                      onChange={(e) => setDeliveryCity(e.target.value)}
                      placeholder="مدينة وعنوان التسليم"
                      className="flex-1 min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-[#0EA5E9]"
                    />
                    <button
                      type="button"
                      onClick={() => onPlaceOrder(deliveryCity.trim() || 'طور سيناء')}
                      className="min-h-[44px] px-6 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
                    >
                      تأكيد الطلب
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>

          <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0B2545]">
              طلبات الشراء السابقة ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <p className="text-sm text-slate-500">لا توجد طلبات مسجلة بعد.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <li key={order.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-bold text-[#0B2545] tabular-nums">{formatEgp(order.totalEgp)}</span>
                      <span className="text-xs font-semibold text-[#15803D]">{order.status}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {order.deliveryCity} · {order.createdAt}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {tab === 'add' && (
        <form onSubmit={handlePublishProduct} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5" noValidate>
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B2545]">إضافة منتج جديد إلى السوق</h2>
            <p className="mt-1 text-sm text-slate-600">
              السعر بالجنيه المصري إجباري ولا يسمح بنشر أي منتج دون سعر واضح.
            </p>
          </div>

          {formError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-center gap-2 text-sm text-red-700" role="alert">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="p-title" className="block text-xs font-semibold text-slate-700 mb-1.5">اسم المنتج *</label>
              <input
                id="p-title"
                type="text"
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-[#0EA5E9]"
              />
            </div>

            <div>
              <label htmlFor="p-store" className="block text-xs font-semibold text-slate-700 mb-1.5">اسم متجرك</label>
              <input
                id="p-store"
                type="text"
                value={pStoreName}
                onChange={(e) => setPStoreName(e.target.value)}
                placeholder="مثال: متجر النور (يُنشأ تلقائياً)"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-[#0EA5E9]"
              />
            </div>

            <div>
              <label htmlFor="p-price" className="block text-xs font-bold text-[#15803D] mb-1.5">
                السعر بالجنيه المصري (إجباري) *
              </label>
              <input
                id="p-price"
                type="number"
                min="1"
                required
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
                placeholder="مثال: 350"
                className="w-full min-h-[44px] rounded-xl border border-emerald-300 bg-emerald-50/40 px-3.5 text-base font-bold tabular-nums focus:outline-none focus:border-[#16A34A]"
              />
            </div>

            <div>
              <label htmlFor="p-cat" className="block text-xs font-semibold text-slate-700 mb-1.5">التصنيف</label>
              <select
                id="p-cat"
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value as ProductCategory)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-[#0EA5E9]"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="p-qty" className="block text-xs font-semibold text-slate-700 mb-1.5">الكمية المتاحة</label>
              <input
                id="p-qty"
                type="number"
                min="1"
                value={pQuantity}
                onChange={(e) => setPQuantity(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm tabular-nums focus:outline-none focus:border-[#0EA5E9]"
              />
            </div>

            <div>
              <label htmlFor="p-city" className="block text-xs font-semibold text-slate-700 mb-1.5">الموقع / المدينة</label>
              <input
                id="p-city"
                type="text"
                value={pCity}
                onChange={(e) => setPCity(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-[#0EA5E9]"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="p-desc" className="block text-xs font-semibold text-slate-700 mb-1.5">وصف المنتج *</label>
              <textarea
                id="p-desc"
                rows={3}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-3.5 text-sm focus:outline-none focus:border-[#0EA5E9]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[46px] px-7 rounded-xl bg-[#0B2545] hover:bg-[#133B6B] text-white text-sm font-semibold cursor-pointer"
            >
              نشر المنتج في السوق
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
