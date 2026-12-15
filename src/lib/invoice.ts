import { all, one } from "./db";

export type Invoice = {
  id: number; invoice_no: string; status: string; subtotal: number; voucher_code: string | null;
  voucher_discount: number; cash_paid: number; total_amount: number; created_at: string; paid_at: string;
  customer: string; phone: string | null; cashier: string;
  items: { id: number; item_type: string; item_name: string; duration_minutes: number | null; price: number; therapist: string }[];
};

export function getInvoice(id: number): Invoice | undefined {
  const t = one<Omit<Invoice, "items">>(
    `SELECT t.id, t.invoice_no, t.status, t.subtotal, t.voucher_code, t.voucher_discount, t.cash_paid, t.total_amount,
        t.created_at, t.paid_at, c.name AS customer, c.phone, u.full_name AS cashier
     FROM transactions t JOIN customers c ON c.id=t.customer_id JOIN users u ON u.id=t.cashier_id WHERE t.id=?`, id,
  );
  if (!t) return undefined;
  const items = all<Invoice["items"][number]>(
    `SELECT ti.id, ti.item_type, ti.item_name, ti.duration_minutes, ti.price, th.name AS therapist
     FROM transaction_items ti JOIN therapists th ON th.id=ti.therapist_id WHERE ti.transaction_id=? ORDER BY ti.id`, id,
  );
  return { ...t, items };
}
