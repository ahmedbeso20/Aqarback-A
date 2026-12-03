import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  FastForward,
  HelpCircle,
  MapPin,
  RotateCcw,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { PropertyRequest } from '../types';
import { filterRequests, formatEGP, toArabicDigits } from '../utils/domain';

interface RequestsListProps {
  requests: PropertyRequest[];
  onSelectRequest: (requestId: number) => void;
  onStartNewReturn: () => void;
}

export const RequestsListScreen: React.FC<RequestsListProps> = ({
  requests,
  onSelectRequest,
  onStartNewReturn,
}) => {
  const [tab, setTab] = useState<'all' | 'active' | 'completed'>('all');
  const [search, setSearch] = useState('');

  const counts = useMemo(
    () => ({
      all: requests.length,
      active: requests.filter((r) => r.status !== 'completed').length,
      completed: requests.filter((r) => r.status === 'completed').length,
    }),
    [requests]
  );

  const filtered = useMemo(() => filterRequests(requests, tab, search), [requests, tab, search]);

  function getStatusPill(req: PropertyRequest) {
    if (req.status === 'completed') {
      return { text: 'مكتمل', cls: 'bg-[#E5ECEB] text-[#465E64]' };
    }
    if (req.requestType === 'resale') {
      const cnt = req.offersCount || 2;
      return {
        text: `${toArabicDigits(cnt)} ${cnt === 2 ? 'عرضان' : 'عروض'}`,
        cls: 'bg-[#FDECE4] text-[#B5471A]',
      };
    }
    return { text: 'قيد المراجعة', cls: 'bg-[#E1F3F0] text-[#0D4A56]' };
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2C33]">طلباتي</h1>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6D858B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="ابحث في طلباتي"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث برقم الطلب أو العقار..."
            className="w-full h-11 pr-10 pl-4 rounded-full bg-white border border-[#D4E2DF] text-sm text-[#0D2C33] placeholder:text-[#8CA2A6]"
          />
        </div>
      </div>

      {/* Segmented Filter Bar matching Screen 10 */}
      <div
        className="grid grid-cols-3 p-1.5 rounded-full bg-[#E5EEEC] max-w-xl"
        role="tablist"
        aria-label="تصفية الطلبات"
      >
        {[
          { id: 'all' as const, label: `الكل (${toArabicDigits(counts.all)})` },
          { id: 'active' as const, label: `نشطة (${toArabicDigits(counts.active)})` },
          { id: 'completed' as const, label: `مكتملة (${toArabicDigits(counts.completed)})` },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`min-h-[42px] rounded-full text-sm font-display font-bold transition-all cursor-pointer whitespace-nowrap ${
                active ? 'bg-white text-[#0D4A56] shadow-xs' : 'text-[#5A7177] hover:text-[#0D2C33]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Request Cards matching Screen 10 */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#DFECEA] p-10 text-center space-y-3">
          <p className="text-[#5A7177]">لا توجد طلبات مطابقة للتصفية الحالية.</p>
          <button
            type="button"
            onClick={onStartNewReturn}
            className="px-6 py-2.5 rounded-full bg-[#0D4A56] text-white font-bold text-sm cursor-pointer"
          >
            تقديم طلب جديد
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((req) => {
            const pill = getStatusPill(req);
            const isResale = req.requestType === 'resale';
            const progressPct = Math.min(100, Math.round((req.currentStep / req.totalSteps) * 100));

            return (
              <button
                key={req.id}
                type="button"
                onClick={() => onSelectRequest(req.id)}
                className="text-right rounded-3xl bg-white hover:bg-[#FAFDFC] border border-[#DFECEA] hover:border-[#0D4A56]/40 p-5 sm:p-6 space-y-4 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#5A7177]" dir="ltr">
                    {req.code}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap ${pill.cls}`}>
                    {pill.text}
                  </span>
                </div>

                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                      isResale ? 'bg-[#FDECE4] text-[#C24A19]' : 'bg-[#E1F3F0] text-[#0D4A56]'
                    }`}
                  >
                    {isResale ? <Tag className="w-5 h-5" /> : <RotateCcw className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-lg text-[#0D2C33] truncate">
                      {req.propertyTitle}
                    </h2>
                    <p className="text-sm text-[#5A7177] truncate">
                      {isResale ? 'إعادة بيع' : 'إرجاع للمطور'} ·{' '}
                      {req.status === 'completed'
                        ? req.createdAt
                        : `الخطوة ${toArabicDigits(req.currentStep)} من ${toArabicDigits(req.totalSteps)}`}
                    </p>
                  </div>
                </div>

                {/* Progress Bar matching Screen 10 */}
                <div className="w-full h-2 rounded-full bg-[#E5EEEC] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#FF7843] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface TrackRequestProps {
  request: PropertyRequest;
  onBack: () => void;
  onRequestUpdated: (updated: PropertyRequest) => void;
  onOpenGpsMap: (propertyId: number) => void;
}

export const TrackRequestScreen: React.FC<TrackRequestProps> = ({
  request,
  onBack,
  onRequestUpdated,
  onOpenGpsMap,
}) => {
  const [advancing, setAdvancing] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [subject, setSubject] = useState(`استفسار حول الطلب ${request.code}`);
  const [message, setMessage] = useState('');
  const [supportSent, setSupportSent] = useState(false);
  const [supportSending, setSupportSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const payoutAmount = request.requestType === 'resale' ? request.askingPrice || request.paidAmount : request.paidAmount;

  async function handleAdvanceStage() {
    setError(null);
    setAdvancing(true);
    try {
      const { request: updated } = await api.advanceRequestStep(request.id);
      onRequestUpdated(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تحديث المرحلة.');
    } finally {
      setAdvancing(false);
    }
  }

  async function handleSendSupport(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSupportSending(true);
    setError(null);
    try {
      await api.createSupportTicket({
        requestCode: request.code,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSupportSent(true);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال رسالة الدعم.');
    } finally {
      setSupportSending(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header matching Screen 11 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-[#5A7177] hover:text-[#0D4A56] text-sm font-medium mb-2 cursor-pointer min-h-[40px]"
          >
            <ArrowRight className="w-4 h-4" />
            <span>طلباتي</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2C33]">
            تتبع الطلب
          </h1>
        </div>

        <span
          className="px-4 py-1.5 rounded-full bg-[#E1F3F0] text-[#0D4A56] font-mono text-sm font-bold"
          dir="ltr"
        >
          {request.code}
        </span>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl bg-[#FDECE4] px-4 py-3 text-sm text-[#9A3A15]">
          {error}
        </div>
      )}

      {/* 5-Step Vertical Timeline Card matching Screen 11 */}
      <div className="rounded-3xl bg-white border border-[#DFECEA] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-[#EDF3F2]">
          <div>
            <p className="font-display font-bold text-lg text-[#0D2C33]">
              {request.propertyTitle} · {request.developerName}
            </p>
            {request.gpsAddress && (
              <button
                type="button"
                onClick={() => onOpenGpsMap(request.propertyId)}
                className="inline-flex items-center gap-1.5 text-xs text-[#0D4A56] hover:text-[#FF7843] mt-1 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{request.gpsAddress}</span>
              </button>
            )}
          </div>

          {request.currentStep < 5 && (
            <button
              type="button"
              onClick={handleAdvanceStage}
              disabled={advancing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F3F7F6] hover:bg-[#E1F3F0] text-[#0D4A56] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <FastForward className="w-3.5 h-3.5 text-[#FF7843]" />
              <span>{advancing ? 'جاري التحديث...' : 'تحديث للمرحلة التالية'}</span>
            </button>
          )}
        </div>

        <ol className="space-y-0">
          {request.timeline.map((step, idx) => {
            const isLast = idx === request.timeline.length - 1;
            const isCompleted = step.status === 'completed';
            const isCurrent = step.status === 'current';

            return (
              <li key={step.stepNumber} className="flex items-start gap-4">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all ${
                      isCompleted
                        ? 'bg-[#0D4A56] text-white'
                        : isCurrent
                          ? 'bg-[#FF7843] text-white ring-8 ring-[#FF7843]/20'
                          : 'bg-[#DCE4E3] text-[#7B9196]'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-5 h-5" strokeWidth={3} />
                    ) : (
                      <span className="font-display font-bold text-sm">{toArabicDigits(step.stepNumber)}</span>
                    )}
                  </div>
                  {!isLast && (
                    <div
                      className={`w-1 h-12 rounded-full my-1 ${
                        isCompleted ? 'bg-[#0D4A56]' : 'bg-[#DCE4E3]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="pt-1 pb-6">
                  <h2
                    className={`font-display text-lg font-bold ${
                      isCompleted || isCurrent ? 'text-[#0D2C33]' : 'text-[#5A7177]'
                    }`}
                  >
                    {step.title}
                  </h2>
                  <p className="text-sm text-[#5A7177] mt-0.5">{step.subtitle}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Deep Teal Payout Banner matching Screen 11 */}
      <div className="rounded-3xl bg-[#0D4A56] text-white p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[#B7D6DC] mb-1">المبلغ المستحق بعد الموافقة</p>
          <p className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums">
            {formatEGP(payoutAmount)} ج.م
          </p>
        </div>
        <div className="text-left text-xs text-[#A9CAD0] space-y-1">
          <p>عدد المستندات: {toArabicDigits(request.documentsCount)}</p>
          <p>تاريخ التقديم: {request.createdAt}</p>
        </div>
      </div>

      {/* Contact Support Outlined Button matching Screen 11 */}
      <button
        type="button"
        onClick={() => {
          setShowSupport(true);
          setSupportSent(false);
        }}
        className="w-full min-h-[52px] rounded-full bg-white hover:bg-[#E1F3F0]/50 border border-[#C4D6D4] text-[#0D4A56] font-display font-bold text-base flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
      >
        <HelpCircle className="w-5 h-5" />
        <span>تواصل مع الدعم</span>
      </button>

      {/* Support Modal */}
      {showSupport && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-modal-title"
        >
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 id="support-modal-title" className="font-display text-xl font-bold text-[#0D2C33]">
                تواصل مع الدعم الفني
              </h2>
              <button
                type="button"
                onClick={() => setShowSupport(false)}
                aria-label="إغلاق نافذة الدعم"
                className="w-9 h-9 rounded-full hover:bg-[#F3F7F6] flex items-center justify-center text-[#5A7177] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {supportSent ? (
              <div className="rounded-2xl bg-[#E1F3F0] p-5 text-center space-y-3">
                <p className="font-display font-bold text-[#0D4A56]">تم استلام تذكرة الدعم بنجاح!</p>
                <p className="text-sm text-[#39555B]">
                  سيتواصل معك فريق Aqar-Back خلال ٢٤ ساعة بخصوص الطلب {request.code}.
                </p>
                <button
                  type="button"
                  onClick={() => setShowSupport(false)}
                  className="px-6 py-2 rounded-full bg-[#0D4A56] text-white text-sm font-bold cursor-pointer"
                >
                  حسناً
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendSupport} className="space-y-4">
                <div>
                  <label htmlFor="sup-subj" className="block text-sm font-medium text-[#465E64] mb-1">
                    الموضوع
                  </label>
                  <input
                    id="sup-subj"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6]"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="sup-msg" className="block text-sm font-medium text-[#465E64] mb-1">
                    رسالتك
                  </label>
                  <textarea
                    id="sup-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="اشرح استفسارك حول حالة الطلب أو التسوية المالية..."
                    className="w-full p-3.5 rounded-xl border border-[#C8D8D6]"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSupport(false)}
                    className="px-5 py-2.5 rounded-full border border-[#C8D8D6] text-sm font-semibold text-[#5A7177] cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={supportSending}
                    className="px-6 py-2.5 rounded-full bg-[#FF7843] text-[#0D2C33] font-display font-bold text-sm cursor-pointer disabled:opacity-60"
                  >
                    {supportSending ? 'جاري الإرسال...' : 'إرسال للدعم'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
