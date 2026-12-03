import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { db, hashPassword, initDatabase, verifyPassword } from './server/db';
import { createZipBuffer } from './server/zip';
import {
  buildTimelineSteps,
  clampResalePrice,
  isValidCoordinates,
  nearestEgyptDistrict,
} from './src/utils/domain';

dotenv.config();
initDatabase();

const PORT = 3000;
const FLUTTER_ROOT = path.resolve(process.cwd(), 'flutter_app');

interface AuthedRequest extends Request {
  userId?: number;
  sessionToken?: string;
}

function createSessionToken(userId: number): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
  return token;
}

function formatUserRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    fullName: String(row.full_name),
    phone: String(row.phone),
    email: String(row.email),
    verified: Boolean(row.verified),
    notificationsEnabled: Boolean(row.notifications_enabled),
    language: row.language === 'en' ? 'en' : 'ar',
    createdAt: String(row.created_at),
  };
}

function formatPropertyRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    title: String(row.title),
    projectName: String(row.project_name),
    developerName: String(row.developer_name),
    unitCode: String(row.unit_code),
    areaSqm: Number(row.area_sqm),
    paidAmount: Number(row.paid_amount),
    contractDate: String(row.contract_date),
    status: String(row.status),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    gpsAddress: String(row.gps_address),
    gpsAccuracyMeters: row.gps_accuracy_meters == null ? null : Number(row.gps_accuracy_meters),
    createdAt: String(row.created_at),
  };
}

function formatRequestRow(row: Record<string, unknown>) {
  const reqId = Number(row.id);
  const docs = db
    .prepare('SELECT id, request_id, doc_type, file_name, file_size_kb, uploaded_at FROM request_documents WHERE request_id = ?')
    .all(reqId) as Record<string, unknown>[];

  const offersCountRow = db
    .prepare('SELECT COUNT(*) as cnt FROM resale_offers WHERE property_id = ? AND status != ?')
    .get(Number(row.property_id), 'declined') as { cnt: number };

  const requestType = row.request_type === 'resale' ? 'resale' : 'return';
  const currentStep = Number(row.current_step);
  const createdLabel = String(row.created_label || 'اليوم');

  return {
    id: reqId,
    code: String(row.code),
    userId: Number(row.user_id),
    propertyId: Number(row.property_id),
    propertyTitle: String(row.property_title),
    propertyUnitCode: String(row.property_unit_code),
    developerName: String(row.developer_name),
    requestType,
    status: String(row.status),
    currentStep,
    totalSteps: Number(row.total_steps),
    paidAmount: Number(row.paid_amount),
    askingPrice: row.asking_price == null ? null : Number(row.asking_price),
    resaleChannel: row.resale_channel ? String(row.resale_channel) : null,
    returnReason: row.return_reason ? String(row.return_reason) : null,
    notes: row.notes ? String(row.notes) : null,
    contractDate: row.contract_date ? String(row.contract_date) : null,
    latitude: row.latitude == null ? null : Number(row.latitude),
    longitude: row.longitude == null ? null : Number(row.longitude),
    gpsAddress: row.gps_address ? String(row.gps_address) : null,
    documentsCount: docs.length,
    offersCount: offersCountRow?.cnt ?? 0,
    createdAt: createdLabel,
    updatedAt: String(row.updated_at),
    timeline: buildTimelineSteps(requestType, currentStep, createdLabel),
    documents: docs.map((d) => ({
      id: Number(d.id),
      requestId: Number(d.request_id),
      docType: String(d.doc_type),
      fileName: String(d.file_name),
      fileSizeKb: Number(d.file_size_kb),
      uploadedAt: String(d.uploaded_at),
    })),
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+([a-f0-9]{64})$/i);
  if (!match) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول للمتابعة.' });
    return;
  }
  const token = match[1];
  const session = db
    .prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?')
    .get(token) as { user_id: number; expires_at: string } | undefined;

  if (!session || new Date(session.expires_at).getTime() < Date.now()) {
    res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً.' });
    return;
  }

  req.userId = session.user_id;
  req.sessionToken = token;
  next();
}

function collectFlutterFiles(dir: string, baseDir: string): Array<{ relPath: string; fullPath: string }> {
  if (!fs.existsSync(dir)) return [];
  const results: Array<{ relPath: string; fullPath: string }> = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const resolved = path.resolve(dir, entry.name);
    if (!resolved.startsWith(baseDir + path.sep)) continue;
    if (entry.isDirectory()) {
      results.push(...collectFlutterFiles(resolved, baseDir));
    } else if (entry.isFile()) {
      results.push({
        relPath: path.relative(baseDir, resolved).split(path.sep).join('/'),
        fullPath: resolved,
      });
    }
  }
  return results.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

function categorizeFlutterFile(relPath: string): 'config' | 'core' | 'services' | 'screens' | 'models' {
  if (relPath.startsWith('lib/services/')) return 'services';
  if (relPath.startsWith('lib/screens/')) return 'screens';
  if (relPath.startsWith('lib/models/')) return 'models';
  if (relPath.startsWith('lib/')) return 'core';
  return 'config';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & API info
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'Aqar-Back REST API', database: 'sqlite' });
  });

  // 1. Auth: Register
  app.post('/api/auth/register', (req, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'يرجى إدخال الاسم الكامل.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من ٨ أحرف على الأقل.' });
      return;
    }

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) {
      res.status(409).json({ error: 'هذا البريد الإلكتروني مسجل بالفعل.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO users (full_name, phone, email, password_hash, verified, notifications_enabled, language)
         VALUES (?, ?, ?, ?, 1, 1, 'ar')`
      )
      .run(fullName, phone || '+20 100 000 0000', email, hashPassword(password));

    const userId = Number(result.lastInsertRowid);

    // Seed one starter property for newly created accounts so they can test workflows right away
    db.prepare(
      `INSERT INTO properties (
        user_id, title, project_name, developer_name, unit_code, area_sqm,
        paid_amount, contract_date, status, latitude, longitude, gps_address, gps_accuracy_meters
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'owned', ?, ?, ?, ?)`
    ).run(
      userId,
      'شقة ٣ غرف',
      'هايد بارك القاهرة الجديدة',
      'بالم هيلز للتعمير',
      '14-205',
      175,
      1950000,
      '2024-01-15',
      30.0221,
      31.5214,
      'التجمع الخامس - القاهرة الجديدة، القاهرة',
      14
    );

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    const token = createSessionToken(userId);
    res.status(201).json({ token, user: formatUserRow(userRow) });
  });

  // 2. Auth: Login
  app.post('/api/auth/login', (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
      return;
    }

    const userRow = db
      .prepare('SELECT * FROM users WHERE lower(email) = ? OR replace(phone, " ", "") = ?')
      .get(identifier, identifier.replace(/\s+/g, '')) as Record<string, unknown> | undefined;

    if (!userRow || !verifyPassword(password, String(userRow.password_hash))) {
      res.status(401).json({ error: 'بيانات الدخول غير صحيحة.' });
      return;
    }

    const token = createSessionToken(Number(userRow.id));
    res.json({ token, user: formatUserRow(userRow) });
  });

  // 3. Auth: Demo Quick Login (explicitly uses seeded non-privileged demo profile)
  app.post('/api/auth/demo', (_req, res) => {
    const userRow = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get('ahmed@example.com') as Record<string, unknown> | undefined;
    if (!userRow) {
      res.status(404).json({ error: 'حساب التجربة غير متوفر.' });
      return;
    }
    const token = createSessionToken(Number(userRow.id));
    res.json({ token, user: formatUserRow(userRow) });
  });

  // 4. Auth: OTP Request & Verify
  app.post('/api/auth/otp/request', (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    if (!identifier) {
      res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني أو رقم الجوال.' });
      return;
    }
    const userRow = db
      .prepare('SELECT id FROM users WHERE lower(email) = ? OR replace(phone, " ", "") = ?')
      .get(identifier, identifier.replace(/\s+/g, '')) as { id: number } | undefined;

    if (!userRow) {
      res.status(404).json({ error: 'لم يتم العثور على حساب مطابق لهذا البريد أو الجوال.' });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO otp_codes (identifier, code, expires_at, used) VALUES (?, ?, ?, 0)').run(
      identifier,
      code,
      expiresAt
    );

    // Return previewOtp strictly so user can test OTP flow without external SMS gateway
    res.json({
      sent: true,
      message: 'تم إرسال رمز التحقق بنجاح.',
      previewOtp: code,
    });
  });

  app.post('/api/auth/otp/verify', (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

    const otpRow = db
      .prepare(
        `SELECT id, expires_at FROM otp_codes
         WHERE identifier = ? AND code = ? AND used = 0
         ORDER BY id DESC LIMIT 1`
      )
      .get(identifier, code) as { id: number; expires_at: string } | undefined;

    if (!otpRow || new Date(otpRow.expires_at).getTime() < Date.now()) {
      res.status(401).json({ error: 'رمز التحقق غير صحيح أو منتهي الصلاحية.' });
      return;
    }

    db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').run(otpRow.id);

    const userRow = db
      .prepare('SELECT * FROM users WHERE lower(email) = ? OR replace(phone, " ", "") = ?')
      .get(identifier, identifier.replace(/\s+/g, '')) as Record<string, unknown> | undefined;

    if (!userRow) {
      res.status(404).json({ error: 'المستخدم غير موجود.' });
      return;
    }

    const token = createSessionToken(Number(userRow.id));
    res.json({ token, user: formatUserRow(userRow) });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sessionToken);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId) as Record<string, unknown> | undefined;
    if (!userRow) {
      res.status(404).json({ error: 'المستخدم غير موجود.' });
      return;
    }
    res.json({ user: formatUserRow(userRow) });
  });

  app.patch('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    if (fullName.length < 2) {
      res.status(400).json({ error: 'الاسم الكامل مطلوب.' });
      return;
    }
    db.prepare('UPDATE users SET full_name = ?, phone = ? WHERE id = ?').run(fullName, phone, req.userId);
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId) as Record<string, unknown>;
    res.json({ user: formatUserRow(updated) });
  });

  app.patch('/api/auth/preferences', requireAuth, (req: AuthedRequest, res) => {
    const notifications =
      typeof req.body?.notificationsEnabled === 'boolean' ? (req.body.notificationsEnabled ? 1 : 0) : null;
    const language = req.body?.language === 'en' ? 'en' : req.body?.language === 'ar' ? 'ar' : null;

    if (notifications !== null) {
      db.prepare('UPDATE users SET notifications_enabled = ? WHERE id = ?').run(notifications, req.userId);
    }
    if (language !== null) {
      db.prepare('UPDATE users SET language = ? WHERE id = ?').run(language, req.userId);
    }
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId) as Record<string, unknown>;
    res.json({ user: formatUserRow(updated) });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون ٨ أحرف على الأقل.' });
      return;
    }
    const userRow = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.userId) as
      | { password_hash: string }
      | undefined;
    if (!userRow || !verifyPassword(currentPassword, userRow.password_hash)) {
      res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.userId);
    res.json({ ok: true, message: 'تم تحديث كلمة المرور بنجاح.' });
  });

  // 5. Properties CRUD + GPS Location Updates
  app.get('/api/properties', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM properties WHERE user_id = ? ORDER BY id DESC')
      .all(req.userId) as Record<string, unknown>[];
    res.json({ properties: rows.map(formatPropertyRow) });
  });

  app.post('/api/properties', requireAuth, (req: AuthedRequest, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const projectName = typeof req.body?.projectName === 'string' ? req.body.projectName.trim() : '';
    const developerName = typeof req.body?.developerName === 'string' ? req.body.developerName.trim() : '';
    const unitCode = typeof req.body?.unitCode === 'string' ? req.body.unitCode.trim() : '';
    const areaSqm = Number(req.body?.areaSqm ?? 160);
    const paidAmount = Number(req.body?.paidAmount ?? 0);
    const contractDate = typeof req.body?.contractDate === 'string' ? req.body.contractDate.trim() : '2024-01-01';
    const latitude = Number(req.body?.latitude ?? 30.0444);
    const longitude = Number(req.body?.longitude ?? 31.2357);
    const gpsAccuracyMeters = req.body?.gpsAccuracyMeters == null ? null : Number(req.body.gpsAccuracyMeters);

    if (!title || !projectName || !developerName || !unitCode || !Number.isFinite(paidAmount) || paidAmount <= 0) {
      res.status(400).json({ error: 'يرجى استكمال جميع بيانات العقار بشكل صحيح.' });
      return;
    }
    if (!isValidCoordinates(latitude, longitude)) {
      res.status(400).json({ error: 'إحداثيات GPS غير صالحة.' });
      return;
    }

    const gpsAddress =
      typeof req.body?.gpsAddress === 'string' && req.body.gpsAddress.trim()
        ? req.body.gpsAddress.trim()
        : nearestEgyptDistrict(latitude, longitude);

    const result = db
      .prepare(
        `INSERT INTO properties (
          user_id, title, project_name, developer_name, unit_code, area_sqm,
          paid_amount, contract_date, status, latitude, longitude, gps_address, gps_accuracy_meters
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'owned', ?, ?, ?, ?)`
      )
      .run(
        req.userId,
        title,
        projectName,
        developerName,
        unitCode,
        Number.isFinite(areaSqm) && areaSqm > 0 ? Math.round(areaSqm) : 160,
        paidAmount,
        contractDate,
        latitude,
        longitude,
        gpsAddress,
        gpsAccuracyMeters
      );

    const row = db.prepare('SELECT * FROM properties WHERE id = ?').get(result.lastInsertRowid) as Record<string, unknown>;
    res.status(201).json({ property: formatPropertyRow(row) });
  });

  app.patch('/api/properties/:id/gps', requireAuth, (req: AuthedRequest, res) => {
    const propertyId = Number(req.params.id);
    const latitude = Number(req.body?.latitude);
    const longitude = Number(req.body?.longitude);
    const accuracy = req.body?.gpsAccuracyMeters == null ? null : Number(req.body.gpsAccuracyMeters);

    if (!Number.isInteger(propertyId) || !isValidCoordinates(latitude, longitude)) {
      res.status(400).json({ error: 'إحداثيات GPS غير صالحة.' });
      return;
    }

    const owned = db
      .prepare('SELECT id FROM properties WHERE id = ? AND user_id = ?')
      .get(propertyId, req.userId);
    if (!owned) {
      res.status(404).json({ error: 'العقار غير موجود.' });
      return;
    }

    const gpsAddress =
      typeof req.body?.gpsAddress === 'string' && req.body.gpsAddress.trim()
        ? req.body.gpsAddress.trim()
        : nearestEgyptDistrict(latitude, longitude);

    db.prepare(
      'UPDATE properties SET latitude = ?, longitude = ?, gps_address = ?, gps_accuracy_meters = ? WHERE id = ? AND user_id = ?'
    ).run(latitude, longitude, gpsAddress, accuracy, propertyId, req.userId);

    const updated = db.prepare('SELECT * FROM properties WHERE id = ?').get(propertyId) as Record<string, unknown>;
    res.json({ property: formatPropertyRow(updated) });
  });

  // GPS Reverse Geocode helper endpoint
  app.get('/api/gps/reverse', requireAuth, (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!isValidCoordinates(lat, lng)) {
      res.status(400).json({ error: 'إحداثيات غير صالحة.' });
      return;
    }
    res.json({
      latitude: lat,
      longitude: lng,
      address: nearestEgyptDistrict(lat, lng),
    });
  });

  // 6. Requests (Return & Resale) + Timeline progression
  app.get('/api/requests', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT r.*, p.title AS property_title, p.unit_code AS property_unit_code
         FROM requests r
         JOIN properties p ON p.id = r.property_id
         WHERE r.user_id = ?
         ORDER BY r.id DESC`
      )
      .all(req.userId) as Record<string, unknown>[];
    res.json({ requests: rows.map(formatRequestRow) });
  });

  app.post('/api/requests', requireAuth, (req: AuthedRequest, res) => {
    const propertyId = Number(req.body?.propertyId);
    const developerName = typeof req.body?.developerName === 'string' ? req.body.developerName.trim() : '';
    const paidAmount = Number(req.body?.paidAmount);
    const contractDate = typeof req.body?.contractDate === 'string' ? req.body.contractDate.trim() : '';
    const returnReason = typeof req.body?.returnReason === 'string' ? req.body.returnReason.trim() : '';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
    const latitude = req.body?.latitude == null ? null : Number(req.body.latitude);
    const longitude = req.body?.longitude == null ? null : Number(req.body.longitude);
    const documents = Array.isArray(req.body?.documents) ? req.body.documents : [];

    const prop = db
      .prepare('SELECT * FROM properties WHERE id = ? AND user_id = ?')
      .get(propertyId, req.userId) as Record<string, unknown> | undefined;

    if (!prop) {
      res.status(404).json({ error: 'العقار المحدد غير موجود.' });
      return;
    }
    if (!developerName || !Number.isFinite(paidAmount) || paidAmount <= 0 || !returnReason) {
      res.status(400).json({ error: 'يرجى استكمال بيانات طلب الإرجاع.' });
      return;
    }

    const lat = latitude != null && isValidCoordinates(latitude, longitude ?? 0) ? latitude : Number(prop.latitude);
    const lng = longitude != null && isValidCoordinates(lat, longitude) ? longitude : Number(prop.longitude);
    const gpsAddress = nearestEgyptDistrict(lat, lng);

    const code = `#AB-${1050 + crypto.randomInt(10, 899)}`;
    const todayLabel = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(new Date());

    const insertReq = db.prepare(`
      INSERT INTO requests (
        code, user_id, property_id, developer_name, request_type, status,
        current_step, total_steps, paid_amount, return_reason, notes,
        contract_date, latitude, longitude, gps_address, created_label
      ) VALUES (?, ?, ?, ?, 'return', 'in_review', 1, 5, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const r = insertReq.run(
      code,
      req.userId,
      propertyId,
      developerName,
      paidAmount,
      returnReason,
      notes,
      contractDate || String(prop.contract_date),
      lat,
      lng,
      gpsAddress,
      todayLabel
    );
    const requestId = Number(r.lastInsertRowid);

    const insertDoc = db.prepare(
      'INSERT INTO request_documents (request_id, doc_type, file_name, file_size_kb) VALUES (?, ?, ?, ?)'
    );
    for (const d of documents) {
      if (d && typeof d.docType === 'string' && typeof d.fileName === 'string') {
        insertDoc.run(requestId, d.docType, d.fileName.slice(0, 120), Number(d.fileSizeKb) || 250);
      }
    }

    db.prepare(
      'UPDATE properties SET status = ?, latitude = ?, longitude = ?, gps_address = ? WHERE id = ? AND user_id = ?'
    ).run('returning', lat, lng, gpsAddress, propertyId, req.userId);

    const createdRow = db
      .prepare(
        `SELECT r.*, p.title AS property_title, p.unit_code AS property_unit_code
         FROM requests r
         JOIN properties p ON p.id = r.property_id
         WHERE r.id = ?`
      )
      .get(requestId) as Record<string, unknown>;

    res.status(201).json({ request: formatRequestRow(createdRow) });
  });

  app.patch('/api/requests/:id/advance', requireAuth, (req: AuthedRequest, res) => {
    const requestId = Number(req.params.id);
    const existing = db
      .prepare('SELECT * FROM requests WHERE id = ? AND user_id = ?')
      .get(requestId, req.userId) as Record<string, unknown> | undefined;

    if (!existing) {
      res.status(404).json({ error: 'الطلب غير موجود.' });
      return;
    }

    const nextStep = Math.min(5, Number(existing.current_step) + 1);
    const nextStatus = nextStep >= 5 ? 'completed' : String(existing.status);

    db.prepare(
      "UPDATE requests SET current_step = ?, status = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
    ).run(nextStep, nextStatus, requestId, req.userId);

    if (nextStep >= 5) {
      const propStatus = existing.request_type === 'resale' ? 'sold' : 'returned';
      db.prepare('UPDATE properties SET status = ? WHERE id = ? AND user_id = ?').run(
        propStatus,
        Number(existing.property_id),
        req.userId
      );
    }

    const updated = db
      .prepare(
        `SELECT r.*, p.title AS property_title, p.unit_code AS property_unit_code
         FROM requests r
         JOIN properties p ON p.id = r.property_id
         WHERE r.id = ?`
      )
      .get(requestId) as Record<string, unknown>;

    res.json({ request: formatRequestRow(updated) });
  });

  // 7. Resale Listings & Buyer Offers
  app.get('/api/offers', requireAuth, (req: AuthedRequest, res) => {
    const propertyId = req.query.propertyId ? Number(req.query.propertyId) : null;
    const rows = propertyId
      ? (db
          .prepare(
            `SELECT o.* FROM resale_offers o
             JOIN properties p ON p.id = o.property_id
             WHERE p.user_id = ? AND o.property_id = ?
             ORDER BY o.offer_amount DESC`
          )
          .all(req.userId, propertyId) as Record<string, unknown>[])
      : (db
          .prepare(
            `SELECT o.* FROM resale_offers o
             JOIN properties p ON p.id = o.property_id
             WHERE p.user_id = ?
             ORDER BY o.offer_amount DESC`
          )
          .all(req.userId) as Record<string, unknown>[]);

    res.json({
      offers: rows.map((o) => ({
        id: Number(o.id),
        propertyId: Number(o.property_id),
        requestId: o.request_id == null ? null : Number(o.request_id),
        buyerInitial: String(o.buyer_initial),
        buyerName: String(o.buyer_name),
        verifiedBuyer: Boolean(o.verified_buyer),
        offerAmount: Number(o.offer_amount),
        status: String(o.status),
        createdAt: String(o.created_at),
      })),
    });
  });

  app.post('/api/resale', requireAuth, (req: AuthedRequest, res) => {
    const propertyId = Number(req.body?.propertyId);
    const askingPrice = clampResalePrice(Number(req.body?.askingPrice ?? 2400000), 500_000, 50_000_000);
    const channel = req.body?.channel === 'open_market' ? 'open_market' : 'developer';

    const prop = db
      .prepare('SELECT * FROM properties WHERE id = ? AND user_id = ?')
      .get(propertyId, req.userId) as Record<string, unknown> | undefined;

    if (!prop) {
      res.status(404).json({ error: 'العقار غير موجود.' });
      return;
    }

    // Check if an active resale request already exists for this property
    const existingReq = db
      .prepare("SELECT id FROM requests WHERE property_id = ? AND user_id = ? AND request_type = 'resale' AND status != 'completed'")
      .get(propertyId, req.userId) as { id: number } | undefined;

    let requestId: number;
    if (existingReq) {
      requestId = existingReq.id;
      db.prepare(
        "UPDATE requests SET asking_price = ?, resale_channel = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(askingPrice, channel, requestId);
    } else {
      const code = `#AB-${1050 + crypto.randomInt(10, 899)}`;
      const todayLabel = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(new Date());
      const r = db
        .prepare(
          `INSERT INTO requests (
            code, user_id, property_id, developer_name, request_type, status,
            current_step, total_steps, paid_amount, asking_price, resale_channel,
            contract_date, latitude, longitude, gps_address, created_label
          ) VALUES (?, ?, ?, ?, 'resale', 'offers_received', 2, 5, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          code,
          req.userId,
          propertyId,
          String(prop.developer_name),
          Number(prop.paid_amount),
          askingPrice,
          channel,
          String(prop.contract_date),
          Number(prop.latitude),
          Number(prop.longitude),
          String(prop.gps_address),
          todayLabel
        );
      requestId = Number(r.lastInsertRowid);

      // Seed initial realistic verified buyer offer if none exists for this property
      const existingOfferCount = db
        .prepare('SELECT COUNT(*) AS cnt FROM resale_offers WHERE property_id = ?')
        .get(propertyId) as { cnt: number };
      if (existingOfferCount.cnt === 0) {
        db.prepare(
          `INSERT INTO resale_offers (property_id, request_id, buyer_initial, buyer_name, verified_buyer, offer_amount, status)
           VALUES (?, ?, 'م', 'مشتري موثّق', 1, ?, 'pending')`
        ).run(propertyId, requestId, Math.round(askingPrice * 0.97));
      }
    }

    db.prepare("UPDATE properties SET status = 'for_sale' WHERE id = ? AND user_id = ?").run(propertyId, req.userId);

    const row = db
      .prepare(
        `SELECT r.*, p.title AS property_title, p.unit_code AS property_unit_code
         FROM requests r
         JOIN properties p ON p.id = r.property_id
         WHERE r.id = ?`
      )
      .get(requestId) as Record<string, unknown>;

    res.status(201).json({ request: formatRequestRow(row) });
  });

  app.post('/api/offers/:id/accept', requireAuth, (req: AuthedRequest, res) => {
    const offerId = Number(req.params.id);
    const offer = db
      .prepare(
        `SELECT o.* FROM resale_offers o
         JOIN properties p ON p.id = o.property_id
         WHERE o.id = ? AND p.user_id = ?`
      )
      .get(offerId, req.userId) as Record<string, unknown> | undefined;

    if (!offer) {
      res.status(404).json({ error: 'العرض غير موجود.' });
      return;
    }

    db.prepare("UPDATE resale_offers SET status = 'declined' WHERE property_id = ? AND id != ?").run(
      Number(offer.property_id),
      offerId
    );
    db.prepare("UPDATE resale_offers SET status = 'accepted' WHERE id = ?").run(offerId);

    if (offer.request_id) {
      db.prepare(
        "UPDATE requests SET current_step = 4, asking_price = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
      ).run(Number(offer.offer_amount), Number(offer.request_id), req.userId);
    }

    res.json({ ok: true, acceptedOfferId: offerId, amount: Number(offer.offer_amount) });
  });

  // 8. Support Tickets
  app.get('/api/support', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY id DESC')
      .all(req.userId) as Record<string, unknown>[];
    res.json({
      tickets: rows.map((t) => ({
        id: Number(t.id),
        userId: Number(t.user_id),
        requestCode: t.request_code ? String(t.request_code) : null,
        subject: String(t.subject),
        message: String(t.message),
        status: String(t.status),
        createdAt: String(t.created_at),
      })),
    });
  });

  app.post('/api/support', requireAuth, (req: AuthedRequest, res) => {
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const requestCode = typeof req.body?.requestCode === 'string' ? req.body.requestCode.trim() : null;

    if (!subject || !message) {
      res.status(400).json({ error: 'يرجى كتابة عنوان وتفاصيل الرسالة.' });
      return;
    }
    const r = db
      .prepare('INSERT INTO support_tickets (user_id, request_code, subject, message) VALUES (?, ?, ?, ?)')
      .run(req.userId, requestCode, subject, message);

    const row = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(r.lastInsertRowid) as Record<
      string,
      unknown
    >;
    res.status(201).json({
      ticket: {
        id: Number(row.id),
        userId: Number(row.user_id),
        requestCode: row.request_code ? String(row.request_code) : null,
        subject: String(row.subject),
        message: String(row.message),
        status: String(row.status),
        createdAt: String(row.created_at),
      },
    });
  });

  // 9. Flutter & Dart Complete Project Inspection + ZIP Download
  app.get('/api/flutter/files', requireAuth, (_req, res) => {
    const files = collectFlutterFiles(FLUTTER_ROOT, FLUTTER_ROOT).map(({ relPath, fullPath }) => {
      const content = fs.readFileSync(fullPath, 'utf8');
      return {
        path: relPath,
        category: categorizeFlutterFile(relPath),
        sizeBytes: Buffer.byteLength(content, 'utf8'),
        content,
      };
    });
    res.json({ files });
  });

  app.get('/api/flutter/download', requireAuth, (_req, res) => {
    if (!fs.existsSync(FLUTTER_ROOT)) {
      res.status(404).json({ error: 'ملفات مشروع Flutter غير موجودة.' });
      return;
    }
    const collected = collectFlutterFiles(FLUTTER_ROOT, FLUTTER_ROOT).map(({ relPath, fullPath }) => ({
      name: `aqar_back_flutter/${relPath}`,
      data: fs.readFileSync(fullPath),
    }));
    const zipBuf = createZipBuffer(collected);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="aqar_back_flutter_project.zip"');
    res.send(zipBuf);
  });

  // Vite middleware in dev / static dist in production
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aqar-Back full-stack server listening on http://localhost:${PORT}`);
  });
}

void startServer();
