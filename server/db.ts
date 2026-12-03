import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'aqar_back.db');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function hashPassword(password: string, salt?: string): string {
  const usedSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return `${usedSalt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 1,
      notifications_enabled INTEGER NOT NULL DEFAULT 1,
      language TEXT NOT NULL DEFAULT 'ar',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      identifier TEXT NOT NULL,
      code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      project_name TEXT NOT NULL,
      developer_name TEXT NOT NULL,
      unit_code TEXT NOT NULL,
      area_sqm INTEGER NOT NULL DEFAULT 180,
      paid_amount REAL NOT NULL,
      contract_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'owned',
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      gps_address TEXT NOT NULL,
      gps_accuracy_meters REAL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      property_id INTEGER NOT NULL,
      developer_name TEXT NOT NULL,
      request_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'in_review',
      current_step INTEGER NOT NULL DEFAULT 1,
      total_steps INTEGER NOT NULL DEFAULT 5,
      paid_amount REAL NOT NULL,
      asking_price REAL,
      resale_channel TEXT,
      return_reason TEXT,
      notes TEXT,
      contract_date TEXT,
      latitude REAL,
      longitude REAL,
      gps_address TEXT,
      created_label TEXT NOT NULL DEFAULT 'اليوم',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS request_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL,
      doc_type TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_size_kb INTEGER NOT NULL DEFAULT 250,
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resale_offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER NOT NULL,
      request_id INTEGER,
      buyer_initial TEXT NOT NULL,
      buyer_name TEXT NOT NULL,
      verified_buyer INTEGER NOT NULL DEFAULT 1,
      offer_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
      FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      request_code TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  const existingUser = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get('ahmed@example.com') as { id: number } | undefined;

  if (!existingUser) {
    // Seed realistic demo user matching the 12-screen Aqar-Back PDF
    const insertUser = db.prepare(`
      INSERT INTO users (full_name, phone, email, password_hash, verified, notifications_enabled, language)
      VALUES (?, ?, ?, ?, 1, 1, 'ar')
    `);
    const demoPass = process.env.DEMO_USER_PASSWORD || 'AqarBack@2026';
    const userRes = insertUser.run(
      'أحمد محمود',
      '+20 100 548 9210',
      'ahmed@example.com',
      hashPassword(demoPass)
    );
    const userId = Number(userRes.lastInsertRowid);

    const insertProp = db.prepare(`
      INSERT INTO properties (
        user_id, title, project_name, developer_name, unit_code, area_sqm,
        paid_amount, contract_date, status, latitude, longitude, gps_address, gps_accuracy_meters
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const prop1 = insertProp.run(
      userId,
      'فيلا ٣ غرف',
      'بالم هيلز أكتوبر',
      'بالم هيلز للتعمير',
      '12-407',
      285,
      2100000,
      '2023-03-15',
      'returning',
      30.0444,
      30.9821,
      'الشيخ زايد - بالم هيلز، الجيزة',
      12
    );

    const prop2 = insertProp.run(
      userId,
      'شقة غرفتان',
      'مدينتي B11',
      'مجموعة طلعت مصطفى',
      '05-112',
      142,
      2250000,
      '2022-08-10',
      'for_sale',
      30.0956,
      31.6408,
      'مدينتي - شرق القاهرة، القاهرة',
      15
    );

    const prop3 = insertProp.run(
      userId,
      'مكتب ١٢٠ م',
      'ميفيدا بيزنس بارك',
      'إعمار مصر',
      '08-304',
      120,
      1850000,
      '2021-11-20',
      'returned',
      30.0074,
      31.4913,
      'التجمع الخامس - القاهرة الجديدة، القاهرة',
      10
    );

    const p1Id = Number(prop1.lastInsertRowid);
    const p2Id = Number(prop2.lastInsertRowid);
    const p3Id = Number(prop3.lastInsertRowid);

    const insertReq = db.prepare(`
      INSERT INTO requests (
        code, user_id, property_id, developer_name, request_type, status,
        current_step, total_steps, paid_amount, asking_price, resale_channel,
        return_reason, notes, contract_date, latitude, longitude, gps_address, created_label
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const r1 = insertReq.run(
      '#AB-1042',
      userId,
      p1Id,
      'بالم هيلز للتعمير',
      'return',
      'in_review',
      3,
      5,
      2100000,
      null,
      null,
      'تأخر التسليم',
      'تجاوز الموعد التعاقدي للاستلام بأكثر من ٩ أشهر.',
      '2023-03-15',
      30.0444,
      30.9821,
      'الشيخ زايد - بالم هيلز، الجيزة',
      '٢٠ أكتوبر'
    );

    const r2 = insertReq.run(
      '#AB-1038',
      userId,
      p2Id,
      'مجموعة طلعت مصطفى',
      'resale',
      'offers_received',
      2,
      5,
      2250000,
      2400000,
      'developer',
      null,
      'وحدة بحري تطل على الحديقة المركزية.',
      '2022-08-10',
      30.0956,
      31.6408,
      'مدينتي - شرق القاهرة، القاهرة',
      '١٤ أكتوبر'
    );

    const r3 = insertReq.run(
      '#AB-0987',
      userId,
      p3Id,
      'إعمار مصر',
      'return',
      'completed',
      5,
      5,
      1850000,
      null,
      null,
      'تعديل المخطط العام للمشروع',
      'تمت تسوية المبلغ بالكامل واستلام المخالصة.',
      '2021-11-20',
      30.0074,
      31.4913,
      'التجمع الخامس - القاهرة الجديدة، القاهرة',
      '٣٠ سبتمبر'
    );

    const r1Id = Number(r1.lastInsertRowid);
    const r2Id = Number(r2.lastInsertRowid);
    const r3Id = Number(r3.lastInsertRowid);

    const insertDoc = db.prepare(`
      INSERT INTO request_documents (request_id, doc_type, file_name, file_size_kb)
      VALUES (?, ?, ?, ?)
    `);
    insertDoc.run(r1Id, 'sale_contract', 'عقد_البيع_407-12.pdf', 840);
    insertDoc.run(r1Id, 'payment_receipts', 'إيصالات_السداد_2023.pdf', 512);
    insertDoc.run(r1Id, 'national_id', 'بطاقة_الهوية_الوطنية.jpg', 295);

    insertDoc.run(r3Id, 'sale_contract', 'عقد_مكتب_304-08.pdf', 780);
    insertDoc.run(r3Id, 'payment_receipts', 'كشف_حساب_الدفعات.pdf', 440);
    insertDoc.run(r3Id, 'national_id', 'صورة_الهوية.jpg', 310);

    const insertOffer = db.prepare(`
      INSERT INTO resale_offers (property_id, request_id, buyer_initial, buyer_name, verified_buyer, offer_amount, status)
      VALUES (?, ?, ?, ?, 1, ?, 'pending')
    `);
    insertOffer.run(p2Id, r2Id, 'م', 'محمد السيد', 2350000);
    insertOffer.run(p2Id, r2Id, 'س', 'سارة عبد الرحمن', 2280000);
  }
}
