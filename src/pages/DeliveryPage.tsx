import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { Bike, CheckCircle2, MapPin, Plus, ShieldCheck, Star } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { TransactionRatingModal } from '../components/TransactionRatingModal';
import { COURIER_IMAGE, EGYPT_CITIES_BY_GOVERNORATE, GOVERNORATES, type EgyptGovernorate } from '../data/constants';
import { createId, formatEgp } from '../lib/format';
import type { CourierProfile, DeliveryBid, DeliveryRequest } from '../types/forsa';

interface DeliveryPageProps {
  deliveries: DeliveryRequest[];
  couriers: CourierProfile[];
  currentUserName: string;
  currentUser?: User | null;
  onCreateDelivery: (req: DeliveryRequest) => void;
  onAcceptBid: (deliveryId: string, bidId: string) => void;
  onSubmitBid: (deliveryId: string, bid: DeliveryBid) => void;
  onToast?: (text: string, tone?: 'success' | 'info') => void;
  ratedTransactionIds?: string[];
  onTransactionRated?: (transactionId: string) => void;
}

type DeliveryTab = 'requests' | 'new' | 'couriers';

export const DeliveryPage: React.FC<DeliveryPageProps> = ({
  deliveries,
  couriers,
  currentUserName,
  currentUser = null,
  onCreateDelivery,
  onAcceptBid,
  onSubmitBid,
  onToast,
  ratedTransactionIds = [],
  onTransactionRated,
}) => {
  const [tab, setTab] = useState<DeliveryTab>('requests');
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [selectedGovernorate, setSelectedGovernorate] = useState<EgyptGovernorate>('جنوب سيناء');
  const [city, setCity] = useState('طور سيناء');
  const [desc, setDesc] = useState('');
  const [suggestedPrice, setSuggestedPrice] = useState('50');
  const [codAmount, setCodAmount] = useState('0');
  const [bidDrafts, setBidDrafts] = useState<Record<string, string>>({});
  const [bidErrors, setBidErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [ratingDelivery, setRatingDelivery] = useState<{
    deliveryId: string;
    courierId: string;
    courierName: string;
  } | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(suggestedPrice);
    if (pickup.trim().length < 3 || dropoff.trim().length < 3 || desc.trim().length < 5) {
      setFormError('يرجى إدخال موقع الاستلام وموقع التسليم ووصف الطلب.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError('يرجى تحديد مبلغ توصيل مقترح صحيح بالجنيه المصري.');
      return;
    }
    onCreateDelivery({
      id: createId('del'),
      customerName: currentUserName || 'عميل فرصة',
      pickupLocation: pickup.trim(),
      dropoffLocation: dropoff.trim(),
      city: `${selectedGovernorate} · ${city.trim() || 'المركز الرئيسي'}`,
      itemDescription: desc.trim(),
      suggestedPriceEgp: Math.round(price),
      cashOnDeliveryAmountEgp: Math.max(0, Math.round(Number(codAmount) || 0)),
      paymentMethod: 'نقداً عند الاستلام',
      status: 'مفتوح للعروض',
      postedAt: 'الآن',
      bids: [],
    });
    setPickup('');
    setDropoff('');
    setDesc('');
    setSuggestedPrice('50');
    setCodAmount('0');
    setFormError('');
    setTab('requests');
  };

  const handleAddDemoBid = (deliveryId: string) => {
    const raw = (bidDrafts[deliveryId] ?? '').trim();
    const amount = Number(raw);
    if (!raw || !Number.isFinite(amount) || amount <= 0) {
      setBidErrors((prev) => ({
        ...prev,
        [deliveryId]: 'يرجى إدخال قيمة عرض صحيحة أكبر من صفر بالجنيه المصري.',
      }));
      return;
    }
    onSubmitBid(deliveryId, {
      id: createId('bid'),
      courierId: 'pending',
      courierName: currentUserName || 'مندوب فرصة',
      courierRating: 0,
      priceEgp: Math.round(amount),
      distanceKm: 1.5,
      etaMinutes: 15,
      note: 'عرض سعر مقدم من مندوب عبر منصة فرصة.',
      createdAt: 'الآن',
    });
    setBidDrafts((prev) => ({ ...prev, [deliveryId]: '' }));
    setBidErrors((prev) => ({ ...prev, [deliveryId]: '' }));
  };

  return (
    <div className="space-y-6 animate-forsa-fade-up">
      {/* Header banner with courier photography */}
      <section className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-center space-y-2.5">
          <p className="text-xs font-bold text-[#0FA3A3]">خدمة التوصيل بالموتوسيكلات</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A2463]">
            اقترح السعر وقارن عروض المناديب بنفسك
          </h1>
          <p className="text-sm text-[#6B7A90] leading-relaxed">
            أنشئ طلبك واقترح السعر (مثال: 50 ج.م)، وتصلك عروض مختلفة من المناديب المعتمدين (60 أو 70 أو 100 ج.م) لتختار الأنسب حسب السعر والمسافة والتقييم.
          </p>
        </div>
        <div className="lg:col-span-5 flex items-center">
          <div className="w-full aspect-[16/10] max-h-60 bg-[#EEF4FC] overflow-hidden">
            <SafeImage
              src={COURIER_IMAGE}
              alt="مندوب توصيل موتوسيكل في جنوب سيناء"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'requests' as const, label: `طلبات التوصيل (${deliveries.length})`, Icon: Bike },
          { id: 'new' as const, label: 'إنشاء طلب توصيل', Icon: Plus },
          { id: 'couriers' as const, label: `المناديب المعتمدون (${couriers.length})`, Icon: ShieldCheck },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer transition-all ${
              tab === id
                ? 'bg-gradient-to-l from-[#2563EB] to-[#00BFA6] text-white shadow-sm'
                : 'bg-white border border-[#DCE7F5] text-[#1D4ED8] hover:bg-[#DBEAFE]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tab === 'requests' && (
        deliveries.length > 0 ? (
        <div className="space-y-5">
          {deliveries.map((del) => {
            const accepted = del.bids.find((b) => b.id === del.acceptedBidId);
            return (
              <article key={del.id} className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-[#6B7A90]">
                      {del.customerName} · {del.city} · {del.postedAt}
                    </p>
                    <h2 className="font-display text-base sm:text-lg font-bold text-[#0A2463] flex items-start gap-2 leading-snug">
                      <MapPin className="w-4 h-4 text-[#FF8A00] shrink-0 mt-1" />
                      <span>{del.pickupLocation} ← {del.dropoffLocation}</span>
                    </h2>
                  </div>

                  <div className="text-right sm:text-left">
                    <span className="block text-[11px] text-[#6B7A90]">السعر المقترح من العميل</span>
                    <strong className="font-display text-xl font-extrabold text-[#0FA3A3] tabular-nums">
                      {formatEgp(del.suggestedPriceEgp)}
                    </strong>
                  </div>
                </div>

                <p className="text-sm text-[#6B7A90]">{del.itemDescription}</p>

                {accepted ? (
                  <div className="rounded-xl bg-[#CCFBF1]/60 border border-[#0FA3A3]/25 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-[#0A2463]">
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-[#0FA3A3]" />
                      <div className="text-sm">
                        <strong className="font-bold">تم تعيين المندوب: {accepted.courierName}</strong>
                        <span className="block text-xs text-[#6B7A90]">
                          السعر المتفق عليه <span className="text-[#0FA3A3] font-semibold">{formatEgp(accepted.priceEgp)}</span> · خلال {accepted.etaMinutes} دقيقة تقريباً
                        </span>
                      </div>
                    </div>
                    {ratedTransactionIds.includes(del.id) ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#CCFBF1] text-[#0FA3A3] text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تم تقييم التعامل</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setRatingDelivery({
                            deliveryId: del.id,
                            courierId: accepted.courierId || 'courier_demo',
                            courierName: accepted.courierName,
                          })
                        }
                        className="min-h-[34px] px-3.5 rounded-lg bg-white hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#DCE7F5] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                      >
                        <Star className="w-3.5 h-3.5 text-[#FF8A00] fill-[#FF8A00]" />
                        <span>قيّم التعامل مع المندوب</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 border-t border-[#DCE7F5] pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0A2463]">
                        عروض المناديب المتاحة ({del.bids.length})
                      </span>
                      <span className="text-[#6B7A90]">اختر بناءً على السعر والمسافة والتقييم</span>
                    </div>

                    {del.bids.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {del.bids.map((bid) => (
                          <div
                            key={bid.id}
                            className="rounded-xl bg-[#F4F9FF] border border-[#DCE7F5] p-3.5 flex flex-col justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-sm text-[#0A2463]">{bid.courierName}</span>
                                <span className="inline-flex items-center gap-0.5 text-xs tabular-nums text-[#0A2463] font-semibold">
                                  <Star className="w-3 h-3 fill-[#FF8A00] text-[#FF8A00]" />
                                  {bid.courierRating.toFixed(1)}
                                </span>
                              </div>
                              <p className="mt-1 font-display text-xl font-extrabold text-[#0FA3A3] tabular-nums">
                                {formatEgp(bid.priceEgp)}
                              </p>
                              <p className="text-xs text-[#6B7A90] mt-0.5">
                                {bid.distanceKm} كم · الوصول خلال {bid.etaMinutes} د
                              </p>
                              <p className="text-xs text-[#6B7A90] mt-1.5">{bid.note}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onAcceptBid(del.id, bid.id)}
                              className="w-full min-h-[42px] rounded-lg bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-bold cursor-pointer transition-opacity"
                            >
                              اختيار هذا المندوب
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#6B7A90]">في انتظار عروض المناديب لهذا الطلب.</p>
                    )}

                    {/* Courier price bid form */}
                    <div className="space-y-1.5 pt-2">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="number"
                          min="1"
                          value={bidDrafts[del.id] ?? ''}
                          onChange={(e) => {
                            setBidDrafts((prev) => ({ ...prev, [del.id]: e.target.value }));
                            if (bidErrors[del.id]) {
                              setBidErrors((prev) => ({ ...prev, [del.id]: '' }));
                            }
                          }}
                          placeholder="أدخل عرض السعر الخاص بك كمندوب (مثال: 65)"
                          className="flex-1 min-h-[42px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3.5 text-xs text-[#0A2463] tabular-nums focus:bg-white focus:outline-none focus:border-[#2563EB]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddDemoBid(del.id)}
                          className="min-h-[42px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                        >
                          إرسال عرض سعر
                        </button>
                      </div>
                      {bidErrors[del.id] && (
                        <p className="text-xs text-red-600" role="alert">{bidErrors[del.id]}</p>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-10 text-center space-y-2">
            <p className="font-display text-lg font-bold text-[#0A2463]">لا توجد طلبات توصيل مفتوحة حالياً</p>
            <p className="text-sm text-[#6B7A90]">أنشئ طلب توصيل جديد لاستقبال عروض المناديب مباشرة.</p>
          </div>
        )
      )}

      {tab === 'new' && (
        <form onSubmit={handleCreate} className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 sm:p-6 space-y-5" noValidate>
          <h2 className="font-display text-xl font-bold text-[#0A2463]">إنشاء طلب توصيل جديد</h2>
          {formError && (
            <p className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="del-pickup" className="block text-xs font-semibold text-[#0A2463] mb-1.5">موقع الاستلام *</label>
              <input
                id="del-pickup"
                type="text"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder="مثال: حي المنشية، طور سيناء"
                className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3.5 text-sm text-[#0A2463] focus:bg-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label htmlFor="del-dropoff" className="block text-xs font-semibold text-[#0A2463] mb-1.5">موقع التسليم *</label>
              <input
                id="del-dropoff"
                type="text"
                value={dropoff}
                onChange={(e) => setDropoff(e.target.value)}
                placeholder="مثال: حي الزهراء، عمارة 12"
                className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3.5 text-sm text-[#0A2463] focus:bg-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label htmlFor="del-gov" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
                المحافظة (من جميع المحافظات) *
              </label>
              <select
                id="del-gov"
                value={selectedGovernorate}
                onChange={(e) => {
                  const g = e.target.value as EgyptGovernorate;
                  setSelectedGovernorate(g);
                  const cities = EGYPT_CITIES_BY_GOVERNORATE[g] || [];
                  setCity(cities[0] || 'المركز الرئيسي');
                }}
                className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3 text-sm text-[#0A2463] focus:bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {GOVERNORATES.map((gov) => (
                  <option key={gov} value={gov}>
                    {gov}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="del-city" className="block text-xs font-semibold text-[#0A2463] mb-1.5">
                المدينة / المركز (اختياري)
              </label>
              <select
                id="del-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] px-3 text-sm text-[#0A2463] focus:bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {(EGYPT_CITIES_BY_GOVERNORATE[selectedGovernorate] || [city]).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="del-price" className="block text-xs font-bold text-[#0FA3A3] mb-1.5">
                أجرة التوصيل المقترحة (ج.م) *
              </label>
              <input
                id="del-price"
                type="number"
                min="1"
                value={suggestedPrice}
                onChange={(e) => setSuggestedPrice(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#0FA3A3]/40 bg-[#CCFBF1]/35 px-3.5 text-base font-bold text-[#0A2463] tabular-nums focus:bg-white focus:outline-none focus:border-[#0FA3A3]"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="del-desc" className="block text-xs font-semibold text-[#0A2463] mb-1.5">وصف الطلب *</label>
              <textarea
                id="del-desc"
                rows={3}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="مثال: استلام حقيبة ملابس أو مستندات أو طلب صيدلية..."
                className="w-full rounded-xl border border-[#DCE7F5] bg-[#F4F9FF] p-3.5 text-sm text-[#0A2463] focus:bg-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[46px] px-7 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-sm font-bold cursor-pointer shadow-sm"
            >
              نشر طلب التوصيل واستقبال العروض
            </button>
          </div>
        </form>
      )}

      {tab === 'couriers' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#DBEAFE] border border-[#BFDBFE] p-4 text-xs text-[#0A2463] leading-relaxed">
            <strong>خصوصية وأمان المستندات:</strong> بيانات البطاقة الشخصية ورخصة القيادة تخضع لمراجعة الإدارة المخولة فقط، ولا تظهر المستندات للعامة إطلاقاً.
          </div>
          {couriers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {couriers.map((courier) => (
                <article key={courier.id} className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0A2463] flex items-center gap-1.5">
                        <span>{courier.name}</span>
                        {courier.phoneVerified && <CheckCircle2 className="w-4 h-4 text-[#0FA3A3]" />}
                      </h2>
                      <p className="text-xs text-[#6B7A90] mt-0.5">
                        {courier.city} · {courier.phoneMasked}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums text-[#0A2463]">
                      <Star className="w-3.5 h-3.5 fill-[#FF8A00] text-[#FF8A00]" />
                      {courier.rating.toFixed(1)}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-[#6B7A90] border-t border-[#DCE7F5] pt-3">
                    <p><strong className="text-[#0A2463]">الموتوسيكل:</strong> {courier.motorcycleModel} ({courier.motorcycleColor})</p>
                    <p><strong className="text-[#0A2463]">رقم اللوحة:</strong> {courier.plateNumber}</p>
                    <p><strong className="text-[#0A2463]">الرحلات المكتملة:</strong> <span className="tabular-nums">{courier.completedTrips}</span></p>
                  </div>

                  <div className="border-t border-[#DCE7F5] pt-3 space-y-1 text-xs text-[#0FA3A3] font-semibold">
                    <p>{courier.licenseVerified ? '✓ رخصة القيادة: مُراجعة' : 'رخصة القيادة: قيد المراجعة'}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-[#DCE7F5] shadow-[0_6px_24px_-10px_rgba(10,36,99,0.12)] p-10 text-center space-y-2">
              <p className="font-display text-lg font-bold text-[#0A2463]">لا يوجد مناديب متاحون حالياً</p>
              <p className="text-sm text-[#6B7A90]">يمكنك اختيار فئة «مندوب توصيل» عند إنشاء الحساب أو إرسال طلب تغيير الفئة لفريق الدعم من صفحة حسابي.</p>
            </div>
          )}
        </div>
      )}

      {ratingDelivery && (
        <TransactionRatingModal
          isOpen={Boolean(ratingDelivery)}
          onClose={() => setRatingDelivery(null)}
          currentUser={currentUser}
          transactionId={ratingDelivery.deliveryId}
          transactionType="delivery"
          toUserId={ratingDelivery.courierId}
          toUserName={ratingDelivery.courierName}
          toRole="courier"
          onSuccess={() => {
            onTransactionRated?.(ratingDelivery.deliveryId);
            onToast?.('تم إرسال تقييمك للمندوب بنجاح!', 'success');
          }}
        />
      )}
    </div>
  );
};
