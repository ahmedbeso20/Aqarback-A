import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Compass,
  FileText,
  Info,
  MapPin,
  Upload,
} from 'lucide-react';
import { api } from '../services/api';
import { captureCurrentGpsLocation } from '../services/gps';
import type { PropertyItem, PropertyRequest, ReturnDraft } from '../types';
import {
  DEVELOPER_OPTIONS,
  RETURN_REASONS,
  formatEGP,
  toArabicDigits,
  validateReturnStep1,
  validateReturnStep2,
  validateReturnStep3,
} from '../utils/domain';

interface ReturnWizardProps {
  step: 1 | 2 | 3;
  property: PropertyItem;
  draft: ReturnDraft;
  onChangeDraft: (next: ReturnDraft) => void;
  onGoStep: (step: 1 | 2 | 3) => void;
  onBackToAction: () => void;
  onSubmitted: (req: PropertyRequest) => void;
}

export const ReturnWizardScreens: React.FC<ReturnWizardProps> = ({
  step,
  property,
  draft,
  onChangeDraft,
  onGoStep,
  onBackToAction,
  onSubmitted,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const contractInputRef = useRef<HTMLInputElement>(null);
  const receiptsInputRef = useRef<HTMLInputElement>(null);
  const idInputRef = useRef<HTMLInputElement>(null);

  const uploadedDocsCount = Object.values(draft.documents).filter((d) => d.uploaded).length;

  function handleNextFromStep1() {
    const err = validateReturnStep1(draft);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    onGoStep(2);
  }

  function handleNextFromStep2() {
    const err = validateReturnStep2(draft);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    onGoStep(3);
  }

  async function handleCaptureGps() {
    setError(null);
    setGpsLoading(true);
    try {
      const fix = await captureCurrentGpsLocation();
      onChangeDraft({
        ...draft,
        latitude: fix.latitude,
        longitude: fix.longitude,
        gpsAddress: fix.address,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديد موقع GPS.');
    } finally {
      setGpsLoading(false);
    }
  }

  function attachFile(
    docKey: keyof ReturnDraft['documents'],
    file?: File | null,
    defaultName?: string
  ) {
    const fileName = file ? file.name : defaultName || `${docKey}.pdf`;
    const fileSizeKb = file ? Math.max(12, Math.round(file.size / 1024)) : 340;
    onChangeDraft({
      ...draft,
      documents: {
        ...draft.documents,
        [docKey]: { uploaded: true, fileName, fileSizeKb },
      },
    });
    setError(null);
  }

  async function handleFinalSubmit() {
    const err = validateReturnStep3(draft);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const documents = Object.entries(draft.documents)
        .filter(([, meta]) => meta.uploaded)
        .map(([docType, meta]) => ({
          docType,
          fileName: meta.fileName,
          fileSizeKb: meta.fileSizeKb,
        }));

      const { request } = await api.createReturnRequest({
        propertyId: property.id,
        developerName: draft.developerName,
        paidAmount: draft.paidAmount,
        contractDate: draft.contractDate,
        returnReason: draft.returnReason,
        notes: draft.notes,
        latitude: draft.latitude,
        longitude: draft.longitude,
        documents,
      });
      onSubmitted(request);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تقديم طلب الإرجاع.');
    } finally {
      setSubmitting(false);
    }
  }

  const stepHeading =
    step === 1 ? 'بيانات الطلب' : step === 2 ? 'أرفق مستنداتك' : 'راجع طلبك';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Bar */}
      <div>
        <button
          type="button"
          onClick={() => (step === 1 ? onBackToAction() : onGoStep((step - 1) as 1 | 2))}
          className="inline-flex items-center gap-2 text-[#5A7177] hover:text-[#0D4A56] text-sm font-medium mb-2 cursor-pointer min-h-[40px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>طلب إرجاع</span>
        </button>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2C33]">
          {stepHeading}
        </h1>
      </div>

      {/* 3-Step Stepper matching Screens 6, 7, 8 */}
      <nav aria-label="مراحل طلب الإرجاع" className="flex items-center justify-between gap-2 py-2">
        {[
          { num: 1 as const, label: 'البيانات' },
          { num: 2 as const, label: 'المستندات' },
          { num: 3 as const, label: 'المراجعة' },
        ].map((item, idx) => {
          const isCompleted = step > item.num;
          const isActive = step === item.num;
          return (
            <React.Fragment key={item.num}>
              <button
                type="button"
                onClick={() => {
                  if (item.num < step) onGoStep(item.num);
                }}
                disabled={item.num > step}
                className="flex flex-col items-center gap-1.5 cursor-pointer disabled:cursor-default shrink-0"
              >
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm transition-colors ${
                    isCompleted
                      ? 'bg-[#0D4A56] text-white'
                      : isActive
                        ? 'bg-[#FF7843] text-[#0D2C33]'
                        : 'bg-[#DCE4E3] text-[#5A7177]'
                  }`}
                >
                  {isCompleted ? <Check className="w-5 h-5" strokeWidth={3} /> : toArabicDigits(item.num)}
                </span>
                <span
                  className={`text-xs font-bold ${
                    isActive ? 'text-[#0D2C33]' : isCompleted ? 'text-[#0D4A56]' : 'text-[#738A8F]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
              {idx < 2 && (
                <div
                  className={`h-1 flex-1 rounded-full -mt-5 ${
                    step > item.num ? 'bg-[#0D4A56]' : 'bg-[#D6E1DF]'
                  }`}
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}
      </nav>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDECE4] border border-[#F5C5B0] px-4 py-3 text-sm text-[#9A3A15] font-medium"
        >
          {error}
        </div>
      )}

      {/* SCREEN 6: STEP 1 DETAILS */}
      {step === 1 && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-white border border-[#DFECEA] p-6 space-y-5">
            <div>
              <span className="block text-sm font-medium text-[#5A7177] mb-2">العقار</span>
              <div className="h-13 px-4 rounded-2xl bg-[#F6FAFA] border border-[#DCE8E6] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </span>
                  <span className="font-display font-bold text-[#0D2C33]">{property.title}</span>
                </div>
                <span className="font-mono text-sm text-[#5A7177]">{property.unitCode}</span>
              </div>
            </div>

            <div>
              <label htmlFor="return-dev" className="block text-sm font-medium text-[#5A7177] mb-2">
                اسم المطور
              </label>
              <select
                id="return-dev"
                value={draft.developerName}
                onChange={(e) => onChangeDraft({ ...draft, developerName: e.target.value })}
                className="w-full h-13 px-4 rounded-2xl bg-white border border-[#C8D8D6] text-[#0D2C33] font-medium"
              >
                {DEVELOPER_OPTIONS.map((dev) => (
                  <option key={dev} value={dev}>
                    {dev}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="return-paid" className="block text-sm font-medium text-[#5A7177] mb-2">
                  المبلغ المدفوع (ج.م)
                </label>
                <input
                  id="return-paid"
                  type="number"
                  min={10000}
                  step={10000}
                  value={draft.paidAmount}
                  onChange={(e) => onChangeDraft({ ...draft, paidAmount: Number(e.target.value) })}
                  className="w-full h-13 px-4 rounded-2xl bg-white border border-[#C8D8D6] text-[#0D2C33] font-mono tabular-nums text-lg"
                />
              </div>

              <div>
                <label htmlFor="return-date" className="block text-sm font-medium text-[#5A7177] mb-2">
                  تاريخ التعاقد
                </label>
                <div className="relative">
                  <Calendar className="w-5 h-5 text-[#6D858B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="return-date"
                    type="date"
                    value={draft.contractDate}
                    onChange={(e) => onChangeDraft({ ...draft, contractDate: e.target.value })}
                    className="w-full h-13 pr-12 pl-4 rounded-2xl bg-white border border-[#C8D8D6] text-[#0D2C33]"
                  />
                </div>
              </div>
            </div>

            {/* GPS Verification Strip */}
            <div className="rounded-2xl bg-[#F4F9F8] border border-[#D8E7E4] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0D2C33] truncate">{draft.gpsAddress}</p>
                  <p className="text-xs font-mono text-[#5A7177]" dir="ltr">
                    GPS: {(draft.latitude ?? property.latitude).toFixed(5)}, {(draft.longitude ?? property.longitude).toFixed(5)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCaptureGps}
                disabled={gpsLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#BFD4D1] hover:border-[#0D4A56] text-xs font-bold text-[#0D4A56] cursor-pointer disabled:opacity-60"
              >
                <Compass className="w-3.5 h-3.5 text-[#FF7843]" />
                <span>{gpsLoading ? 'جاري التحديد...' : 'تحديث عبر GPS'}</span>
              </button>
            </div>
          </div>

          {/* Mint Info Box matching Screen 6 */}
          <div className="rounded-2xl bg-[#E1F3F0] px-5 py-4 flex items-center gap-3 text-sm text-[#0D4A56]">
            <Info className="w-5 h-5 shrink-0" />
            <span>سنحتاج في الخطوة التالية إلى سبب الإرجاع والمستندات المطلوبة.</span>
          </div>

          <button
            type="button"
            onClick={handleNextFromStep1}
            className="w-full min-h-[52px] rounded-full bg-[#0D4A56] hover:bg-[#093740] text-white font-display font-bold text-lg transition-colors cursor-pointer"
          >
            التالي
          </button>
        </div>
      )}

      {/* SCREEN 7: STEP 2 DOCUMENTS */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-white border border-[#DFECEA] p-6">
            <label htmlFor="return-reason" className="block text-sm font-medium text-[#5A7177] mb-2">
              سبب الإرجاع
            </label>
            <select
              id="return-reason"
              value={draft.returnReason}
              onChange={(e) => onChangeDraft({ ...draft, returnReason: e.target.value })}
              className="w-full h-13 px-4 rounded-2xl bg-white border border-[#C8D8D6] text-[#0D2C33] font-medium"
            >
              {RETURN_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>
          </div>

          {/* Document Upload Rows matching Screen 7 */}
          <div className="rounded-3xl bg-white border border-[#DFECEA] p-6 space-y-4">
            {[
              {
                key: 'sale_contract' as const,
                label: 'عقد البيع',
                defaultFile: `عقد_البيع_${property.unitCode}.pdf`,
                inputRef: contractInputRef,
              },
              {
                key: 'payment_receipts' as const,
                label: 'إيصالات الدفع',
                defaultFile: `إيصالات_الدفع_${property.unitCode}.pdf`,
                inputRef: receiptsInputRef,
              },
              {
                key: 'national_id' as const,
                label: 'صورة الهوية',
                defaultFile: 'صورة_الهوية_الوطنية.jpg',
                inputRef: idInputRef,
              },
            ].map((doc) => {
              const state = draft.documents[doc.key];
              return (
                <div
                  key={doc.key}
                  className="flex flex-wrap items-center justify-between gap-3 py-2 border-b last:border-b-0 border-[#EDF3F2]"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                        state.uploaded ? 'bg-[#E1F3F0] text-[#0D4A56]' : 'bg-[#FDECE4] text-[#C24A19]'
                      }`}
                    >
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-display font-bold text-[#0D2C33]">{doc.label}</p>
                      <p className="text-xs text-[#5A7177]">
                        {state.uploaded ? `${state.fileName} (${toArabicDigits(state.fileSizeKb)} ك.ب)` : 'PDF أو صورة واضحة'}
                      </p>
                    </div>
                  </div>

                  <input
                    ref={doc.inputRef}
                    type="file"
                    accept=".pdf,image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) attachFile(doc.key, file);
                    }}
                  />

                  <div className="flex items-center gap-2">
                    {state.uploaded ? (
                      <>
                        <span className="px-4 py-2 rounded-full bg-[#E1F3F0] text-[#0D4A56] text-xs font-bold">
                          تم الرفع
                        </span>
                        <button
                          type="button"
                          onClick={() => doc.inputRef.current?.click()}
                          className="text-xs text-[#5A7177] hover:text-[#0D4A56] underline cursor-pointer px-1"
                        >
                          تغيير
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => attachFile(doc.key, null, doc.defaultFile)}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-5 rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-display font-bold text-sm transition-colors cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          <span>رفع</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => doc.inputRef.current?.click()}
                          className="text-xs text-[#5A7177] hover:text-[#0D4A56] underline cursor-pointer px-1"
                        >
                          من الجهاز
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Notes to Developer */}
          <div className="rounded-3xl bg-white border border-[#DFECEA] p-6">
            <label htmlFor="return-notes" className="block text-sm font-medium text-[#5A7177] mb-2">
              ملاحظات للمطور
            </label>
            <textarea
              id="return-notes"
              rows={3}
              value={draft.notes}
              onChange={(e) => onChangeDraft({ ...draft, notes: e.target.value })}
              placeholder="اكتب ملاحظتك"
              className="w-full p-4 rounded-2xl bg-white border border-[#C8D8D6] text-[#0D2C33] placeholder:text-[#96AAAC]"
            />
          </div>

          <button
            type="button"
            onClick={handleNextFromStep2}
            className="w-full min-h-[52px] rounded-full bg-[#0D4A56] hover:bg-[#093740] text-white font-display font-bold text-lg transition-colors cursor-pointer"
          >
            التالي
          </button>
        </div>
      )}

      {/* SCREEN 8: STEP 3 REVIEW & SUBMIT */}
      {step === 3 && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-white border border-[#DFECEA] p-6 divide-y divide-[#EDF3F2]">
            <div className="flex items-center justify-between py-3.5 first:pt-0">
              <span className="text-sm text-[#5A7177]">نوع الطلب</span>
              <span className="px-3.5 py-1 rounded-full bg-[#E1F3F0] text-[#0D4A56] text-xs font-bold">
                إرجاع للمطور
              </span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm text-[#5A7177]">العقار</span>
              <span className="font-display font-bold text-[#0D2C33]">
                {property.title} · {property.unitCode}
              </span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm text-[#5A7177]">اسم المطور</span>
              <span className="font-bold text-[#0D2C33]">{draft.developerName}</span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm text-[#5A7177]">سبب الإرجاع</span>
              <span className="font-bold text-[#0D2C33]">{draft.returnReason}</span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm text-[#5A7177]">المبلغ المدفوع</span>
              <span className="font-display font-bold text-[#0D2C33] tabular-nums">
                {formatEGP(draft.paidAmount)} ج.م
              </span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm text-[#5A7177]">موقع GPS الموثق</span>
              <span className="text-sm font-medium text-[#0D4A56]">{draft.gpsAddress}</span>
            </div>
            <div className="flex items-center justify-between py-3.5 last:pb-0">
              <span className="text-sm text-[#5A7177]">المستندات</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-[#0D4A56]">
                <Check className="w-4 h-4" strokeWidth={3} />
                {toArabicDigits(uploadedDocsCount)} مرفقة
              </span>
            </div>
          </div>

          {/* Peach Info Callout matching Screen 8 */}
          <div className="rounded-2xl bg-[#FDECE4] px-5 py-4 flex items-center gap-3 text-sm text-[#9A3A15]">
            <Info className="w-5 h-5 shrink-0" />
            <span>سيراجع المطور طلبك خلال ٥ أيام عمل، وسنُخطرك بكل تحديث.</span>
          </div>

          <label className="flex items-center gap-3 cursor-pointer select-none py-1">
            <input
              type="checkbox"
              checked={draft.declarationAccepted}
              onChange={(e) => onChangeDraft({ ...draft, declarationAccepted: e.target.checked })}
              className="sr-only"
            />
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                draft.declarationAccepted ? 'bg-[#0D4A56] text-white' : 'bg-white border-2 border-[#B9CCCA]'
              }`}
            >
              {draft.declarationAccepted && <Check className="w-4 h-4" strokeWidth={3} />}
            </span>
            <span className="text-sm text-[#465E64]">أقرّ بأن البيانات والمستندات المرفقة صحيحة.</span>
          </label>

          <button
            type="button"
            onClick={handleFinalSubmit}
            disabled={submitting}
            className="w-full min-h-[52px] rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-display font-bold text-lg transition-colors cursor-pointer disabled:opacity-60 shadow-md shadow-[#FF7843]/20"
          >
            {submitting ? 'جاري إرسال الطلب وحفظه...' : 'تقديم الطلب'}
          </button>
        </div>
      )}
    </div>
  );
};
