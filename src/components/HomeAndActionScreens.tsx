import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Compass,
  MapPin,
  Plus,
  RotateCcw,
  Tag,
  User,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { captureCurrentGpsLocation } from '../services/gps';
import type { PropertyItem, PropertyRequest, UserProfile } from '../types';
import { DEVELOPER_OPTIONS, EGYPT_DISTRICTS, formatEGP, toArabicDigits } from '../utils/domain';

interface HomeScreenProps {
  user: UserProfile;
  properties: PropertyItem[];
  requests: PropertyRequest[];
  onStartAction: (action: 'return' | 'resale', propertyId?: number) => void;
  onOpenRequests: () => void;
  onOpenAccount: () => void;
  onOpenGpsMap: (propertyId?: number) => void;
  onPropertyAdded: (prop: PropertyItem) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  properties,
  requests,
  onStartAction,
  onOpenRequests,
  onOpenAccount,
  onOpenGpsMap,
  onPropertyAdded,
}) => {
  const [showAllProps, setShowAllProps] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Property Modal state
  const [title, setTitle] = useState('');
  const [projectName, setProjectName] = useState('');
  const [developerName, setDeveloperName] = useState(DEVELOPER_OPTIONS[0]);
  const [unitCode, setUnitCode] = useState('');
  const [areaSqm, setAreaSqm] = useState('175');
  const [paidAmount, setPaidAmount] = useState('2100000');
  const [contractDate, setContractDate] = useState('2024-03-15');
  const [lat, setLat] = useState(EGYPT_DISTRICTS[1].lat);
  const [lng, setLng] = useState(EGYPT_DISTRICTS[1].lng);
  const [gpsAddress, setGpsAddress] = useState(`${EGYPT_DISTRICTS[1].nameAr}، ${EGYPT_DISTRICTS[1].cityAr}`);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeRequestsCount = requests.filter((r) => r.status !== 'completed').length;
  const forSaleCount = properties.filter((p) => p.status === 'for_sale').length;
  const firstName = user.fullName.split(' ')[0] || user.fullName;
  const sortedProps = [...properties].sort((a, b) => {
    const rank = (s: PropertyItem['status']) =>
      s === 'returning' ? 0 : s === 'for_sale' ? 1 : s === 'owned' ? 2 : 3;
    return rank(a.status) - rank(b.status);
  });
  const visibleProps = showAllProps ? sortedProps : sortedProps.slice(0, 2);

  function statusLabel(status: PropertyItem['status']): { text: string; bg: string; color: string } {
    switch (status) {
      case 'returning':
        return { text: 'قيد الإرجاع', bg: 'bg-[#E1F3F0]', color: 'text-[#0D4A56]' };
      case 'for_sale':
        return { text: 'للبيع', bg: 'bg-[#FDECE4]', color: 'text-[#B5471A]' };
      case 'returned':
        return { text: 'تم الإرجاع', bg: 'bg-[#E6ECEB]', color: 'text-[#4B6166]' };
      case 'sold':
        return { text: 'تم البيع', bg: 'bg-[#E1F3F0]', color: 'text-[#0D4A56]' };
      default:
        return { text: 'مملوك', bg: 'bg-[#EDF3F2]', color: 'text-[#39555B]' };
    }
  }

  async function handleCaptureGps() {
    setFormError(null);
    setGpsLoading(true);
    try {
      const fix = await captureCurrentGpsLocation();
      setLat(fix.latitude);
      setLng(fix.longitude);
      setGpsAddress(fix.address);
      setGpsAccuracy(fix.accuracyMeters);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تعذر التقاط موقع GPS.');
    } finally {
      setGpsLoading(false);
    }
  }

  async function handleAddProperty(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const amountNum = Number(paidAmount);
    if (!title.trim() || !projectName.trim() || !unitCode.trim() || !Number.isFinite(amountNum) || amountNum <= 0) {
      setFormError('يرجى استكمال اسم الوحدة واسم المشروع وكود الوحدة والمبلغ المدفوع.');
      return;
    }
    setSaving(true);
    try {
      const { property } = await api.createProperty({
        title: title.trim(),
        projectName: projectName.trim(),
        developerName,
        unitCode: unitCode.trim(),
        areaSqm: Number(areaSqm) || 160,
        paidAmount: amountNum,
        contractDate,
        latitude: lat,
        longitude: lng,
        gpsAddress,
        gpsAccuracyMeters: gpsAccuracy,
      });
      onPropertyAdded(property);
      setShowAddModal(false);
      setTitle('');
      setProjectName('');
      setUnitCode('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تعذر حفظ العقار.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-7">
      {/* Header matching Screen 4 */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[#5A7177] mb-0.5">مرحباً، {firstName}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2C33]">
            عقاراتك وطلباتك
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة عقار</span>
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="الملف الشخصي"
            className="w-11 h-11 rounded-2xl bg-[#E1F3F0] hover:bg-[#CFEBE6] text-[#0D4A56] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <User className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Top Row: Deep Teal Summary Banner + Two Quick Action Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Summary Stats Card (Screen 4 Deep Teal Banner) */}
        <div className="lg:col-span-5 rounded-3xl bg-[#0D4A56] text-white p-6 sm:p-7 flex items-center justify-around shadow-sm">
          <button
            type="button"
            onClick={onOpenRequests}
            className="flex-1 text-center py-2 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <p className="text-sm text-[#B7D6DC] mb-2">طلبات نشطة</p>
            <p className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums">
              {toArabicDigits(activeRequestsCount)}
            </p>
          </button>

          <div className="w-px h-16 bg-white/20 mx-3" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onStartAction('resale')}
            className="flex-1 text-center py-2 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <p className="text-sm text-[#B7D6DC] mb-2">معروضة للبيع</p>
            <p className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums">
              {toArabicDigits(forSaleCount)}
            </p>
          </button>
        </div>

        {/* Two Action Cards matching Screen 4 */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onStartAction('return')}
            className="text-right rounded-3xl bg-white hover:bg-[#F9FCFB] border border-[#DFECEA] p-6 flex flex-col justify-between transition-all hover:border-[#0D4A56]/40 cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0D2C33]">إرجاع للمطور</h2>
              <p className="text-sm text-[#5A7177] mt-1">استرد مبلغك وفق شروط العقد</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onStartAction('resale')}
            className="text-right rounded-3xl bg-white hover:bg-[#FFFBF9] border border-[#DFECEA] p-6 flex flex-col justify-between transition-all hover:border-[#FF7843]/50 cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FDECE4] text-[#C24A19] flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
              <Tag className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0D2C33]">إعادة بيع</h2>
              <p className="text-sm text-[#5A7177] mt-1">اعرض وحدتك واستلم العروض</p>
            </div>
          </button>
        </div>
      </div>

      {/* My Properties Section matching Screen 4 */}
      <section aria-labelledby="my-properties-heading">
        <div className="flex items-center justify-between mb-4">
          <h2 id="my-properties-heading" className="font-display text-xl font-bold text-[#0D2C33]">
            عقاراتي ({toArabicDigits(properties.length)})
          </h2>
          {properties.length > 2 && (
            <button
              type="button"
              onClick={() => setShowAllProps((v) => !v)}
              className="text-sm font-bold text-[#0D4A56] underline underline-offset-4 hover:text-[#FF7843] cursor-pointer"
            >
              {showAllProps ? 'عرض أقل' : 'عرض الكل'}
            </button>
          )}
        </div>

        {properties.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DFECEA] p-10 text-center">
            <p className="text-[#5A7177] mb-4">لا توجد عقارات مسجلة في حسابك بعد.</p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-6 py-2.5 rounded-full bg-[#0D4A56] text-white font-semibold cursor-pointer"
            >
              أضف عقارك الأول
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleProps.map((prop) => {
              const st = statusLabel(prop.status);
              const isForSale = prop.status === 'for_sale';
              return (
                <div
                  key={prop.id}
                  className="rounded-3xl bg-white border border-[#DFECEA] p-5 flex flex-col justify-between gap-4 hover:border-[#0D4A56]/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                          isForSale ? 'bg-[#FDECE4] text-[#C24A19]' : 'bg-[#E1F3F0] text-[#0D4A56]'
                        }`}
                      >
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-lg text-[#0D2C33] truncate">
                          {prop.title}
                        </h3>
                        <p className="text-sm text-[#5A7177] truncate">
                          {prop.projectName} · <span className="font-mono">{prop.unitCode}</span>
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 ${st.bg} ${st.color}`}>
                      {st.text}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EDF3F2] text-xs text-[#5A7177]">
                    <button
                      type="button"
                      onClick={() => onOpenGpsMap(prop.id)}
                      className="inline-flex items-center gap-1.5 text-[#0D4A56] hover:text-[#FF7843] font-medium cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate max-w-[210px]">{prop.gpsAddress}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartAction('return', prop.id)}
                        className="px-3 py-1.5 rounded-xl bg-[#F3F7F6] hover:bg-[#E1F3F0] text-[#0D4A56] font-semibold transition-colors cursor-pointer"
                      >
                        إرجاع
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartAction('resale', prop.id)}
                        className="px-3 py-1.5 rounded-xl bg-[#FDECE4]/70 hover:bg-[#FDECE4] text-[#A63D13] font-semibold transition-colors cursor-pointer"
                      >
                        إعادة بيع
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Property Modal with Live GPS Capture */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-prop-title"
        >
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 id="add-prop-title" className="font-display text-xl font-bold text-[#0D2C33]">
                إضافة عقار جديد مع موقع GPS
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full hover:bg-[#F3F7F6] flex items-center justify-center text-[#5A7177] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="mb-4 rounded-2xl bg-[#FDECE4] px-4 py-3 text-sm text-[#9A3A15]">
                {formError}
              </div>
            )}

            <form onSubmit={handleAddProperty} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prop-title" className="block text-sm font-medium text-[#465E64] mb-1">
                    نوع العقار
                  </label>
                  <input
                    id="prop-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثال: شقة ٣ غرف"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6]"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="prop-project" className="block text-sm font-medium text-[#465E64] mb-1">
                    اسم المشروع
                  </label>
                  <input
                    id="prop-project"
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="مثال: ماونتن فيو آي سيتي"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prop-dev" className="block text-sm font-medium text-[#465E64] mb-1">
                    اسم المطور
                  </label>
                  <select
                    id="prop-dev"
                    value={developerName}
                    onChange={(e) => setDeveloperName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6] bg-white"
                  >
                    {DEVELOPER_OPTIONS.map((dev) => (
                      <option key={dev} value={dev}>
                        {dev}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prop-code" className="block text-sm font-medium text-[#465E64] mb-1">
                    رقم الوحدة
                  </label>
                  <input
                    id="prop-code"
                    type="text"
                    dir="ltr"
                    value={unitCode}
                    onChange={(e) => setUnitCode(e.target.value)}
                    placeholder="18-302"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6] text-right font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="prop-paid" className="block text-sm font-medium text-[#465E64] mb-1">
                    المبلغ المدفوع (ج.م)
                  </label>
                  <input
                    id="prop-paid"
                    type="number"
                    min={100000}
                    step={10000}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6] font-mono"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="prop-area" className="block text-sm font-medium text-[#465E64] mb-1">
                    المساحة (م²)
                  </label>
                  <input
                    id="prop-area"
                    type="number"
                    min={40}
                    value={areaSqm}
                    onChange={(e) => setAreaSqm(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6] font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="prop-date" className="block text-sm font-medium text-[#465E64] mb-1">
                    تاريخ التعاقد
                  </label>
                  <input
                    id="prop-date"
                    type="date"
                    value={contractDate}
                    onChange={(e) => setContractDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6]"
                  />
                </div>
              </div>

              {/* GPS Capture Block */}
              <div className="rounded-2xl bg-[#F3F7F6] border border-[#DCE8E6] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#0D2C33] inline-flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[#FF7843]" />
                    إحداثيات GPS للوحدة
                  </span>
                  <button
                    type="button"
                    onClick={handleCaptureGps}
                    disabled={gpsLoading}
                    className="px-3.5 py-1.5 rounded-full bg-[#0D4A56] text-white text-xs font-bold hover:bg-[#093740] cursor-pointer disabled:opacity-60"
                  >
                    {gpsLoading ? 'جاري تحديد GPS...' : 'التقاط موقعي الحالي (GPS)'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    aria-label="اختر منطقة جاهزة"
                    onChange={(e) => {
                      const chosen = EGYPT_DISTRICTS[Number(e.target.value)];
                      if (chosen) {
                        setLat(chosen.lat);
                        setLng(chosen.lng);
                        setGpsAddress(`${chosen.nameAr}، ${chosen.cityAr}`);
                      }
                    }}
                    className="h-10 px-3 rounded-xl border border-[#C8D8D6] bg-white text-xs"
                    defaultValue="1"
                  >
                    {EGYPT_DISTRICTS.map((d, i) => (
                      <option key={d.nameAr} value={i}>
                        {d.nameAr} ({d.cityAr})
                      </option>
                    ))}
                  </select>
                  <div className="h-10 px-3 rounded-xl bg-white border border-[#DCE8E6] flex items-center justify-between text-xs font-mono text-[#0D4A56]" dir="ltr">
                    <span>{lat.toFixed(4)}, {lng.toFixed(4)}</span>
                    {gpsAccuracy != null && <span>±{gpsAccuracy}m</span>}
                  </div>
                </div>
                <p className="text-xs text-[#5A7177]">{gpsAddress}</p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 rounded-full border border-[#C8D8D6] text-[#465E64] font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-7 py-2.5 rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-display font-bold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'جاري الحفظ...' : 'حفظ العقار في قاعدة البيانات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface ActionSelectProps {
  properties: PropertyItem[];
  selectedPropertyId: number;
  selectedAction: 'return' | 'resale';
  onSelectProperty: (id: number) => void;
  onSelectAction: (action: 'return' | 'resale') => void;
  onBack: () => void;
  onContinue: () => void;
}

export const ActionSelectScreen: React.FC<ActionSelectProps> = ({
  properties,
  selectedPropertyId,
  selectedAction,
  onSelectProperty,
  onSelectAction,
  onBack,
  onContinue,
}) => {
  const selectedProp = properties.find((p) => p.id === selectedPropertyId) ?? properties[0];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[#5A7177] hover:text-[#0D4A56] text-sm font-medium mb-3 cursor-pointer min-h-[40px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>الخطوة ١ من ٣</span>
        </button>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2C33]">
          ماذا تريد أن تفعل بعقارك؟
        </h1>
      </div>

      {/* Selected Property Bar matching Screen 5 */}
      {selectedProp && (
        <div className="rounded-3xl bg-white border border-[#DFECEA] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <p className="font-display font-bold text-lg text-[#0D2C33]">{selectedProp.title}</p>
              <p className="text-sm text-[#5A7177]">
                {selectedProp.projectName} · <span className="font-mono">{selectedProp.unitCode}</span> ·{' '}
                {formatEGP(selectedProp.paidAmount)} ج.م
              </p>
            </div>
          </div>

          {properties.length > 1 && (
            <select
              aria-label="تغيير العقار المختار"
              value={selectedProp.id}
              onChange={(e) => onSelectProperty(Number(e.target.value))}
              className="h-10 px-3.5 rounded-xl bg-[#F3F7F6] border border-[#CFE0DD] text-sm font-medium text-[#0D4A56]"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.unitCode})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Choice Cards matching Screen 5 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" role="radiogroup" aria-label="اختر نوع الإجراء">
        <button
          type="button"
          role="radio"
          aria-checked={selectedAction === 'return'}
          onClick={() => onSelectAction('return')}
          className={`text-right rounded-3xl p-6 transition-all cursor-pointer border-2 flex flex-col justify-between gap-5 ${
            selectedAction === 'return'
              ? 'bg-white border-[#0D4A56] shadow-sm'
              : 'bg-white border-[#DFECEA] hover:border-[#B8CECB]'
          }`}
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-12 h-12 rounded-2xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center">
              <RotateCcw className="w-6 h-6" />
            </div>
            <span
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                selectedAction === 'return' ? 'border-[#0D4A56]' : 'border-[#B6C9C6]'
              }`}
            >
              {selectedAction === 'return' && <span className="w-3 h-3 rounded-full bg-[#0D4A56]" />}
            </span>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#0D2C33] mb-1.5">إرجاع للمطور</h2>
            <p className="text-sm text-[#5A7177] leading-relaxed">
              استرداد المبلغ المدفوع وفق شروط العقد، مع متابعة كل مرحلة حتى تسليم العقار.
            </p>
          </div>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={selectedAction === 'resale'}
          onClick={() => onSelectAction('resale')}
          className={`text-right rounded-3xl p-6 transition-all cursor-pointer border-2 flex flex-col justify-between gap-5 ${
            selectedAction === 'resale'
              ? 'bg-white border-[#0D4A56] shadow-sm'
              : 'bg-white border-[#DFECEA] hover:border-[#B8CECB]'
          }`}
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-12 h-12 rounded-2xl bg-[#FDECE4] text-[#C24A19] flex items-center justify-center">
              <Tag className="w-6 h-6" />
            </div>
            <span
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                selectedAction === 'resale' ? 'border-[#0D4A56]' : 'border-[#B6C9C6]'
              }`}
            >
              {selectedAction === 'resale' && <span className="w-3 h-3 rounded-full bg-[#0D4A56]" />}
            </span>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#0D2C33] mb-1.5">إعادة بيع (Resale)</h2>
            <p className="text-sm text-[#5A7177] leading-relaxed">
              اعرض وحدتك للبيع عبر المطور أو السوق المفتوح واستلم العروض من مشترين موثّقين.
            </p>
          </div>
        </button>
      </div>

      <p className="text-sm text-[#5A7177]">يمكنك تغيير المسار قبل تقديم الطلب.</p>

      <div className="pt-2">
        <button
          type="button"
          onClick={onContinue}
          className="w-full sm:w-auto sm:min-w-[260px] min-h-[52px] px-10 rounded-full bg-[#0D4A56] hover:bg-[#093740] text-white font-display font-bold text-lg transition-colors cursor-pointer"
        >
          متابعة
        </button>
      </div>
    </div>
  );
};
