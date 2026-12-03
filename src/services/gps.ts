import { nearestEgyptDistrict } from '../utils/domain';
import { api } from './api';

export interface GpsFix {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  address: string;
  source: 'gps' | 'manual';
  timestamp: string;
}

export async function captureCurrentGpsLocation(): Promise<GpsFix> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('المتصفح لا يدعم خدمة تحديد الموقع GPS. يمكنك تحديد الموقع يدوياً من الخريطة.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 30_000,
    });
  }).catch((err: GeolocationPositionError) => {
    if (err.code === 1) {
      throw new Error('تم رفض إذن الموقع الجغرافي. يمكنك السماح بالوصول أو اختيار الموقع يدوياً من الخريطة.');
    }
    if (err.code === 2) {
      throw new Error('إشارة GPS غير متاحة حالياً. يمكنك تحديد موقع العقار يدوياً على الخريطة.');
    }
    throw new Error('انتهت مهلة تحديد الموقع GPS. يمكنك اختيار الموقع يدوياً على الخريطة.');
  });

  const latitude = Number(position.coords.latitude.toFixed(6));
  const longitude = Number(position.coords.longitude.toFixed(6));
  const accuracyMeters = Number.isFinite(position.coords.accuracy)
    ? Math.round(position.coords.accuracy)
    : null;

  let address = nearestEgyptDistrict(latitude, longitude);
  try {
    const rev = await api.reverseGeocode(latitude, longitude);
    if (rev.address) address = rev.address;
  } catch {
    // Fallback to local deterministic resolver
  }

  return {
    latitude,
    longitude,
    accuracyMeters,
    address,
    source: 'gps',
    timestamp: new Date().toISOString(),
  };
}
