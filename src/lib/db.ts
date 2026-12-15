import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { seedSampleData, seedUsers } from "./seed";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','kasir')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS therapists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  therapist_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','busy','off')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  package_name TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL,
  price INTEGER NOT NULL,
  base_bonus INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS addons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  addon_name TEXT NOT NULL,
  price INTEGER NOT NULL,
  addon_bonus INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_no TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  cashier_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','paid')),
  subtotal INTEGER NOT NULL DEFAULT 0,
  voucher_code TEXT,
  voucher_discount INTEGER NOT NULL DEFAULT 0,
  cash_paid INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  paid_at TEXT
);
CREATE TABLE IF NOT EXISTS transaction_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transaction_id INTEGER NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('package','addon')),
  item_id INTEGER NOT NULL,
  item_name TEXT NOT NULL,
  duration_minutes INTEGER,
  therapist_id INTEGER NOT NULL REFERENCES therapists(id),
  price INTEGER NOT NULL,
  bonus_amount INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS vouchers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  voucher_code TEXT NOT NULL UNIQUE,
  source_type TEXT NOT NULL CHECK (source_type IN ('sold','reward')),
  nominal_value INTEGER NOT NULL,
  sell_price INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','used','expired')),
  expired_at TEXT,
  customer_id INTEGER REFERENCES customers(id),
  created_at TEXT NOT NULL,
  used_at TEXT
);
CREATE TABLE IF NOT EXISTS therapist_bonuses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  therapist_id INTEGER NOT NULL REFERENCES therapists(id),
  transaction_item_id INTEGER NOT NULL REFERENCES transaction_items(id) ON DELETE CASCADE,
  period_month TEXT NOT NULL,
  amount INTEGER NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending','approved','paid')),
  paid_at TEXT
);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount INTEGER NOT NULL,
  expense_date TEXT NOT NULL,
  recorded_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS loyalty_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  is_enabled INTEGER NOT NULL DEFAULT 1,
  min_transaction_amount INTEGER NOT NULL DEFAULT 500000,
  reward_nominal INTEGER NOT NULL DEFAULT 50000,
  validity_days INTEGER NOT NULL DEFAULT 30
);
CREATE INDEX IF NOT EXISTS idx_tx_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_tx_paid ON transactions(paid_at);
CREATE INDEX IF NOT EXISTS idx_items_tx ON transaction_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_bonus_period ON therapist_bonuses(period_month, therapist_id);
`;

const g = globalThis as unknown as { __spaDb?: DatabaseSync };

function resolveDbDir(): string {
  if (process.env.SPA_DB_DIR) {
    fs.mkdirSync(process.env.SPA_DB_DIR, { recursive: true });
    return process.env.SPA_DB_DIR;
  }
  if (process.env.VERCEL) {
    const tmpDir = path.join(os.tmpdir(), "spa-data");
    fs.mkdirSync(tmpDir, { recursive: true });
    return tmpDir;
  }
  try {
    const localDir = path.join(process.cwd(), "data");
    fs.mkdirSync(localDir, { recursive: true });
    fs.accessSync(localDir, fs.constants.W_OK);
    return localDir;
  } catch {
    const tmpDir = path.join(os.tmpdir(), "spa-data");
    fs.mkdirSync(tmpDir, { recursive: true });
    return tmpDir;
  }
}

export function getDb(): DatabaseSync {
  if (!g.__spaDb) {
    const dir = resolveDbDir();
    const db = new DatabaseSync(path.join(dir, "spa-management.sqlite"));
    const journalMode = process.env.VERCEL ? "DELETE" : "WAL";
    db.exec(`PRAGMA journal_mode = ${journalMode}; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;`);
    db.exec(SCHEMA);
    const hasDuplicateDraft = db
      .prepare(
        "SELECT 1 AS x FROM transactions WHERE status='draft' GROUP BY customer_id HAVING COUNT(*) > 1 LIMIT 1",
      )
      .get();
    if (!hasDuplicateDraft) {
      db.exec(
        "CREATE UNIQUE INDEX IF NOT EXISTS idx_tx_one_draft_per_customer ON transactions(customer_id) WHERE status = 'draft'",
      );
    }
    db.exec("INSERT OR IGNORE INTO loyalty_settings (id) VALUES (1)");
    const count = db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number };
    if (count.c === 0) {
      db.exec("BEGIN IMMEDIATE");
      try {
        seedUsers(db);
        seedSampleData(db);
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    }
    g.__spaDb = db;
  }
  return g.__spaDb;
}

type Param = SQLInputValue;

export function all<T = Record<string, unknown>>(sql: string, ...p: Param[]): T[] {
  return getDb()
    .prepare(sql)
    .all(...p)
    .map((r) => ({ ...r })) as T[];
}

export function one<T = Record<string, unknown>>(sql: string, ...p: Param[]): T | undefined {
  const r = getDb().prepare(sql).get(...p);
  return r ? ({ ...r } as T) : undefined;
}

export function run(sql: string, ...p: Param[]) {
  const r = getDb().prepare(sql).run(...p);
  return { changes: Number(r.changes), id: Number(r.lastInsertRowid) };
}

export function tx<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    db.exec("COMMIT");
    return r;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
