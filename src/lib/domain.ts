import { redirect } from "next/navigation";
import { all, one, run } from "./db";
import { addDays, nowStr, todayStr } from "./format";

export class UserError extends Error {}

/** Redirect kembali ke halaman dengan pesan galat/sukses. */
export function fail(path: string, message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}error=${encodeURIComponent(message)}`);
}

export function succeed(path: string, message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}ok=${encodeURIComponent(message)}`);
}

export const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
export const int = (v: FormDataEntryValue | null) => {
  const n = Math.round(Number(typeof v === "string" ? v.replace(/[^\d-]/g, "") : 0));
  return Number.isFinite(n) ? n : 0;
};

export function createCustomer(name: string, phone: string, notes: string) {
  const n = one<{ n: number }>("SELECT COALESCE(MAX(id),0)+1 AS n FROM customers")!.n;
  const code = "CST-" + String(n).padStart(4, "0");
  return run(
    "INSERT INTO customers (customer_code, name, phone, notes, created_at) VALUES (?,?,?,?,?)",
    code, name, phone || null, notes || null, nowStr(),
  ).id;
}

export function nextInvoiceNo() {
  const key = todayStr().replaceAll("-", "");
  const n = one<{ c: number }>("SELECT COUNT(*) AS c FROM transactions WHERE invoice_no LIKE ?", `INV-${key}-%`)!.c;
  return `INV-${key}-${String(n + 1).padStart(3, "0")}`;
}

export function recalcSubtotal(transactionId: number) {
  run(
    `UPDATE transactions SET
       subtotal = (SELECT COALESCE(SUM(price),0) FROM transaction_items WHERE transaction_id = ?),
       total_amount = (SELECT COALESCE(SUM(price),0) FROM transaction_items WHERE transaction_id = ?)
     WHERE id = ? AND status = 'draft'`,
    transactionId, transactionId, transactionId,
  );
}

/** Kembalikan terapis menjadi tersedia jika tidak lagi memegang item pada invoice sementara mana pun. */
export function releaseTherapist(therapistId: number) {
  const busy = one(
    `SELECT 1 AS x FROM transaction_items ti JOIN transactions t ON t.id = ti.transaction_id
     WHERE ti.therapist_id = ? AND t.status = 'draft' LIMIT 1`,
    therapistId,
  );
  if (!busy) run("UPDATE therapists SET status='available' WHERE id = ? AND status = 'busy'", therapistId);
}

export function genVoucherCode(prefix: string) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 20; attempt++) {
    let s = "";
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    const code = `${prefix}-${s}`;
    if (!one("SELECT 1 AS x FROM vouchers WHERE voucher_code = ?", code)) return code;
  }
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

export function expireVouchers() {
  run("UPDATE vouchers SET status='expired' WHERE status='active' AND expired_at IS NOT NULL AND expired_at < ?", todayStr());
}

export function therapistsForSelect() {
  return all<{ id: number; name: string; status: string }>(
    "SELECT id, name, status FROM therapists WHERE is_active = 1 ORDER BY name",
  );
}

export { addDays };
