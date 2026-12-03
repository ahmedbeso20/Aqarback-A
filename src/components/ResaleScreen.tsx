import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Tag } from 'lucide-react';
import { api } from '../services/api';
import type { PropertyItem, PropertyRequest, ResaleOffer } from '../types';
import { clampResalePrice, formatEGP, formatMillionsShort, toArabicDigits } from '../utils/domain';

interface ResaleScreenProps {
  property: PropertyItem;
  offers: ResaleOffer[];
  onBack: () => void;
  onPublished: (req: PropertyRequest) => void;
  onOfferAccepted: () => Promise<void>;
}

export const ResaleScreen: React.FC<ResaleScreenProps> = ({
  property,
  offers,
  onBack,
  onPublished,
  onOfferAccepted,
}) => {
  const minPrice = Math.max(1_000_000, Math.round((property.paidAmount * 0.95) / 100_000) * 100_000);
  const maxPrice = Math.max(minPrice + 400_000, Math.round((property.paidAmount * 1.2) / 100_000) * 100_000);
  const initialPrice = clampResalePrice(
    property.paidAmount === 2_250_000 ? 2_400_000 : Math.round(property.paidAmount * 1.07),
    minPrice,
    maxPrice
  );

  const [askingPrice, setAskingPrice] = useState<number>(initialPrice);
  const [channel, setChannel] = useState<'developer' | 'open_market'>('developer');
  const [publishing, setPublishing] = useState(false);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const propertyOffers = useMemo(
    () => offers.filter((o) => o.propertyId === property.id),
    [offers, property.id]
  );

  const activeOffersCount = propertyOffers.filter((o) => o.status !== 'declined').length;

  async function handleAcceptOffer(offerId: number) {
    setError(null);
    setFeedback(null);
    setAcceptingId(offerId);
    try {
      const res = await api.acceptOffer(offerId);
      setFeedback(`تم قبول العرض بمبلغ ${formatEGP(res.amount)} ج.م وتحديث حالة الطلب في قاعدة البيانات.`);
      await onOfferAccepted();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر قبول العرض.');
    } finally {
      setAcceptingId(null);
    }
  }

  async function handlePublish() {
    setError(null);
    setFeedback(null);
    setPublishing(true);
    try {
      const { request } = await api.publishResale({
        propertyId: property.id,
        askingPrice,
        channel,
      });
      onPublished(request);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر نشر الإعلان.');
    } finally {
      setPublishing(false);
    }
  }

  const sliderProgress = ((askingPrice - minPrice) / (maxPrice - minPrice)) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[#5A7177] hover:text-[#0D4A56] text-sm font-medium mb-2 cursor-pointer min-h-[40px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>إعادة بيع · {property.title} ({property.unitCode})</span>
        </button>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2C33]">
          حدّد سعر وحدتك
        </h1>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl bg-[#FDECE4] border border-[#F5C5B0] px-4 py-3 text-sm text-[#9A3A15]">
          {error}
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl bg-[#E1F3F0] border border-[#BFDCD6] px-4 py-3 text-sm text-[#0D4A56] flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Deep Teal Pricing Card matching Screen 9 */}
      <div className="rounded-3xl bg-[#0D4A56] text-white p-6 sm:p-7 space-y-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="resale-price-input" className="text-sm text-[#C4DFE4] font-medium">
            السعر المطلوب (ج.م)
          </label>
          <span className="text-xs text-[#E1F3F0] font-semibold inline-flex items-center gap-1.5 tabular-nums">
            <Tag className="w-3.5 h-3.5 text-[#FF7843]" />
            <span>{property.projectName} · {formatEGP(askingPrice)} ج.م</span>
          </span>
        </div>

        <div className="rounded-2xl bg-white px-5 py-4 flex items-center justify-between gap-3">
          <input
            id="resale-price-input"
            type="number"
            min={minPrice}
            max={maxPrice}
            step={10000}
            value={askingPrice}
            onChange={(e) => setAskingPrice(Number(e.target.value) || minPrice)}
            className="w-full font-display font-extrabold text-3xl text-[#0D2C33] tabular-nums bg-transparent focus:outline-none"
          />
          <span className="font-display font-bold text-sm text-[#5A7177] whitespace-nowrap">
            ج.م
          </span>
        </div>

        <div className="space-y-2 pt-1">
          <input
            aria-label="شريط تحديد السعر المطلوب"
            type="range"
            min={minPrice}
            max={maxPrice}
            step={10000}
            value={Math.min(maxPrice, Math.max(minPrice, askingPrice))}
            onChange={(e) => setAskingPrice(Number(e.target.value))}
            className="w-full aqar-slider"
            style={{
              background: `linear-gradient(to left, #FF7843 ${sliderProgress}%, rgba(255,255,255,0.22) ${sliderProgress}%)`,
              height: '8px',
              borderRadius: '9999px',
            }}
          />
          <div className="flex items-center justify-between text-xs text-[#C4DFE4] tabular-nums">
            <span>الأدنى {formatMillionsShort(minPrice)}</span>
            <span>الأعلى {formatMillionsShort(maxPrice)}</span>
          </div>
        </div>
      </div>

      {/* Resale Channel Toggle matching Screen 9 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" role="radiogroup" aria-label="قناة إعادة البيع">
        {[
          { id: 'developer' as const, label: 'عبر المطور' },
          { id: 'open_market' as const, label: 'السوق المفتوح' },
        ].map((option) => {
          const active = channel === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setChannel(option.id)}
              className={`min-h-[58px] px-5 rounded-3xl flex items-center justify-between transition-all cursor-pointer border-2 ${
                active
                  ? 'bg-white border-[#0D4A56] text-[#0D2C33] font-bold'
                  : 'bg-white border-[#DCE8E6] text-[#465E64] hover:border-[#B6CBC8]'
              }`}
            >
              <span className="font-display text-base">{option.label}</span>
              <span
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  active ? 'border-[#0D4A56]' : 'border-[#B6C9C6]'
                }`}
              >
                {active && <span className="w-3 h-3 rounded-full bg-[#0D4A56]" />}
              </span>
            </button>
          );
        })}
      </div>

      {/* Received Offers Section matching Screen 9 */}
      <section aria-labelledby="received-offers-heading" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 id="received-offers-heading" className="font-display text-xl font-bold text-[#0D2C33]">
            العروض المستلمة
          </h2>
          <span className="px-3.5 py-1 rounded-full bg-[#FDECE4] text-[#A83E14] text-xs font-bold tabular-nums">
            {toArabicDigits(activeOffersCount)} {activeOffersCount === 2 ? 'عرضان' : 'عروض'}
          </span>
        </div>

        {propertyOffers.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DFECEA] p-6 text-center text-sm text-[#5A7177]">
            انشر الإعلان الآن لتبدأ في استلام عروض فورية من مشترين موثّقين.
          </div>
        ) : (
          <div className="space-y-3">
            {propertyOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-3xl bg-white border border-[#DFECEA] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full bg-[#FDECE4] text-[#B84517] font-display font-extrabold text-lg flex items-center justify-center shrink-0">
                    {offer.buyerInitial}
                  </div>
                  <div>
                    <p className="font-display font-bold text-lg text-[#0D2C33] tabular-nums">
                      {formatEGP(offer.offerAmount)} ج.م
                    </p>
                    <p className="text-xs text-[#5A7177]">
                      {offer.buyerName} · {offer.verifiedBuyer ? 'مشتري موثّق' : 'مشتري'}
                    </p>
                  </div>
                </div>

                {offer.status === 'accepted' ? (
                  <span className="px-5 py-2 rounded-full bg-[#E1F3F0] text-[#0D4A56] text-sm font-bold">
                    تم القبول
                  </span>
                ) : offer.status === 'declined' ? (
                  <span className="px-4 py-2 rounded-full bg-[#EFF3F2] text-[#738A8F] text-xs font-semibold">
                    تم اختيار عرض آخر
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={acceptingId === offer.id}
                    onClick={() => handleAcceptOffer(offer.id)}
                    className="min-h-[44px] px-7 rounded-full bg-[#0D4A56] hover:bg-[#093740] text-white font-display font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {acceptingId === offer.id ? 'جاري التأكيد...' : 'قبول'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={handlePublish}
        disabled={publishing}
        className="w-full min-h-[52px] rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-display font-bold text-lg transition-colors cursor-pointer disabled:opacity-60 shadow-md shadow-[#FF7843]/20"
      >
        {publishing ? 'جاري نشر الإعلان...' : 'نشر الإعلان'}
      </button>
    </div>
  );
};
