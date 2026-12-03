import React, { useMemo, useState } from 'react';
import { CheckCircle2, Compass, Crosshair, MapPin, Navigation } from 'lucide-react';
import { api } from '../services/api';
import { captureCurrentGpsLocation, type GpsFix } from '../services/gps';
import type { PropertyItem } from '../types';
import {
  EGYPT_DISTRICTS,
  haversineDistanceKm,
  nearestEgyptDistrict,
  toArabicDigits,
} from '../utils/domain';

interface GpsMapScreenProps {
  properties: PropertyItem[];
  initialPropertyId?: number | null;
  onPropertyUpdated: (prop: PropertyItem) => void;
}

// Map viewport bounds covering Greater Cairo & New Administrative Capital
const MAP_BOUNDS = {
  minLat: 29.90,
  maxLat: 30.16,
  minLng: 30.86,
  maxLng: 31.82,
};

function projectToPercent(lat: number, lng: number): { x: number; y: number } {
  const clampedLng = Math.min(MAP_BOUNDS.maxLng, Math.max(MAP_BOUNDS.minLng, lng));
  const clampedLat = Math.min(MAP_BOUNDS.maxLat, Math.max(MAP_BOUNDS.minLat, lat));
  const x = ((clampedLng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)) * 100;
  const y = (1 - (clampedLat - MAP_BOUNDS.minLat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)) * 100;
  return { x, y };
}

export const GpsMapScreen: React.FC<GpsMapScreenProps> = ({
  properties,
  initialPropertyId,
  onPropertyUpdated,
}) => {
  const [selectedId, setSelectedId] = useState<number>(initialPropertyId || properties[0]?.id || 0);
  const [userGps, setUserGps] = useState<GpsFix | null>(null);
  const [locating, setLocating] = useState(false);
  const [savingGps, setSavingGps] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedProp = useMemo(
    () => properties.find((p) => p.id === selectedId) ?? properties[0] ?? null,
    [properties, selectedId]
  );

  async function handleLocateMe() {
    setErrorMessage(null);
    setStatusMessage(null);
    setLocating(true);
    try {
      const fix = await captureCurrentGpsLocation();
      setUserGps(fix);
      setStatusMessage(`تم التقاط موقعك الحالي بدقة ${fix.accuracyMeters ?? 15} متر (${fix.address}).`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر الوصول لمستشعر GPS.');
    } finally {
      setLocating(false);
    }
  }

  async function saveCoordinatesForSelected(lat: number, lng: number, accuracy?: number | null) {
    if (!selectedProp) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setSavingGps(true);
    try {
      const address = nearestEgyptDistrict(lat, lng);
      const { property } = await api.updatePropertyGps(selectedProp.id, {
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
        gpsAddress: address,
        gpsAccuracyMeters: accuracy ?? 10,
      });
      onPropertyUpdated(property);
      setStatusMessage(`تم حفظ إحداثيات GPS الجديدة للعقار "${property.title}" في قاعدة البيانات.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر حفظ إحداثيات GPS.');
    } finally {
      setSavingGps(false);
    }
  }

  function handleMapClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!selectedProp) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width;
    const yRatio = (e.clientY - rect.top) / rect.height;
    const lng = MAP_BOUNDS.minLng + xRatio * (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng);
    const lat = MAP_BOUNDS.maxLat - yRatio * (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat);
    void saveCoordinatesForSelected(lat, lng, 8);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2C33]">
            خريطة GPS ومواقع العقارات
          </h1>
          <p className="text-sm text-[#5A7177] mt-1">
            حدّد موقعك عبر مستشعر GPS أو انقر على الخريطة لتحديث إحداثيات الوحدة وحفظها في قاعدة البيانات.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-full bg-[#0D4A56] hover:bg-[#093740] text-white font-display font-bold text-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <Crosshair className="w-4 h-4 text-[#FF7843]" />
          <span>{locating ? 'جاري تحديد موقعي...' : 'تحديد موقعي الآن (GPS)'}</span>
        </button>
      </div>

      {errorMessage && (
        <div role="alert" className="rounded-2xl bg-[#FDECE4] border border-[#F5C5B0] px-4 py-3 text-sm text-[#9A3A15]">
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div className="rounded-2xl bg-[#E1F3F0] border border-[#BFDCD6] px-4 py-3 text-sm text-[#0D4A56] flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Map Surface */}
        <div className="lg:col-span-8 rounded-3xl bg-white border border-[#DFECEA] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A7177]">
            <span className="font-semibold text-[#0D2C33]">
              خريطة القاهرة الكبرى والعاصمة الإدارية (انقر لتحديث موقع العقار المحدد)
            </span>
            <span className="font-mono" dir="ltr">
              WGS84 · Live GPS
            </span>
          </div>

          <div
            onClick={handleMapClick}
            data-testid="gps-map-canvas"
            className="relative w-full h-[360px] sm:h-[420px] rounded-2xl overflow-hidden bg-[#EAF3F1] border border-[#CFE0DD] cursor-crosshair select-none"
          >
            {/* Clean SVG Cartographic Layer: Grid, Nile River, Ring Road, Districts */}
            <svg viewBox="0 0 800 480" className="w-full h-full absolute inset-0" aria-hidden="true">
              {/* Subtle Coordinate Grid */}
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <line
                  key={`v-${i}`}
                  x1={i * 100}
                  y1={0}
                  x2={i * 100}
                  y2={480}
                  stroke="#D3E4E1"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              ))}
              {[1, 2, 3, 4, 5].map((i) => (
                <line
                  key={`h-${i}`}
                  x1={0}
                  y1={i * 80}
                  x2={800}
                  y2={i * 80}
                  stroke="#D3E4E1"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              ))}

              {/* Nile River Path */}
              <path
                d="M 305 0 C 315 110, 325 180, 310 270 C 295 350, 320 420, 330 480"
                fill="none"
                stroke="#A5D8DD"
                strokeWidth="18"
                strokeLinecap="round"
              />

              {/* Ring Road & Corridor Lines */}
              <ellipse
                cx="370"
                cy="240"
                rx="190"
                ry="120"
                fill="none"
                stroke="#C5D9D6"
                strokeWidth="3"
              />
              <path
                d="M 90 215 Q 370 190 730 250"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="5"
              />

              {/* District Labels */}
              <text x="110" y="185" fill="#5A7177" fontSize="13" fontWeight="600">الشيخ زايد</text>
              <text x="80" y="340" fill="#5A7177" fontSize="13" fontWeight="600">٦ أكتوبر</text>
              <text x="335" y="210" fill="#5A7177" fontSize="13" fontWeight="600">وسط القاهرة</text>
              <text x="510" y="295" fill="#5A7177" fontSize="13" fontWeight="600">التجمع الخامس</text>
              <text x="615" y="135" fill="#5A7177" fontSize="13" fontWeight="600">مدينتي</text>
              <text x="675" y="290" fill="#5A7177" fontSize="13" fontWeight="600">العاصمة الإدارية</text>
            </svg>

            {/* User Live GPS Marker */}
            {userGps && (
              <div
                style={{
                  left: `${projectToPercent(userGps.latitude, userGps.longitude).x}%`,
                  top: `${projectToPercent(userGps.latitude, userGps.longitude).y}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
              >
                <div className="w-5 h-5 rounded-full bg-[#0D4A56] border-2 border-white shadow-md flex items-center justify-center">
                  <Navigation className="w-2.5 h-2.5 text-white" />
                </div>
              </div>
            )}

            {/* Property Pins */}
            {properties.map((prop) => {
              const pos = projectToPercent(prop.latitude, prop.longitude);
              const isSelected = selectedProp?.id === prop.id;
              return (
                <button
                  key={prop.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(prop.id);
                  }}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  aria-label={`موقع ${prop.title}`}
                  className={`absolute -translate-x-1/2 -translate-y-full z-10 flex flex-col items-center transition-transform cursor-pointer ${
                    isSelected ? 'scale-110 z-30' : 'hover:scale-105'
                  }`}
                >
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-display font-bold shadow-md whitespace-nowrap mb-1 ${
                      isSelected
                        ? 'bg-[#FF7843] text-[#0D2C33]'
                        : 'bg-[#0D4A56] text-white'
                    }`}
                  >
                    {prop.title}
                  </span>
                  <MapPin
                    className={`w-6 h-6 drop-shadow ${
                      isSelected ? 'text-[#FF7843] fill-[#FF7843]/30' : 'text-[#0D4A56] fill-white'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Quick District Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#5A7177] ml-1">نقل سريع للوحدة المحددة:</span>
            {EGYPT_DISTRICTS.slice(0, 5).map((d) => (
              <button
                key={d.nameAr}
                type="button"
                disabled={savingGps || !selectedProp}
                onClick={() => void saveCoordinatesForSelected(d.lat, d.lng, 10)}
                className="px-3 py-1.5 rounded-full bg-[#F3F7F6] hover:bg-[#E1F3F0] text-xs font-semibold text-[#0D4A56] transition-colors cursor-pointer disabled:opacity-50"
              >
                {d.nameAr.split(' - ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Properties GPS Inspector Side Panel */}
        <div className="lg:col-span-4 space-y-4">
          {selectedProp && (
            <div className="rounded-3xl bg-[#0D4A56] text-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#B7D6DC]">الوحدة المحددة</span>
                <span className="font-mono text-xs text-[#FF7843]">{selectedProp.unitCode}</span>
              </div>
              <h2 className="font-display text-xl font-bold">{selectedProp.title}</h2>
              <p className="text-sm text-[#D6EAEE]">{selectedProp.gpsAddress}</p>
              <div className="rounded-2xl bg-white/10 p-3 font-mono text-xs space-y-1" dir="ltr">
                <div className="flex justify-between">
                  <span className="text-[#A8C8CE]">Latitude:</span>
                  <span>{selectedProp.latitude.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A8C8CE]">Longitude:</span>
                  <span>{selectedProp.longitude.toFixed(6)}</span>
                </div>
                {userGps && (
                  <div className="flex justify-between pt-1 border-t border-white/10 text-[#FF7843]">
                    <span>Distance from you:</span>
                    <span>
                      {haversineDistanceKm(
                        userGps.latitude,
                        userGps.longitude,
                        selectedProp.latitude,
                        selectedProp.longitude
                      )}{' '}
                      km
                    </span>
                  </div>
                )}
              </div>

              {userGps && (
                <button
                  type="button"
                  disabled={savingGps}
                  onClick={() =>
                    void saveCoordinatesForSelected(
                      userGps.latitude,
                      userGps.longitude,
                      userGps.accuracyMeters
                    )
                  }
                  className="w-full min-h-[44px] rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-display font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  حفظ موقعي الحالي لهذه الوحدة
                </button>
              )}
            </div>
          )}

          <div className="rounded-3xl bg-white border border-[#DFECEA] p-4 space-y-2.5">
            <h3 className="font-display font-bold text-sm text-[#0D2C33] px-1">
              جميع الوحدات المسجلة ({toArabicDigits(properties.length)})
            </h3>
            {properties.map((p) => {
              const dist = userGps
                ? haversineDistanceKm(userGps.latitude, userGps.longitude, p.latitude, p.longitude)
                : null;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-right p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                    selectedProp?.id === p.id
                      ? 'bg-[#E1F3F0]/60 border-[#0D4A56]'
                      : 'bg-[#F8FBFA] border-transparent hover:border-[#CFE0DD]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#0D2C33]">{p.title}</span>
                    <Compass className="w-4 h-4 text-[#0D4A56]" />
                  </div>
                  <p className="text-xs text-[#5A7177] mt-1 truncate">{p.gpsAddress}</p>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#6D858B] mt-1.5" dir="ltr">
                    <span>
                      {p.latitude.toFixed(4)}, {p.longitude.toFixed(4)}
                    </span>
                    {dist !== null && <span className="text-[#0D4A56] font-bold">{dist} km</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
