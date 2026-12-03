import type {
  FlutterFileEntry,
  PropertyItem,
  PropertyRequest,
  ResaleOffer,
  SupportTicket,
  UserProfile,
} from '../types';

// Keep auth token strictly in JS memory (never localStorage/sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(path, { ...init, headers });
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : 'حدث خطأ أثناء الاتصال بالخادم.';
    throw new Error(errMsg);
  }
  return data as T;
}

export const api = {
  // Auth
  async register(payload: {
    fullName: string;
    phone: string;
    email: string;
    password: string;
  }): Promise<{ token: string; user: UserProfile }> {
    const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    return data;
  },

  async login(payload: {
    identifier: string;
    password: string;
  }): Promise<{ token: string; user: UserProfile }> {
    const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    return data;
  },

  async demoLogin(): Promise<{ token: string; user: UserProfile }> {
    const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/demo', {
      method: 'POST',
    });
    setAuthToken(data.token);
    return data;
  },

  async requestOtp(identifier: string): Promise<{ sent: boolean; message: string; previewOtp: string }> {
    return apiFetch('/api/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    });
  },

  async verifyOtp(identifier: string, code: string): Promise<{ token: string; user: UserProfile }> {
    const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ identifier, code }),
    });
    setAuthToken(data.token);
    return data;
  },

  async logout(): Promise<void> {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
    }
  },

  async updateProfile(payload: { fullName: string; phone: string }): Promise<{ user: UserProfile }> {
    return apiFetch('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async updatePreferences(payload: {
    notificationsEnabled?: boolean;
    language?: 'ar' | 'en';
  }): Promise<{ user: UserProfile }> {
    return apiFetch('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ ok: boolean; message: string }> {
    return apiFetch('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Properties & GPS
  async getProperties(): Promise<{ properties: PropertyItem[] }> {
    return apiFetch('/api/properties');
  },

  async createProperty(payload: {
    title: string;
    projectName: string;
    developerName: string;
    unitCode: string;
    areaSqm: number;
    paidAmount: number;
    contractDate: string;
    latitude: number;
    longitude: number;
    gpsAddress?: string;
    gpsAccuracyMeters?: number | null;
  }): Promise<{ property: PropertyItem }> {
    return apiFetch('/api/properties', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updatePropertyGps(
    propertyId: number,
    payload: { latitude: number; longitude: number; gpsAddress?: string; gpsAccuracyMeters?: number | null }
  ): Promise<{ property: PropertyItem }> {
    return apiFetch(`/api/properties/${propertyId}/gps`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async reverseGeocode(lat: number, lng: number): Promise<{ latitude: number; longitude: number; address: string }> {
    return apiFetch(`/api/gps/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
  },

  // Requests
  async getRequests(): Promise<{ requests: PropertyRequest[] }> {
    return apiFetch('/api/requests');
  },

  async createReturnRequest(payload: {
    propertyId: number;
    developerName: string;
    paidAmount: number;
    contractDate: string;
    returnReason: string;
    notes: string;
    latitude: number | null;
    longitude: number | null;
    documents: Array<{ docType: string; fileName: string; fileSizeKb: number }>;
  }): Promise<{ request: PropertyRequest }> {
    return apiFetch('/api/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async advanceRequestStep(requestId: number): Promise<{ request: PropertyRequest }> {
    return apiFetch(`/api/requests/${requestId}/advance`, {
      method: 'PATCH',
    });
  },

  // Resale & Offers
  async getOffers(propertyId?: number): Promise<{ offers: ResaleOffer[] }> {
    const query = propertyId ? `?propertyId=${propertyId}` : '';
    return apiFetch(`/api/offers${query}`);
  },

  async publishResale(payload: {
    propertyId: number;
    askingPrice: number;
    channel: 'developer' | 'open_market';
  }): Promise<{ request: PropertyRequest }> {
    return apiFetch('/api/resale', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async acceptOffer(offerId: number): Promise<{ ok: boolean; acceptedOfferId: number; amount: number }> {
    return apiFetch(`/api/offers/${offerId}/accept`, {
      method: 'POST',
    });
  },

  // Support
  async getSupportTickets(): Promise<{ tickets: SupportTicket[] }> {
    return apiFetch('/api/support');
  },

  async createSupportTicket(payload: {
    subject: string;
    message: string;
    requestCode?: string | null;
  }): Promise<{ ticket: SupportTicket }> {
    return apiFetch('/api/support', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Flutter & Dart Project
  async getFlutterFiles(): Promise<{ files: FlutterFileEntry[] }> {
    return apiFetch('/api/flutter/files');
  },

  async downloadFlutterZip(): Promise<Blob> {
    const headers = new Headers();
    if (authToken) {
      headers.set('Authorization', `Bearer ${authToken}`);
    }
    const res = await fetch('/api/flutter/download', { headers });
    if (!res.ok) {
      throw new Error('تعذر تحميل ملف مشروع Flutter.');
    }
    return res.blob();
  },
};
