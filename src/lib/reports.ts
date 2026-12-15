import { all, one } from "./db";
import { addMonths, monthStr, todayStr } from "./format";
import { expireVouchers } from "./domain";

export function defaultRange(from?: string, to?: string) {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  const today = todayStr();
  return {
    from: from && re.test(from) ? from : `${monthStr()}-01`,
    to: to && re.test(to) ? to : today,
  };
}

export function financeSummary(from: string, to: string) {
  const incomeTx = one<{ s: number; c: number }>(
    "SELECT COALESCE(SUM(cash_paid),0) AS s, COUNT(*) AS c FROM transactions WHERE status='paid' AND substr(paid_at,1,10) BETWEEN ? AND ?", from, to,
  )!;
  const incomeVoucher = one<{ s: number; c: number }>(
    "SELECT COALESCE(SUM(sell_price),0) AS s, COUNT(*) AS c FROM vouchers WHERE source_type='sold' AND substr(created_at,1,10) BETWEEN ? AND ?", from, to,
  )!;
  const expenses = one<{ s: number; c: number }>(
    "SELECT COALESCE(SUM(amount),0) AS s, COUNT(*) AS c FROM expenses WHERE expense_date BETWEEN ? AND ?", from, to,
  )!;
  const byCategory = all<{ category: string; s: number }>(
    "SELECT category, SUM(amount) AS s FROM expenses WHERE expense_date BETWEEN ? AND ? GROUP BY category ORDER BY s DESC", from, to,
  );
  const income = incomeTx.s + incomeVoucher.s;
  return { incomeTx, incomeVoucher, expenses, byCategory, income, net: income - expenses.s };
}

export type CashRow = { date: string; kind: "in" | "out"; category: string; description: string; amount: number; id?: number };

export function cashbook(from: string, to: string): CashRow[] {
  const inTx = all<CashRow>(
    `SELECT substr(t.paid_at,1,10) AS date, 'in' AS kind, 'Transaksi POS' AS category,
        t.invoice_no || ' — ' || c.name AS description, t.cash_paid AS amount
     FROM transactions t JOIN customers c ON c.id=t.customer_id
     WHERE t.status='paid' AND substr(t.paid_at,1,10) BETWEEN ? AND ? AND t.cash_paid > 0`, from, to,
  );
  const inV = all<CashRow>(
    `SELECT substr(created_at,1,10) AS date, 'in' AS kind, 'Penjualan Voucher' AS category,
        'Voucher ' || voucher_code AS description, sell_price AS amount
     FROM vouchers WHERE source_type='sold' AND sell_price > 0 AND substr(created_at,1,10) BETWEEN ? AND ?`, from, to,
  );
  const out = all<CashRow>(
    `SELECT expense_date AS date, 'out' AS kind, category, description, amount, id
     FROM expenses WHERE expense_date BETWEEN ? AND ?`, from, to,
  );
  return [...inTx, ...inV, ...out].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function transactionReport(from: string, to: string) {
  return all<{ invoice_no: string; paid_at: string; customer: string; cashier: string; subtotal: number; voucher_discount: number; total_amount: number }>(
    `SELECT t.invoice_no, t.paid_at, c.name AS customer, u.full_name AS cashier, t.subtotal, t.voucher_discount, t.total_amount
     FROM transactions t JOIN customers c ON c.id=t.customer_id JOIN users u ON u.id=t.cashier_id
     WHERE t.status='paid' AND substr(t.paid_at,1,10) BETWEEN ? AND ? ORDER BY t.paid_at`, from, to,
  );
}

export function voucherReport(from: string, to: string) {
  expireVouchers();
  const issued = all<{ voucher_code: string; source_type: string; nominal_value: number; sell_price: number; status: string; created_at: string; used_at: string | null; expired_at: string | null; customer: string | null }>(
    `SELECT v.voucher_code, v.source_type, v.nominal_value, v.sell_price, v.status, v.created_at, v.used_at, v.expired_at, c.name AS customer
     FROM vouchers v LEFT JOIN customers c ON c.id=v.customer_id
     WHERE substr(v.created_at,1,10) BETWEEN ? AND ? OR substr(COALESCE(v.used_at,''),1,10) BETWEEN ? AND ?
     ORDER BY v.created_at`, from, to, from, to,
  );
  return issued;
}

export function bonusReport(from: string, to: string) {
  const f = from.slice(0, 7);
  const t = to.slice(0, 7);
  return all<{ period_month: string; therapist: string; items: number; total: number; pending: number; approved: number; paid: number }>(
    `SELECT b.period_month, th.name AS therapist, COUNT(*) AS items, SUM(b.amount) AS total,
        SUM(CASE WHEN approval_status='pending' THEN amount ELSE 0 END) AS pending,
        SUM(CASE WHEN approval_status='approved' THEN amount ELSE 0 END) AS approved,
        SUM(CASE WHEN approval_status='paid' THEN amount ELSE 0 END) AS paid
     FROM therapist_bonuses b JOIN therapists th ON th.id=b.therapist_id
     WHERE b.period_month BETWEEN ? AND ?
     GROUP BY b.period_month, b.therapist_id ORDER BY b.period_month, th.name`, f, t,
  );
}

export { addMonths };
