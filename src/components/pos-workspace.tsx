"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle, Banknote, Check, Clock, Package, Plus, Search, Sparkles, StickyNote,
  Ticket, Trash2, UserRound, X, XCircle,
} from "lucide-react";
import { fmtDate, rupiah } from "@/lib/format";
import { Badge, Empty, btn, input } from "@/components/ui";

export type BillItemRow = {
  id: number;
  item_type: "package" | "addon";
  item_name: string;
  duration_minutes: number | null;
  price: number;
  therapist_id: number;
  therapist: string;
};

export type PackageOption = {
  id: number;
  package_name: string;
  description: string | null;
  duration_minutes: number;
  price: number;
};

export type AddonOption = {
  id: number;
  addon_name: string;
  price: number;
};

export type TherapistChoice = {
  id: number;
  name: string;
  own?: boolean;
};

export type VoucherChoice = {
  voucher_code: string;
  nominal_value: number;
  expired_at: string | null;
  is_personal: boolean;
};

export default function PosWorkspace({
  bill,
  items,
  packages,
  addons,
  freeTherapists,
  addonTherapists,
  vouchers,
  addPackageAction,
  addAddonAction,
  removeItemAction,
  payBillAction,
  cancelBillAction,
}: {
  bill: {
    id: number;
    invoice_no: string;
    subtotal: number;
    created_at_label: string;
    customer: string;
    customer_code: string;
    phone: string | null;
    notes: string | null;
  };
  items: BillItemRow[];
  packages: PackageOption[];
  addons: AddonOption[];
  freeTherapists: TherapistChoice[];
  addonTherapists: TherapistChoice[];
  vouchers: VoucherChoice[];
  addPackageAction: (formData: FormData) => Promise<void>;
  addAddonAction: (formData: FormData) => Promise<void>;
  removeItemAction: (formData: FormData) => Promise<void>;
  payBillAction: (formData: FormData) => Promise<void>;
  cancelBillAction: (formData: FormData) => Promise<void>;
}) {
  const [catalogTab, setCatalogTab] = useState<"package" | "addon">("package");
  const [serviceQuery, setServiceQuery] = useState("");
  const [selectedPkgId, setSelectedPkgId] = useState<number>(packages[0]?.id ?? 0);
  const [selectedAddonId, setSelectedAddonId] = useState<number>(addons[0]?.id ?? 0);
  const [selectedPkgTherapist, setSelectedPkgTherapist] = useState<number>(freeTherapists[0]?.id ?? 0);
  const [selectedAddonTherapist, setSelectedAddonTherapist] = useState<number>(addonTherapists[0]?.id ?? 0);

  const [voucherInput, setVoucherInput] = useState("");
  const [cashText, setCashText] = useState<string>(bill.subtotal > 0 ? String(bill.subtotal) : "");
  const [cashTouched, setCashTouched] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  // Pastikan pilihan terapis tetap valid ketika daftar terapis berubah setelah submit
  const activePkgTherapist = freeTherapists.some((t) => t.id === selectedPkgTherapist)
    ? selectedPkgTherapist
    : (freeTherapists[0]?.id ?? 0);
  const activeAddonTherapist = addonTherapists.some((t) => t.id === selectedAddonTherapist)
    ? selectedAddonTherapist
    : (addonTherapists[0]?.id ?? 0);

  const filteredPackages = useMemo(() => {
    const q = serviceQuery.trim().toLowerCase();
    if (!q) return packages;
    return packages.filter(
      (p) =>
        p.package_name.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q) ||
        String(p.duration_minutes).includes(q),
    );
  }, [packages, serviceQuery]);

  const filteredAddons = useMemo(() => {
    const q = serviceQuery.trim().toLowerCase();
    if (!q) return addons;
    return addons.filter((a) => a.addon_name.toLowerCase().includes(q));
  }, [addons, serviceQuery]);

  const normalizedCode = voucherInput.trim().toUpperCase();
  const matchedVoucher = useMemo(
    () => (normalizedCode ? vouchers.find((v) => v.voucher_code === normalizedCode) : undefined),
    [vouchers, normalizedCode],
  );

  const discount = matchedVoucher ? Math.min(matchedVoucher.nominal_value, bill.subtotal) : 0;
  const finalTotal = Math.max(0, bill.subtotal - discount);
  const displayCashText = cashTouched ? cashText : finalTotal > 0 ? String(finalTotal) : "";
  const effectiveCash = displayCashText === "" ? 0 : Math.max(0, Number(displayCashText) || 0);
  const change = effectiveCash - finalTotal;
  const totalDuration = items.reduce((acc, i) => acc + (i.duration_minutes ?? 0), 0);

  const applyVoucherChip = (code: string) => {
    const nextCode = normalizedCode === code ? "" : code;
    setVoucherInput(nextCode);
    const v = nextCode ? vouchers.find((x) => x.voucher_code === nextCode) : undefined;
    const nextTotal = Math.max(0, bill.subtotal - (v ? Math.min(v.nominal_value, bill.subtotal) : 0));
    setCashText(nextTotal > 0 ? String(nextTotal) : "");
    setCashTouched(false);
  };

  const setQuickCash = (amount: number) => {
    setCashText(amount > 0 ? String(amount) : "0");
    setCashTouched(true);
  };

  const selectedPkg = packages.find((p) => p.id === selectedPkgId);
  const selectedAddon = addons.find((a) => a.id === selectedAddonId);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-12">
      {/* KOLOM KIRI: KATALOG VISUAL PAKET & ADD-ON */}
      <section className="rounded-xl border border-spa-border bg-spa-surface shadow-[0_1px_3px_rgba(62,39,35,0.06)] xl:col-span-7">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-spa-border/80 px-5 py-4">
          <div className="inline-flex rounded-xl border border-spa-border bg-spa-canvas p-1">
            <button
              type="button"
              onClick={() => setCatalogTab("package")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                catalogTab === "package"
                  ? "bg-spa-primary text-white shadow-xs"
                  : "text-spa-text hover:bg-white/70"
              }`}
            >
              <Package className="h-4 w-4" />
              Paket Terapi &amp; Spa
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  catalogTab === "package"
                    ? "bg-spa-accent text-spa-primary"
                    : "bg-white text-spa-text"
                }`}
              >
                {packages.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCatalogTab("addon")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                catalogTab === "addon"
                  ? "bg-spa-primary text-white shadow-xs"
                  : "text-spa-text hover:bg-white/70"
              }`}
            >
              <Sparkles className="h-4 w-4" />
              Layanan Add-On
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  catalogTab === "addon"
                    ? "bg-spa-accent text-spa-primary"
                    : "bg-white text-spa-text"
                }`}
              >
                {addons.length}
              </span>
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-spa-muted" />
            <input
              value={serviceQuery}
              onChange={(e) => setServiceQuery(e.target.value)}
              placeholder={catalogTab === "package" ? "Cari paket / durasi..." : "Cari layanan add-on..."}
              className="w-full rounded-lg border border-spa-border bg-white py-1.5 pl-8 pr-7 text-xs text-spa-text placeholder:text-spa-muted/70 focus:border-spa-accent focus:outline-none"
            />
            {serviceQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian layanan"
                onClick={() => setServiceQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-spa-muted hover:text-spa-text"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </header>

        <div className="p-5">
          {catalogTab === "package" ? (
            <form action={addPackageAction} className="space-y-5">
              <input type="hidden" name="transaction_id" value={bill.id} />
              <input type="hidden" name="package_id" value={selectedPkgId} />
              <input type="hidden" name="therapist_id" value={activePkgTherapist} />

              <div>
                <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-spa-muted">
                  1. Pilih Paket Terapi
                </p>
                {filteredPackages.length === 0 ? (
                  <Empty>Tidak ada paket terapi yang cocok dengan pencarian.</Empty>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredPackages.map((p) => {
                      const active = p.id === selectedPkgId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedPkgId(p.id)}
                          className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                            active
                              ? "border-spa-primary bg-spa-primary/5 ring-2 ring-spa-accent"
                              : "border-spa-border bg-white hover:border-spa-primary/50"
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <span className="inline-flex items-center gap-1 rounded-md bg-spa-canvas px-2 py-0.5 text-[11px] font-bold text-spa-primary">
                                <Clock className="h-3 w-3" /> {p.duration_minutes} Menit
                              </span>
                              {active && (
                                <span className="grid h-5 w-5 place-items-center rounded-full bg-spa-accent text-spa-primary">
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-sm font-extrabold text-spa-text">
                              {p.package_name}
                            </p>
                            {p.description && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-spa-muted">
                                {p.description}
                              </p>
                            )}
                          </div>
                          <p className="mt-3 text-base font-extrabold text-spa-primary">
                            {rupiah(p.price)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-spa-border bg-spa-canvas/60 p-4">
                <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-spa-muted">
                  2. Tugaskan Terapis (Tersedia)
                </p>
                {freeTherapists.length === 0 ? (
                  <p className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Seluruh terapis aktif sedang bertugas atau libur. Gunakan tab Layanan Add-On
                    jika ingin menambah layanan pada terapis sesi ini.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {freeTherapists.map((t) => {
                      const active = t.id === activePkgTherapist;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedPkgTherapist(t.id)}
                          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                            active
                              ? "border-spa-primary bg-spa-primary text-white"
                              : "border-spa-border bg-white text-spa-text hover:border-spa-primary"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              active ? "bg-spa-accent" : "bg-emerald-500"
                            }`}
                          />
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-spa-border pt-3">
                  <div className="text-xs text-spa-muted">
                    {selectedPkg ? (
                      <>
                        Dipilih: <b className="text-spa-text">{selectedPkg.package_name}</b> (
                        {rupiah(selectedPkg.price)})
                      </>
                    ) : (
                      "Pilih paket terapi terlebih dahulu"
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!selectedPkgId || !activePkgTherapist}
                    className={btn.primary}
                  >
                    <Plus className="h-4 w-4" /> Tambahkan Paket ke Invoice
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form action={addAddonAction} className="space-y-5">
              <input type="hidden" name="transaction_id" value={bill.id} />
              <input type="hidden" name="addon_id" value={selectedAddonId} />
              <input type="hidden" name="therapist_id" value={activeAddonTherapist} />

              <div>
                <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-spa-muted">
                  1. Pilih Layanan Tambahan (Add-On)
                </p>
                {filteredAddons.length === 0 ? (
                  <Empty>Tidak ada layanan add-on yang cocok dengan pencarian.</Empty>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredAddons.map((a) => {
                      const active = a.id === selectedAddonId;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setSelectedAddonId(a.id)}
                          className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                            active
                              ? "border-spa-primary bg-spa-primary/5 ring-2 ring-spa-accent"
                              : "border-spa-border bg-white hover:border-spa-primary/50"
                          }`}
                        >
                          <div>
                            <span className="inline-block rounded bg-spa-accent/20 px-2 py-0.5 text-[10px] font-extrabold text-[#8a5f0a]">
                              ADD-ON
                            </span>
                            <p className="mt-1.5 text-sm font-extrabold text-spa-text">
                              {a.addon_name}
                            </p>
                            <p className="mt-1 text-sm font-bold text-spa-primary">
                              {rupiah(a.price)}
                            </p>
                          </div>
                          {active && (
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-spa-accent text-spa-primary">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-spa-border bg-spa-canvas/60 p-4">
                <p className="mb-1 text-xs font-extrabold uppercase tracking-wider text-spa-muted">
                  2. Pilih Terapis Pelaksana Add-On
                </p>
                <p className="mb-2.5 text-[11px] text-spa-muted">
                  Dapat ditugaskan kepada terapis yang sudah menangani sesi ini maupun terapis lain
                  yang tersedia.
                </p>

                {addonTherapists.length === 0 ? (
                  <p className="text-xs font-semibold text-red-700">
                    Tidak ada terapis yang tersedia untuk menangani add-on.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {addonTherapists.map((t) => {
                      const active = t.id === activeAddonTherapist;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedAddonTherapist(t.id)}
                          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                            active
                              ? "border-spa-primary bg-spa-primary text-white"
                              : "border-spa-border bg-white text-spa-text hover:border-spa-primary"
                          }`}
                        >
                          <UserRound className="h-3.5 w-3.5" />
                          {t.name}
                          {t.own && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] ${
                                active
                                  ? "bg-spa-accent text-spa-primary"
                                  : "bg-spa-accent/20 text-[#8a5f0a]"
                              }`}
                            >
                              Sesi Ini
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-spa-border pt-3">
                  <div className="text-xs text-spa-muted">
                    {selectedAddon ? (
                      <>
                        Dipilih: <b className="text-spa-text">{selectedAddon.addon_name}</b> (
                        {rupiah(selectedAddon.price)})
                      </>
                    ) : (
                      "Pilih layanan add-on terlebih dahulu"
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!selectedAddonId || !activeAddonTherapist}
                    className={btn.primary}
                  >
                    <Plus className="h-4 w-4" /> Tambahkan Add-On ke Invoice
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* KOLOM KANAN: STRUK PELANGGAN & KALKULATOR PEMBAYARAN LIVE */}
      <aside className="space-y-4 xl:sticky xl:top-20 xl:col-span-5">
        <section className="overflow-hidden rounded-xl border border-spa-border bg-spa-surface shadow-[0_2px_8px_rgba(62,39,35,0.08)]">
          {/* Header Informasi Tamu */}
          <div className="bg-spa-primary px-5 py-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-spa-accent text-sm font-extrabold text-spa-primary">
                  {bill.customer.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <p className="text-base font-extrabold leading-tight">{bill.customer}</p>
                  <p className="text-xs text-white/70">
                    {bill.customer_code}
                    {bill.phone ? ` • ${bill.phone}` : ""}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-bold">
                  {bill.invoice_no}
                </span>
                <p className="mt-1 text-[11px] text-white/65">{bill.created_at_label}</p>
              </div>
            </div>

            {bill.notes && (
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-white/90">
                <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-spa-accent" />
                <span>
                  <b>Preferensi Tamu:</b> {bill.notes}
                </span>
              </div>
            )}
          </div>

          {/* Daftar Item Struk */}
          <div className="border-b border-spa-border px-5 py-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-spa-muted">
                Rincian Struk ({items.length} layanan)
              </h3>
              {totalDuration > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-spa-primary">
                  <Clock className="h-3.5 w-3.5" /> Total {totalDuration} menit
                </span>
              )}
            </div>

            {items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-spa-border bg-spa-canvas/40 px-4 py-6 text-center text-xs text-spa-muted">
                Struk masih kosong. Pilih paket terapi dari katalog di sebelah kiri.
              </p>
            ) : (
              <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {items.map((it, idx) => (
                  <li
                    key={it.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-spa-border/80 bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-spa-muted">{idx + 1}.</span>
                        <p className="truncate text-sm font-bold text-spa-text">{it.item_name}</p>
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-spa-muted">
                        <Badge tone={it.item_type === "package" ? "brown" : "gold"}>
                          {it.item_type === "package" ? `${it.duration_minutes} mnt` : "Add-On"}
                        </Badge>
                        <span>• Terapis: {it.therapist}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-extrabold text-spa-text">
                        {rupiah(it.price)}
                      </span>
                      <form action={removeItemAction}>
                        <input type="hidden" name="item_id" value={it.id} />
                        <button
                          type="submit"
                          aria-label="Hapus item"
                          className="rounded-md p-1.5 text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Kalkulator Pembayaran Live */}
          <form action={payBillAction} className="space-y-4 p-5">
            <input type="hidden" name="transaction_id" value={bill.id} />

            {/* Input & Chip Voucher */}
            <div>
              <label
                htmlFor="pos-voucher-code"
                className="mb-1 flex items-center justify-between text-xs font-bold text-spa-text"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Ticket className="h-3.5 w-3.5 text-spa-accent" /> Kode Voucher / Promo
                </span>
                {matchedVoucher && (
                  <span className="text-[11px] font-bold text-emerald-700">
                    Potongan −{rupiah(discount)} diterapkan
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  id="pos-voucher-code"
                  name="voucher_code"
                  value={voucherInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setVoucherInput(raw);
                    const code = raw.trim().toUpperCase();
                    const v = code ? vouchers.find((x) => x.voucher_code === code) : undefined;
                    if (!cashTouched) {
                      const nextTotal = Math.max(
                        0,
                        bill.subtotal - (v ? Math.min(v.nominal_value, bill.subtotal) : 0),
                      );
                      setCashText(nextTotal > 0 ? String(nextTotal) : "");
                    }
                  }}
                  placeholder="Ketik kode voucher (opsional)..."
                  className={`${input} pr-8 uppercase`}
                  autoComplete="off"
                />
                {voucherInput && (
                  <button
                    type="button"
                    aria-label="Hapus voucher"
                    onClick={() => applyVoucherChip(normalizedCode)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-spa-muted hover:text-spa-text"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {normalizedCode && !matchedVoucher && (
                <p className="mt-1 text-[11px] font-semibold text-amber-700">
                  Kode belum cocok dengan daftar cepat — tetap akan divalidasi server saat bayar.
                </p>
              )}

              {vouchers.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {vouchers.map((v) => {
                    const active = normalizedCode === v.voucher_code;
                    return (
                      <button
                        key={v.voucher_code}
                        type="button"
                        onClick={() => applyVoucherChip(v.voucher_code)}
                        title={
                          v.expired_at
                            ? `Berlaku s/d ${fmtDate(v.expired_at)}`
                            : "Voucher aktif"
                        }
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                          active
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-spa-border bg-white text-spa-text hover:border-spa-primary"
                        }`}
                      >
                        <span>{v.voucher_code}</span>
                        <span className={active ? "text-white/85" : "text-spa-muted"}>
                          ({rupiah(v.nominal_value)})
                        </span>
                        {v.is_personal && (
                          <span className="rounded bg-spa-accent/30 px-1 text-[9px] text-spa-text">
                            Milik Tamu
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Ringkasan Angka Struk */}
            <div className="space-y-1.5 rounded-xl border border-spa-border bg-spa-canvas/70 p-4 text-sm">
              <div className="flex justify-between text-xs text-spa-muted">
                <span>Subtotal Layanan</span>
                <span className="font-bold text-spa-text">{rupiah(bill.subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-xs font-bold text-emerald-700">
                  <span>Potongan Voucher ({normalizedCode})</span>
                  <span>− {rupiah(discount)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-spa-border pt-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-spa-text">
                  Total Tagihan Tunai
                </span>
                <span className="text-2xl font-extrabold text-spa-primary">
                  {rupiah(finalTotal)}
                </span>
              </div>
            </div>

            {/* Input Uang Diterima & Tombol Cepat */}
            <div>
              <label
                htmlFor="pos-cash-received"
                className="mb-1 block text-xs font-bold text-spa-text"
              >
                Uang Tunai Diterima (Rp)
              </label>
              <input
                id="pos-cash-received"
                name="cash_received"
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={displayCashText}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
                  setCashText(cleaned);
                  setCashTouched(true);
                }}
                className={`${input} text-base font-extrabold`}
                autoComplete="off"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuickCash(finalTotal)}
                  className="rounded-md border border-spa-border bg-white px-2.5 py-1 text-[11px] font-bold text-spa-primary hover:border-spa-primary"
                >
                  Uang Pas
                </button>
                {[100000, 200000, 300000, 500000].map((nom) => (
                  <button
                    key={nom}
                    type="button"
                    onClick={() => setQuickCash(nom)}
                    className="rounded-md border border-spa-border bg-white px-2.5 py-1 text-[11px] font-semibold text-spa-text hover:border-spa-primary"
                  >
                    {nom / 1000}rb
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setQuickCash(effectiveCash + 50000)}
                  className="rounded-md border border-spa-border bg-spa-canvas px-2.5 py-1 text-[11px] font-bold text-spa-text hover:border-spa-primary"
                >
                  +50rb
                </button>
              </div>
            </div>

            {/* Kotak Kembalian / Kurang Bayar */}
            <div
              className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                change >= 0
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              <span className="text-xs font-extrabold uppercase tracking-wider">
                {change >= 0 ? "Uang Kembalian" : "Kurang Bayar"}
              </span>
              <span className="text-lg font-extrabold">{rupiah(Math.abs(change))}</span>
            </div>

            <button
              type="submit"
              disabled={items.length === 0 || change < 0}
              className={`${btn.gold} w-full py-3 text-base shadow-xs`}
            >
              <Banknote className="h-5 w-5" />
              Konfirmasi Pembayaran Lunas
            </button>
          </form>
        </section>

        {/* Pengaman 2-Langkah Pembatalan Open Bill */}
        {!confirmCancel ? (
          <button
            type="button"
            onClick={() => setConfirmCancel(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-spa-border bg-white px-4 py-2.5 text-xs font-bold text-red-700 transition hover:border-red-300 hover:bg-red-50"
          >
            <XCircle className="h-4 w-4" /> Batalkan Invoice Sementara
          </button>
        ) : (
          <div className="rounded-xl border border-red-300 bg-red-50 p-4">
            <p className="text-xs font-extrabold text-red-900">
              Batalkan sesi {bill.invoice_no} ({bill.customer})?
            </p>
            <p className="mt-0.5 text-[11px] text-red-700">
              Seluruh item pada tagihan sementara ini akan dihapus dan status terapis dikembalikan
              menjadi tersedia.
            </p>
            <div className="mt-3 flex gap-2">
              <form action={cancelBillAction} className="flex-1">
                <input type="hidden" name="transaction_id" value={bill.id} />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"
                >
                  Ya, Batalkan Sesi
                </button>
              </form>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="rounded-lg border border-spa-border bg-white px-3 py-2 text-xs font-bold text-spa-text"
              >
                Kembali
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
