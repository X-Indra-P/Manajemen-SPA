import { all, one } from "./db";
import { addMonths, growth, monthStr, todayStr, addDays } from "./format";
import { expireVouchers } from "./domain";

export type Row = Record<string, unknown>;

export function getDashboard() {
  expireVouchers();
  const today = todayStr();
  const month = monthStr();
  const prev = addMonths(month, -1);

  const paidToday = one<{ c: number; s: number }>(
    "SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS s FROM transactions WHERE status='paid' AND substr(paid_at,1,10)=?", today,
  )!;
  const yesterday = one<{ c: number; s: number }>(
    "SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS s FROM transactions WHERE status='paid' AND substr(paid_at,1,10)=?", addDays(today, -1),
  )!;
  const openBills = one<{ c: number }>("SELECT COUNT(*) AS c FROM transactions WHERE status='draft'")!.c;
  const newCustToday = one<{ c: number }>("SELECT COUNT(*) AS c FROM customers WHERE substr(created_at,1,10)=?", today)!.c;
  const totalCustomers = one<{ c: number }>("SELECT COUNT(*) AS c FROM customers")!.c;
  const services = one<{ c: number }>(
    "SELECT (SELECT COUNT(*) FROM packages WHERE is_active=1) + (SELECT COUNT(*) FROM addons WHERE is_active=1) AS c",
  )!.c;
  const therapistStats = one<{ total: number; avail: number; busy: number }>(
    `SELECT COUNT(*) AS total,
       SUM(CASE WHEN status='available' THEN 1 ELSE 0 END) AS avail,
       SUM(CASE WHEN status='busy' THEN 1 ELSE 0 END) AS busy
     FROM therapists WHERE is_active=1`,
  )!;

  const monthAgg = (m: string) =>
    one<{ c: number; s: number }>(
      "SELECT COUNT(*) AS c, COALESCE(SUM(total_amount),0) AS s FROM transactions WHERE status='paid' AND substr(paid_at,1,7)=?", m,
    )!;
  const months = [addMonths(month, -2), prev, month].map((m) => ({ month: m, ...monthAgg(m) }));
  const cur = months[2];
  const last = months[1];
  const maxRev = Math.max(...months.map((m) => m.s), 1);

  const topTherapists = all<{ name: string; code: string; sessions: number; revenue: number }>(
    `SELECT t.name, t.therapist_code AS code, COUNT(ti.id) AS sessions, COALESCE(SUM(ti.price),0) AS revenue
     FROM transaction_items ti
     JOIN transactions x ON x.id = ti.transaction_id AND x.status='paid' AND substr(x.paid_at,1,7)=?
     JOIN therapists t ON t.id = ti.therapist_id
     GROUP BY t.id ORDER BY revenue DESC LIMIT 4`, month,
  );

  const pendingBonus = one<{ c: number; s: number }>(
    "SELECT COUNT(DISTINCT therapist_id || period_month) AS c, COALESCE(SUM(amount),0) AS s FROM therapist_bonuses WHERE approval_status IN ('pending','approved')",
  )!;
  const expiringVouchers = one<{ c: number }>(
    "SELECT COUNT(*) AS c FROM vouchers WHERE status='active' AND expired_at IS NOT NULL AND expired_at BETWEEN ? AND ?", today, addDays(today, 7),
  )!.c;

  const activity = all<{ at: string; kind: string; title: string; detail: string }>(
    `SELECT * FROM (
       SELECT t.paid_at AS at, 'paid' AS kind, c.name || ' melunasi ' || t.invoice_no AS title, CAST(t.total_amount AS TEXT) AS detail
         FROM transactions t JOIN customers c ON c.id=t.customer_id WHERE t.status='paid'
       UNION ALL
       SELECT t.created_at, 'open', 'Sesi terapi dimulai untuk ' || c.name, t.invoice_no
         FROM transactions t JOIN customers c ON c.id=t.customer_id WHERE t.status='draft'
       UNION ALL
       SELECT created_at, 'customer', cu.name || ' terdaftar sebagai customer baru', cu.customer_code FROM customers cu
       UNION ALL
       SELECT used_at, 'voucher', 'Voucher ' || voucher_code || ' digunakan', CAST(nominal_value AS TEXT) FROM vouchers WHERE used_at IS NOT NULL
     ) ORDER BY at DESC LIMIT 6`,
  );

  return {
    paidToday, yesterday, openBills, newCustToday, totalCustomers, services, therapistStats,
    months, cur, last, maxRev, topTherapists, pendingBonus, expiringVouchers, activity,
    monthGrowth: growth(cur.s, last.s),
    orderGrowth: growth(cur.c, last.c),
    revenue3: months.reduce((s, m) => s + m.s, 0),
    orders3: months.reduce((s, m) => s + m.c, 0),
  };
}
