import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTimelineSteps,
  clampResalePrice,
  filterRequests,
  formatEGP,
  haversineDistanceKm,
  isValidCoordinates,
  nearestEgyptDistrict,
  toArabicDigits,
  validateReturnStep1,
  validateReturnStep2,
  validateReturnStep3,
} from './domain';
import type { PropertyRequest } from '../types';

test('toArabicDigits and formatEGP format Egyptian currency cleanly', () => {
  assert.equal(toArabicDigits('2026'), '٢٠٢٦');
  assert.equal(formatEGP(2100000, true), '٢٬١٠٠٬٠٠٠');
  assert.equal(formatEGP(2400000, false), '2,400,000');
});

test('GPS coordinate validation and Haversine distance calculation', () => {
  assert.equal(isValidCoordinates(30.0444, 31.2357), true);
  assert.equal(isValidCoordinates(95, 31.2), false);
  assert.equal(haversineDistanceKm(30.0444, 31.2357, 30.0444, 31.2357), 0);

  // Downtown Cairo to New Cairo (~25 km)
  const dist = haversineDistanceKm(30.0444, 31.2357, 30.0074, 31.4913);
  assert.ok(dist > 20 && dist < 30, `Expected ~25km, got ${dist}`);

  assert.match(nearestEgyptDistrict(30.0444, 30.9821), /الشيخ زايد/);
});

test('Return request multi-step validation enforces required fields', () => {
  assert.ok(
    validateReturnStep1({ developerName: '', paidAmount: 2100000, contractDate: '2023-03-15' }) !== null
  );
  assert.ok(
    validateReturnStep1({ developerName: 'بالم هيلز للتعمير', paidAmount: 0, contractDate: '2023-03-15' }) !== null
  );
  assert.equal(
    validateReturnStep1({ developerName: 'بالم هيلز للتعمير', paidAmount: 2100000, contractDate: '2023-03-15' }),
    null
  );

  assert.ok(
    validateReturnStep2({
      returnReason: 'تأخر التسليم',
      documents: {
        sale_contract: { uploaded: false, fileName: '', fileSizeKb: 0 },
        payment_receipts: { uploaded: false, fileName: '', fileSizeKb: 0 },
        national_id: { uploaded: false, fileName: '', fileSizeKb: 0 },
      },
    }) !== null
  );

  assert.equal(
    validateReturnStep2({
      returnReason: 'تأخر التسليم',
      documents: {
        sale_contract: { uploaded: true, fileName: 'contract.pdf', fileSizeKb: 420 },
        payment_receipts: { uploaded: false, fileName: '', fileSizeKb: 0 },
        national_id: { uploaded: false, fileName: '', fileSizeKb: 0 },
      },
    }),
    null
  );

  assert.ok(validateReturnStep3({ declarationAccepted: false }) !== null);
  assert.equal(validateReturnStep3({ declarationAccepted: true }), null);
});

test('Resale price clamping and request filtering', () => {
  assert.equal(clampResalePrice(1_500_000), 2_200_000);
  assert.equal(clampResalePrice(3_000_000), 2_600_000);
  assert.equal(clampResalePrice(2_403_000), 2_400_000);

  const mockRequests: PropertyRequest[] = [
    {
      id: 1,
      code: '#AB-1042',
      userId: 1,
      propertyId: 1,
      propertyTitle: 'فيلا ٣ غرف',
      propertyUnitCode: '12-407',
      developerName: 'بالم هيلز للتعمير',
      requestType: 'return',
      status: 'in_review',
      currentStep: 3,
      totalSteps: 5,
      paidAmount: 2100000,
      documentsCount: 3,
      offersCount: 0,
      createdAt: '2026-10-20',
      updatedAt: '2026-10-22',
      timeline: [],
    },
    {
      id: 2,
      code: '#AB-0987',
      userId: 1,
      propertyId: 3,
      propertyTitle: 'مكتب ١٢٠ م',
      propertyUnitCode: '08-304',
      developerName: 'إعمار مصر',
      requestType: 'return',
      status: 'completed',
      currentStep: 5,
      totalSteps: 5,
      paidAmount: 1850000,
      documentsCount: 3,
      offersCount: 0,
      createdAt: '2026-09-30',
      updatedAt: '2026-10-05',
      timeline: [],
    },
  ];

  assert.equal(filterRequests(mockRequests, 'all').length, 2);
  assert.equal(filterRequests(mockRequests, 'active').length, 1);
  assert.equal(filterRequests(mockRequests, 'completed').length, 1);
  assert.equal(filterRequests(mockRequests, 'all', '1042').length, 1);
});

test('buildTimelineSteps marks completed, current, and pending steps accurately', () => {
  const steps = buildTimelineSteps('return', 3, '٢٠ أكتوبر');
  assert.equal(steps.length, 5);
  assert.equal(steps[0].status, 'completed');
  assert.equal(steps[1].status, 'completed');
  assert.equal(steps[2].status, 'current');
  assert.equal(steps[3].status, 'pending');
  assert.equal(steps[4].status, 'pending');

  const doneSteps = buildTimelineSteps('return', 5, '٣٠ سبتمبر');
  assert.ok(doneSteps.every((s) => s.status === 'completed'));
});
