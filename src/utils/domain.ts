import type { PropertyRequest, RequestTimelineStep, ReturnDraft } from '../types';

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export function formatEGP(amount: number, arabicDigits = true): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = safe.toLocaleString('en-US').replace(/,/g, '٬');
  return arabicDigits ? toArabicDigits(formatted) : safe.toLocaleString('en-US');
}

export function formatMillionsShort(amount: number): string {
  const millions = (amount / 1_000_000).toFixed(1).replace('.', '٫');
  return `${toArabicDigits(millions)} م`;
}

export function isValidCoordinates(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  if (!isValidCoordinates(lat1, lng1) || !isValidCoordinates(lat2, lng2)) {
    return 0;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export interface DistrictAnchor {
  nameAr: string;
  cityAr: string;
  lat: number;
  lng: number;
}

export const EGYPT_DISTRICTS: DistrictAnchor[] = [
  { nameAr: 'الشيخ زايد - بالم هيلز', cityAr: 'الجيزة', lat: 30.0444, lng: 30.9821 },
  { nameAr: 'التجمع الخامس - القاهرة الجديدة', cityAr: 'القاهرة', lat: 30.0074, lng: 31.4913 },
  { nameAr: 'مدينتي - شرق القاهرة', cityAr: 'القاهرة', lat: 30.0956, lng: 31.6408 },
  { nameAr: 'العاصمة الإدارية الجديدة - R7', cityAr: 'القاهرة', lat: 30.0131, lng: 31.7346 },
  { nameAr: 'مدينة ٦ أكتوبر', cityAr: 'الجيزة', lat: 29.9602, lng: 30.9271 },
  { nameAr: 'المعادي - كورنيش النيل', cityAr: 'القاهرة', lat: 29.9602, lng: 31.2569 },
  { nameAr: 'الساحل الشمالي - سيدي عبد الرحمن', cityAr: 'مطروح', lat: 30.9718, lng: 28.7324 },
  { nameAr: 'وسط القاهرة', cityAr: 'القاهرة', lat: 30.0444, lng: 31.2357 },
];

export function nearestEgyptDistrict(lat: number, lng: number): string {
  if (!isValidCoordinates(lat, lng)) {
    return 'إحداثيات غير صالحة';
  }
  let closest = EGYPT_DISTRICTS[0];
  let bestDist = Infinity;
  for (const anchor of EGYPT_DISTRICTS) {
    const dist = haversineDistanceKm(lat, lng, anchor.lat, anchor.lng);
    if (dist < bestDist) {
      bestDist = dist;
      closest = anchor;
    }
  }
  if (bestDist <= 65) {
    return `${closest.nameAr}، ${closest.cityAr}`;
  }
  return `موقع GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
}

export function clampResalePrice(price: number, min = 2_200_000, max = 2_600_000): number {
  if (!Number.isFinite(price)) return min;
  return Math.min(max, Math.max(min, Math.round(price / 10_000) * 10_000));
}

export function validateReturnStep1(draft: Pick<ReturnDraft, 'developerName' | 'paidAmount' | 'contractDate'>): string | null {
  if (!draft.developerName.trim()) {
    return 'يرجى اختيار اسم المطور العقاري.';
  }
  if (!Number.isFinite(draft.paidAmount) || draft.paidAmount <= 0) {
    return 'يرجى إدخال المبلغ المدفوع بشكل صحيح.';
  }
  if (!draft.contractDate.trim()) {
    return 'يرجى تحديد تاريخ التعاقد.';
  }
  return null;
}

export function validateReturnStep2(draft: Pick<ReturnDraft, 'returnReason' | 'documents'>): string | null {
  if (!draft.returnReason.trim()) {
    return 'يرجى اختيار سبب الإرجاع.';
  }
  const uploadedCount = Object.values(draft.documents).filter((d) => d.uploaded).length;
  if (uploadedCount === 0) {
    return 'يرجى إرفاق مستند واحد على الأقل (مثل عقد البيع).';
  }
  return null;
}

export function validateReturnStep3(draft: Pick<ReturnDraft, 'declarationAccepted'>): string | null {
  if (!draft.declarationAccepted) {
    return 'يرجى الإقرار بصحة البيانات والمستندات قبل تقديم الطلب.';
  }
  return null;
}

export function filterRequests(
  requests: PropertyRequest[],
  tab: 'all' | 'active' | 'completed',
  searchQuery = ''
): PropertyRequest[] {
  const q = searchQuery.trim().toLowerCase();
  return requests.filter((req) => {
    if (tab === 'active' && req.status === 'completed') return false;
    if (tab === 'completed' && req.status !== 'completed') return false;
    if (!q) return true;
    return (
      req.code.toLowerCase().includes(q) ||
      req.propertyTitle.toLowerCase().includes(q) ||
      req.developerName.toLowerCase().includes(q)
    );
  });
}

export function buildTimelineSteps(
  requestType: 'return' | 'resale',
  currentStep: number,
  createdDateLabel: string
): RequestTimelineStep[] {
  const returnSteps = [
    { title: 'تم تقديم الطلب', doneSub: createdDateLabel, pendingSub: 'قيد التسجيل' },
    { title: 'مراجعة المستندات', doneSub: 'تمت المطابقة والتحقق', pendingSub: 'بانتظار المراجعة' },
    { title: 'موافقة المطور', doneSub: 'تمت موافقة المطور', pendingSub: 'قيد المراجعة الآن' },
    { title: 'تسوية المبلغ', doneSub: 'تم تحويل المستحقات', pendingSub: 'بعد الموافقة' },
    { title: 'تسليم العقار', doneSub: 'تم إغلاق الملف بنجاح', pendingSub: 'المرحلة الأخيرة' },
  ];

  const resaleSteps = [
    { title: 'نشر إعلان الوحدة', doneSub: createdDateLabel, pendingSub: 'قيد التجهيز' },
    { title: 'استقبال عروض المشترين', doneSub: 'تم التحقق من العروض', pendingSub: 'جاري استقبال العروض' },
    { title: 'اختيار المشتري والموافقة', doneSub: 'تم قبول العرض', pendingSub: 'بانتظار قبول عرض' },
    { title: 'التنازل وتوثيق العقد', doneSub: 'تم التوثيق لدى المطور', pendingSub: 'بعد الاتفاق' },
    { title: 'استلام المبلغ ونقل الملكية', doneSub: 'تم البيع بنجاح', pendingSub: 'المرحلة الأخيرة' },
  ];

  const template = requestType === 'return' ? returnSteps : resaleSteps;

  return template.map((item, idx) => {
    const stepNum = idx + 1;
    if (currentStep > stepNum || (currentStep === 5 && stepNum === 5)) {
      return {
        stepNumber: stepNum,
        title: item.title,
        subtitle: item.doneSub,
        status: 'completed',
      };
    }
    if (currentStep === stepNum) {
      return {
        stepNumber: stepNum,
        title: item.title,
        subtitle: item.pendingSub,
        status: 'current',
      };
    }
    return {
      stepNumber: stepNum,
      title: item.title,
      subtitle: item.pendingSub,
      status: 'pending',
    };
  });
}

export const DEVELOPER_OPTIONS = [
  'بالم هيلز للتعمير',
  'مجموعة طلعت مصطفى',
  'إعمار مصر',
  'سوديك (SODIC)',
  'ماونتن فيو',
  'أورا للتطوير العقاري',
  'مصر إيطاليا العقارية',
];

export const RETURN_REASONS = [
  'تأخر التسليم',
  'مخالفة المواصفات التعاقدية',
  'تعديل المخطط العام للمشروع',
  'ظروف مالية واستثمارية',
  'عدم اكتمال المرافق والخدمات',
];
