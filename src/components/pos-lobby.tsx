"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight, CheckCircle2, Clock, Download, FileText, Hourglass, Lock, Phone, ReceiptText,
  Search, Sparkles, StickyNote, UserCheck, UserPlus, UserRound, X,
} from "lucide-react";
import { fmtDateTime, rupiah, timeAgo } from "@/lib/format";
import { Badge, Empty, Field, btn, input } from "@/components/ui";

export type OpenBillCard = {
  id: number;
  invoice_no: string;
  customer_id: number;
  customer_name: string;
  customer_code: string;
  customer_phone: string | null;
  subtotal: number;
  created_at: string;
  items: {
    id: number;
    item_type: "package" | "addon";
    item_name: string;
    duration_minutes: number | null;
    therapist_name: string;
    price: number;
  }[];
};

export type RecentPaidRow = {
  id: number;
  invoice_no: string;
  customer_name: string;
  total_amount: number;
  voucher_discount: number;
  paid_at: string;
  item_count: number;
};

export type CustomerOption = {
  id: number;
  customer_code: string;
  name: string;
  phone: string | null;
  notes: string | null;
  visits: number;
  active_bill_id: number | null;
  active_invoice_no: string | null;
};

export default function PosLobby({
  openBills,
  recentPaid,
  customers,
  initialQuery,
  initialTab,
  selectedCustomerId,
  createBillAction,
  registerOnlyAction,
  registerAndOpenAction,
}: {
  openBills: OpenBillCard[];
  recentPaid: RecentPaidRow[];
  customers: CustomerOption[];
  initialQuery: string;
  initialTab: "search" | "add";
  selectedCustomerId: number | null;
  createBillAction: (formData: FormData) => Promise<void>;
  registerOnlyAction: (formData: FormData) => Promise<void>;
  registerAndOpenAction: (formData: FormData) => Promise<void>;
}) {
  const [customerMode, setCustomerMode] = useState<"search" | "add">(initialTab);
  const [leftTab, setLeftTab] = useState<"open" | "paid">("open");
  const [query, setQuery] = useState(initialQuery);
  const [billFilter, setBillFilter] = useState("");
  const [prefillName, setPrefillName] = useState("");

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = customers;
    if (q) {
      list = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.phone ?? "").toLowerCase().includes(q) ||
          c.customer_code.toLowerCase().includes(q),
      );
    } else if (selectedCustomerId) {
      const picked = customers.find((c) => c.id === selectedCustomerId);
      if (picked) {
        list = [picked, ...customers.filter((c) => c.id !== selectedCustomerId)];
      }
    }
    return list.slice(0, 8);
  }, [customers, query, selectedCustomerId]);

  const filteredBills = useMemo(() => {
    const q = billFilter.trim().toLowerCase();
    if (!q) return openBills;
    return openBills.filter(
      (b) =>
        b.customer_name.toLowerCase().includes(q) ||
        b.invoice_no.toLowerCase().includes(q) ||
        (b.customer_phone ?? "").toLowerCase().includes(q) ||
        b.items.some((i) => i.therapist_name.toLowerCase().includes(q)),
    );
  }, [openBills, billFilter]);

  const switchToAddWithQuery = () => {
    const trimmed = query.trim();
    const isLikelyPhone = /^[0-9+\-\s]+$/.test(trimmed);
    setPrefillName(isLikelyPhone ? "" : trimmed);
    setCustomerMode("add");
  };

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      {/* PANEL KIRI: SESI BERJALAN & RIWAYAT HARI INI */}
      <section className="rounded-xl border border-spa-border bg-spa-surface shadow-[0_1px_3px_rgba(62,39,35,0.06)] xl:col-span-7">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-spa-border/80 px-5 py-4">
          <div className="inline-flex rounded-lg border border-spa-border bg-spa-canvas p-1">
            <button
              type="button"
              onClick={() => setLeftTab("open")}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-extrabold transition ${
                leftTab === "open"
                  ? "bg-spa-primary text-white shadow-xs"
                  : "text-spa-text hover:bg-white/60"
              }`}
            >
              <Hourglass className="h-3.5 w-3.5" />
              Sesi Berjalan
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  leftTab === "open" ? "bg-spa-accent text-spa-primary" : "bg-white text-spa-text"
                }`}
              >
                {openBills.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("paid")}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-extrabold transition ${
                leftTab === "paid"
                  ? "bg-spa-primary text-white shadow-xs"
                  : "text-spa-text hover:bg-white/60"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Selesai Hari Ini
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  leftTab === "paid" ? "bg-spa-accent text-spa-primary" : "bg-white text-spa-text"
                }`}
              >
                {recentPaid.length}
              </span>
            </button>
          </div>

          {leftTab === "open" && openBills.length > 0 && (
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-spa-muted" />
              <input
                value={billFilter}
                onChange={(e) => setBillFilter(e.target.value)}
                placeholder="Filter invoice / tamu / terapis"
                className="w-full rounded-lg border border-spa-border bg-white py-1.5 pl-8 pr-7 text-xs text-spa-text placeholder:text-spa-muted/70 focus:border-spa-accent focus:outline-none"
              />
              {billFilter && (
                <button
                  type="button"
                  aria-label="Bersihkan filter"
                  onClick={() => setBillFilter("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-spa-muted hover:text-spa-text"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </header>

        <div className="p-5">
          {leftTab === "open" ? (
            filteredBills.length === 0 ? (
              <Empty>
                {openBills.length === 0
                  ? "Belum ada sesi terapi yang sedang berjalan. Pilih customer di panel kanan untuk membuka invoice baru."
                  : "Tidak ada sesi berjalan yang cocok dengan kata kunci filter."}
              </Empty>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredBills.map((b) => {
                  const totalDuration = b.items.reduce((acc, it) => acc + (it.duration_minutes ?? 0), 0);
                  return (
                    <Link
                      key={b.id}
                      href={`/pos/${b.id}`}
                      className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-spa-border bg-white transition hover:-translate-y-0.5 hover:border-spa-accent hover:shadow-md"
                    >
                      <div className="h-1.5 w-full bg-gradient-to-r from-spa-primary via-spa-accent to-spa-primary" />
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-spa-canvas px-2 py-0.5 text-[11px] font-extrabold text-spa-primary">
                                {b.invoice_no}
                              </span>
                              {totalDuration > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-spa-muted">
                                  <Clock className="h-3 w-3" /> {totalDuration} mnt
                                </span>
                              )}
                            </div>
                            <h3 className="mt-2 truncate text-base font-extrabold text-spa-text">
                              {b.customer_name}
                            </h3>
                            <p className="text-xs text-spa-muted">
                              {b.customer_code}
                              {b.customer_phone ? ` • ${b.customer_phone}` : ""}
                            </p>
                          </div>
                          <Badge tone="gold">Aktif • {timeAgo(b.created_at)}</Badge>
                        </div>

                        <div className="mt-3.5 rounded-lg border border-spa-border/70 bg-spa-canvas/45 p-2.5">
                          {b.items.length === 0 ? (
                            <p className="py-2 text-center text-xs italic text-spa-muted">
                              Belum ada paket dipilih — klik untuk memilih layanan
                            </p>
                          ) : (
                            <ul className="space-y-1.5">
                              {b.items.map((it) => (
                                <li
                                  key={it.id}
                                  className="flex items-start justify-between gap-2 border-b border-spa-border/50 pb-1.5 text-xs last:border-b-0 last:pb-0"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-bold text-spa-text">{it.item_name}</p>
                                    <p className="flex items-center gap-1 text-[11px] text-spa-muted">
                                      <UserRound className="h-3 w-3 shrink-0 text-spa-primary" />
                                      <span className="truncate">{it.therapist_name}</span>
                                      <span>•</span>
                                      <span>
                                        {it.item_type === "package"
                                          ? `${it.duration_minutes}m`
                                          : "Add-On"}
                                      </span>
                                    </p>
                                  </div>
                                  <span className="shrink-0 font-bold text-spa-text">
                                    {rupiah(it.price)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-spa-border/80 bg-spa-surface px-4 py-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-spa-muted">
                            Tagihan Sementara
                          </p>
                          <p className="text-lg font-extrabold text-spa-primary">
                            {rupiah(b.subtotal)}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-spa-primary px-3 py-2 text-xs font-bold text-white transition group-hover:bg-spa-accent group-hover:text-spa-text">
                          Kelola / Bayar
                          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )
          ) : recentPaid.length === 0 ? (
            <Empty>Belum ada transaksi yang diselesaikan hari ini.</Empty>
          ) : (
            <div className="space-y-2.5">
              {recentPaid.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-spa-border bg-white px-4 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-spa-primary">{r.invoice_no}</span>
                      <Badge tone="green">LUNAS</Badge>
                      <span className="text-xs text-spa-muted">{r.item_count} layanan</span>
                    </div>
                    <p className="mt-0.5 text-sm font-bold text-spa-text">{r.customer_name}</p>
                    <p className="text-[11px] text-spa-muted">{fmtDateTime(r.paid_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-base font-extrabold text-spa-text">
                        {rupiah(r.total_amount)}
                      </p>
                      {r.voucher_discount > 0 && (
                        <p className="text-[11px] text-emerald-700">
                          Hemat voucher {rupiah(r.voucher_discount)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/transactions/${r.id}`}
                        className={`${btn.outline} ${btn.sm}`}
                        title="Lihat & cetak invoice"
                      >
                        <FileText className="h-3.5 w-3.5" /> Struk
                      </Link>
                      <a
                        href={`/api/pdf/invoice/${r.id}`}
                        className={`${btn.gold} ${btn.sm}`}
                        title="Unduh PDF Invoice"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </a>
                    </div>
                  </div>
                </div>
              ))}
              <div className="pt-2 text-right">
                <Link
                  href="/transactions"
                  className="inline-flex items-center gap-1 text-xs font-bold text-spa-primary hover:underline"
                >
                  Lihat seluruh riwayat transaksi <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* PANEL KANAN: PEMISAHAN TEGAS CARI CUSTOMER vs TAMBAH CUSTOMER BARU */}
      <section className="rounded-xl border border-spa-border bg-spa-surface shadow-[0_1px_3px_rgba(62,39,35,0.06)] xl:col-span-5">
        <header className="border-b border-spa-border/80 px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-spa-text">Mulai Transaksi Kasir</h2>
              <p className="mt-0.5 text-xs text-spa-muted">
                Pilih mode pencarian pelanggan terdaftar atau registrasi tamu baru
              </p>
            </div>
            <ReceiptText className="h-5 w-5 text-spa-accent" />
          </div>

          {/* 2 TAB TERPISAH TEGAS */}
          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-spa-border bg-spa-canvas p-1.5">
            <button
              type="button"
              onClick={() => setCustomerMode("search")}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-extrabold transition ${
                customerMode === "search"
                  ? "bg-spa-primary text-white shadow-xs"
                  : "text-spa-text hover:bg-white/70"
              }`}
            >
              <Search className="h-4 w-4" />
              Cari Customer
            </button>
            <button
              type="button"
              onClick={() => setCustomerMode("add")}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-extrabold transition ${
                customerMode === "add"
                  ? "bg-spa-accent text-spa-text shadow-xs"
                  : "text-spa-text hover:bg-white/70"
              }`}
            >
              <UserPlus className="h-4 w-4" />
              + Customer Baru
            </button>
          </div>
        </header>

        <div className="p-5">
          {customerMode === "search" ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="pos-customer-search"
                  className="mb-1.5 block text-xs font-bold text-spa-text"
                >
                  Cari Pelanggan Terdaftar
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-spa-muted" />
                  <input
                    id="pos-customer-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ketik nama, nomor HP, atau kode CST..."
                    className={`${input} py-2.5 pl-10 pr-9`}
                    autoComplete="off"
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label="Hapus pencarian"
                      onClick={() => setQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-spa-muted hover:bg-spa-canvas hover:text-spa-text"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-spa-muted">
                  <span>
                    {query.trim()
                      ? `Menampilkan hasil pencarian untuk "${query.trim()}"`
                      : `Pelanggan terdaftar (${customers.length} total)`}
                  </span>
                  <button
                    type="button"
                    onClick={switchToAddWithQuery}
                    className="font-bold text-spa-primary hover:underline"
                  >
                    Belum terdaftar? + Tambah baru
                  </button>
                </div>
              </div>

              {filteredCustomers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-spa-border bg-spa-canvas/50 p-6 text-center">
                  <p className="text-sm font-bold text-spa-text">
                    Customer &ldquo;{query.trim()}&rdquo; belum ditemukan
                  </p>
                  <p className="mt-1 text-xs text-spa-muted">
                    Pastikan ejaan nama atau nomor telepon sudah benar, atau daftarkan sebagai
                    pelanggan baru.
                  </p>
                  <button
                    type="button"
                    onClick={switchToAddWithQuery}
                    className={`${btn.gold} mt-4`}
                  >
                    <UserPlus className="h-4 w-4" /> Daftarkan Customer Baru
                  </button>
                </div>
              ) : (
                <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
                  {filteredCustomers.map((c) => {
                    const isJustCreated = selectedCustomerId === c.id && !query.trim();
                    const inSession = c.active_bill_id !== null;
                    return (
                      <form
                        key={c.id}
                        action={createBillAction}
                        className={`rounded-xl border p-3.5 transition ${
                          inSession
                            ? "border-spa-accent/60 bg-spa-canvas/55"
                            : isJustCreated
                              ? "border-emerald-400 bg-emerald-50/50"
                              : "border-spa-border bg-white hover:border-spa-primary/60"
                        }`}
                      >
                        <input type="hidden" name="customer_id" value={c.id} />
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <span
                              className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg text-sm font-extrabold ${
                                inSession
                                  ? "bg-spa-border/70 text-spa-muted"
                                  : "bg-spa-primary text-spa-accent"
                              }`}
                            >
                              {c.name.slice(0, 1).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="truncate text-sm font-extrabold text-spa-text">
                                  {c.name}
                                </p>
                                {isJustCreated && <Badge tone="green">Baru disimpan</Badge>}
                                {inSession && (
                                  <Badge tone="gold">
                                    Sedang Sesi • {c.active_invoice_no}
                                  </Badge>
                                )}
                              </div>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-spa-muted">
                                <span className="font-semibold">{c.customer_code}</span>
                                {c.phone && (
                                  <span className="inline-flex items-center gap-1">
                                    <Phone className="h-3 w-3" /> {c.phone}
                                  </span>
                                )}
                                <span>• {c.visits}x kunjungan</span>
                              </p>
                              {inSession && (
                                <p className="mt-1 text-[11px] font-semibold text-[#8a5f0a]">
                                  Tidak dapat buka sesi baru sebelum sesi aktif selesai.
                                </p>
                              )}
                              {c.notes && (
                                <p className="mt-1.5 flex items-start gap-1 rounded bg-spa-canvas/80 px-2 py-1 text-[11px] text-spa-text">
                                  <StickyNote className="mt-0.5 h-3 w-3 shrink-0 text-spa-accent" />
                                  <span className="line-clamp-2">{c.notes}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          {inSession ? (
                            <div className="flex shrink-0 flex-col items-end gap-1.5">
                              <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-spa-border bg-stone-100 px-2.5 py-1.5 text-xs font-bold text-stone-500">
                                <Lock className="h-3 w-3" /> Sesi Terkunci
                              </span>
                              <Link
                                href={`/pos/${c.active_bill_id}`}
                                className="text-[11px] font-bold text-spa-primary hover:underline"
                              >
                                Lihat Sesi Aktif →
                              </Link>
                            </div>
                          ) : (
                            <button
                              type="submit"
                              className={`${btn.gold} ${btn.sm} shrink-0 whitespace-nowrap`}
                            >
                              Mulai Invoice
                            </button>
                          )}
                        </div>
                      </form>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* MODE TAMBAH CUSTOMER BARU — TERPISAH BERSIH */
            <div className="space-y-4">
              <div className="rounded-xl border border-spa-accent/40 bg-spa-accent/10 px-4 py-3">
                <p className="flex items-center gap-2 text-xs font-extrabold text-spa-text">
                  <Sparkles className="h-4 w-4 text-spa-primary" />
                  Formulir Pendaftaran Pelanggan Baru
                </p>
                <p className="mt-0.5 text-[11px] text-spa-muted">
                  Kode pelanggan (<code className="font-bold">CST-xxxx</code>) dibuat otomatis. Anda
                  dapat menyimpan profilnya saja atau langsung membuka sesi transaksi.
                </p>
              </div>

              <form action={registerAndOpenAction} className="space-y-3.5">
                <Field label="Nama Lengkap Customer *">
                  <input
                    name="name"
                    required
                    defaultValue={prefillName}
                    placeholder="Contoh: Rina Maharani"
                    className={input}
                    autoFocus
                  />
                </Field>
                <Field
                  label="Nomor Telepon / WhatsApp"
                  hint="Digunakan untuk memudahkan pencarian kunjungan berikutnya."
                >
                  <input
                    name="phone"
                    inputMode="tel"
                    placeholder="Contoh: 081234567890"
                    className={input}
                  />
                </Field>
                <Field
                  label="Catatan Preferensi / Kondisi Khusus"
                  hint="Opsional: tekanan pijat, alergi minyak aromaterapi, area keluhan, dll."
                >
                  <textarea
                    name="notes"
                    rows={3}
                    placeholder="Contoh: Suka tekanan sedang, alergi minyak lavender..."
                    className={input}
                  />
                </Field>

                <div className="space-y-2.5 border-t border-spa-border pt-4">
                  <button type="submit" className={`${btn.gold} w-full py-2.5`}>
                    <ReceiptText className="h-4 w-4" />
                    Simpan &amp; Langsung Buka Invoice
                  </button>
                  <button
                    type="submit"
                    formAction={registerOnlyAction}
                    className={`${btn.outline} w-full py-2.5`}
                  >
                    <UserCheck className="h-4 w-4" />
                    Simpan Customer Saja (Tanpa Invoice)
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
