import Link from "next/link";
import { CheckCircle2, History, Hourglass, UserRound, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { rupiah, todayStr } from "@/lib/format";
import { createBill, quickRegisterBill, registerCustomerFromPos } from "@/actions/pos";
import PosLobby, { type CustomerOption, type OpenBillCard, type RecentPaidRow } from "@/components/pos-lobby";
import { Flash, PageHeader, btn, readSP, type SP } from "@/components/ui";

export default async function PosPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const { get, error, ok } = await readSP(searchParams);
  const q = (get("q") ?? "").trim();
  const initialTab = get("tab") === "add" ? "add" : "search";
  const selectedId = Number(get("selected") ?? 0) || null;
  const today = todayStr();

  // Ringkasan operasional meja kasir hari ini
  const todayStats = one<{ paid_count: number; cash_in: number }>(
    `SELECT COUNT(*) AS paid_count, COALESCE(SUM(cash_paid), 0) AS cash_in
     FROM transactions WHERE status='paid' AND substr(paid_at,1,10)=?`,
    today,
  )!;

  const therapists = all<{ id: number; therapist_code: string; name: string; status: "available" | "busy" | "off" }>(
    "SELECT id, therapist_code, name, status FROM therapists WHERE is_active=1 ORDER BY CASE status WHEN 'available' THEN 0 WHEN 'busy' THEN 1 ELSE 2 END, name",
  );
  const availCount = therapists.filter((t) => t.status === "available").length;
  const busyCount = therapists.filter((t) => t.status === "busy").length;

  // Daftar sesi terapi berjalan (Open Bill)
  const rawBills = all<{
    id: number;
    invoice_no: string;
    customer_id: number;
    customer_name: string;
    customer_code: string;
    customer_phone: string | null;
    subtotal: number;
    created_at: string;
  }>(
    `SELECT t.id, t.invoice_no, t.customer_id, c.name AS customer_name, c.customer_code, c.phone AS customer_phone,
        t.subtotal, t.created_at
     FROM transactions t
     JOIN customers c ON c.id = t.customer_id
     WHERE t.status = 'draft'
     ORDER BY t.created_at DESC`,
  );

  const rawBillItems = all<{
    id: number;
    transaction_id: number;
    item_type: "package" | "addon";
    item_name: string;
    duration_minutes: number | null;
    therapist_name: string;
    price: number;
  }>(
    `SELECT ti.id, ti.transaction_id, ti.item_type, ti.item_name, ti.duration_minutes,
        th.name AS therapist_name, ti.price
     FROM transaction_items ti
     JOIN transactions t ON t.id = ti.transaction_id
     JOIN therapists th ON th.id = ti.therapist_id
     WHERE t.status = 'draft'
     ORDER BY ti.id`,
  );

  const openBills: OpenBillCard[] = rawBills.map((b) => ({
    ...b,
    items: rawBillItems.filter((i) => i.transaction_id === b.id),
  }));
  const runningSubtotal = openBills.reduce((acc, b) => acc + b.subtotal, 0);

  // Transaksi lunas hari ini untuk cetak ulang cepat
  const recentPaid = all<RecentPaidRow>(
    `SELECT t.id, t.invoice_no, c.name AS customer_name, t.total_amount, t.voucher_discount, t.paid_at,
        (SELECT COUNT(*) FROM transaction_items ti WHERE ti.transaction_id = t.id) AS item_count
     FROM transactions t
     JOIN customers c ON c.id = t.customer_id
     WHERE t.status = 'paid' AND substr(t.paid_at,1,10) = ?
     ORDER BY t.paid_at DESC LIMIT 10`,
    today,
  );

  // Daftar customer untuk pencarian instan (client-side live search)
  const customers = all<{
    id: number;
    customer_code: string;
    name: string;
    phone: string | null;
    notes: string | null;
    visits: number;
  }>(
    `SELECT c.id, c.customer_code, c.name, c.phone, c.notes,
        (SELECT COUNT(*) FROM transactions t WHERE t.customer_id = c.id AND t.status = 'paid') AS visits
     FROM customers c
     ORDER BY c.id DESC LIMIT 300`,
  );

  const activeByCustomer = new Map(openBills.map((b) => [b.customer_id, b]));
  const customerOptions: CustomerOption[] = customers.map((c) => {
    const active = activeByCustomer.get(c.id);
    return {
      id: c.id,
      customer_code: c.customer_code,
      name: c.name,
      phone: c.phone,
      notes: c.notes,
      visits: c.visits,
      active_bill_id: active?.id ?? null,
      active_invoice_no: active?.invoice_no ?? null,
    };
  });

  const statusDot: Record<string, string> = {
    available: "bg-emerald-500",
    busy: "bg-spa-accent",
    off: "bg-stone-400",
  };
  const statusLabel: Record<string, string> = {
    available: "Tersedia",
    busy: "Bertugas",
    off: "Libur",
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Terminal Kasir (Point of Sale)"
        subtitle="Kelola sesi terapi berjalan (Open Bill), pencarian pelanggan, dan finalisasi pembayaran."
      >
        <Link href="/transactions" className={btn.outline}>
          <History className="h-4 w-4" /> Riwayat Invoice
        </Link>
      </PageHeader>

      <Flash error={error} ok={ok} />

      {/* BAR INDIKATOR OPERASIONAL MEJA KASIR */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-spa-border bg-spa-surface p-4 shadow-[0_1px_2px_rgba(62,39,35,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-spa-muted">Sesi Berjalan</span>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-spa-accent/20 text-[#8a5f0a]">
              <Hourglass className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-spa-text">{openBills.length}</p>
          <p className="mt-0.5 text-[11px] text-spa-muted">
            Estimasi {rupiah(runningSubtotal)}
          </p>
        </div>

        <div className="rounded-xl border border-spa-border bg-spa-surface p-4 shadow-[0_1px_2px_rgba(62,39,35,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-spa-muted">Terapis Siap</span>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
              <UserRound className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-spa-text">
            {availCount} <span className="text-sm font-semibold text-spa-muted">/ {therapists.length}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-spa-muted">{busyCount} sedang bertugas</p>
        </div>

        <div className="rounded-xl border border-spa-border bg-spa-surface p-4 shadow-[0_1px_2px_rgba(62,39,35,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-spa-muted">Lunas Hari Ini</span>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-spa-canvas text-spa-primary">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-spa-text">{todayStats.paid_count}</p>
          <p className="mt-0.5 text-[11px] text-spa-muted">Invoice selesai hari ini</p>
        </div>

        <div className="rounded-xl border border-spa-primary bg-spa-primary p-4 text-white shadow-[0_1px_2px_rgba(62,39,35,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white/75">Kas Masuk Hari Ini</span>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-spa-accent text-spa-primary">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-extrabold sm:text-2xl">{rupiah(todayStats.cash_in)}</p>
          <p className="mt-0.5 text-[11px] text-white/65">Pembayaran tunai POS</p>
        </div>
      </section>

      {/* STRIP KETERSEDIAAN TERAPIS SEKILAS */}
      <section className="flex flex-wrap items-center gap-2 rounded-xl border border-spa-border bg-spa-surface px-4 py-2.5">
        <span className="mr-1 text-xs font-extrabold text-spa-text">Status Terapis:</span>
        {therapists.length === 0 ? (
          <span className="text-xs text-spa-muted">Belum ada terapis aktif.</span>
        ) : (
          therapists.map((t) => (
            <span
              key={t.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-spa-border bg-white px-2.5 py-1 text-xs font-semibold text-spa-text"
            >
              <span className={`h-2 w-2 rounded-full ${statusDot[t.status]}`} />
              {t.name}
              <span className="text-[10px] text-spa-muted">({statusLabel[t.status]})</span>
            </span>
          ))
        )}
      </section>

      {/* LOBI UTAMA POS: SESI BERJALAN (KIRI) & CARI/TAMBAH CUSTOMER TERPISAH (KANAN) */}
      <PosLobby
        openBills={openBills}
        recentPaid={recentPaid}
        customers={customerOptions}
        initialQuery={q}
        initialTab={initialTab}
        selectedCustomerId={selectedId}
        createBillAction={createBill}
        registerOnlyAction={registerCustomerFromPos}
        registerAndOpenAction={quickRegisterBill}
      />
    </div>
  );
}
