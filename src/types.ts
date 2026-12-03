export type ScreenId =
  | 'welcome'
  | 'register'
  | 'login'
  | 'home'
  | 'action-select'
  | 'return-step-1'
  | 'return-step-2'
  | 'return-step-3'
  | 'resale'
  | 'requests'
  | 'request-detail'
  | 'gps-map'
  | 'account'
  | 'flutter-export';

export interface UserProfile {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  verified: boolean;
  notificationsEnabled: boolean;
  language: 'ar' | 'en';
  createdAt: string;
}

export interface PropertyItem {
  id: number;
  userId: number;
  title: string;
  projectName: string;
  developerName: string;
  unitCode: string;
  areaSqm: number;
  paidAmount: number;
  contractDate: string;
  status: 'owned' | 'returning' | 'for_sale' | 'returned' | 'sold';
  latitude: number;
  longitude: number;
  gpsAddress: string;
  gpsAccuracyMeters?: number | null;
  createdAt: string;
}

export interface RequestDocument {
  id: number;
  requestId: number;
  docType: 'sale_contract' | 'payment_receipts' | 'national_id';
  fileName: string;
  fileSizeKb: number;
  uploadedAt: string;
}

export interface RequestTimelineStep {
  stepNumber: number;
  title: string;
  subtitle: string;
  status: 'completed' | 'current' | 'pending';
}

export interface PropertyRequest {
  id: number;
  code: string;
  userId: number;
  propertyId: number;
  propertyTitle: string;
  propertyUnitCode: string;
  developerName: string;
  requestType: 'return' | 'resale';
  status: 'in_review' | 'offers_received' | 'completed';
  currentStep: number;
  totalSteps: number;
  paidAmount: number;
  askingPrice?: number | null;
  resaleChannel?: 'developer' | 'open_market' | null;
  returnReason?: string | null;
  notes?: string | null;
  contractDate?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  gpsAddress?: string | null;
  documentsCount: number;
  offersCount: number;
  createdAt: string;
  updatedAt: string;
  timeline: RequestTimelineStep[];
  documents?: RequestDocument[];
}

export interface ResaleOffer {
  id: number;
  propertyId: number;
  requestId?: number | null;
  buyerInitial: string;
  buyerName: string;
  verifiedBuyer: boolean;
  offerAmount: number;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface SupportTicket {
  id: number;
  userId: number;
  requestCode?: string | null;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface FlutterFileEntry {
  path: string;
  category: 'config' | 'core' | 'services' | 'screens' | 'models';
  sizeBytes: number;
  content: string;
}

export interface ReturnDraft {
  propertyId: number;
  developerName: string;
  paidAmount: number;
  contractDate: string;
  returnReason: string;
  notes: string;
  latitude: number | null;
  longitude: number | null;
  gpsAddress: string;
  documents: {
    sale_contract: { uploaded: boolean; fileName: string; fileSizeKb: number };
    payment_receipts: { uploaded: boolean; fileName: string; fileSizeKb: number };
    national_id: { uploaded: boolean; fileName: string; fileSizeKb: number };
  };
  declarationAccepted: boolean;
}
