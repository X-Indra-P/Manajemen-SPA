import { Download, Plus, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { cashbook, defaultRange, financeSummary } from "@/lib/reports";
import { fmtDate, rupiah, todayStr } from "@/lib/format";
import { addExpense, deleteExpense } from "@/actions/admin";
import { Badge, Card, DataTable, Empty, Field, Flash, PageHeader, btn, input, readSP, td, type SP } from "@/components/ui";

export default async function FinancePage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const { get, error, ok } = await readSP(searchParams);
  const { from, to } = defaultRange(get("from"), get("to"));
  const s = financeSummary(from, to);
  const rows = cashbook(from, to);
  const qs = `from=${from}&to=${to}`;
  const reports = [
    ["summary", "Ringkasan Keuangan & Buku Kas"],
    ["transactions", "Laporan Transaksi POS"],
    ["vouchers", "Penggunaan Voucher"],
    ["bonuses", "Rekap Bonus Terapis"],
  ];

  return (
    <>
      <PageHeader title="Keuangan & Laporan" subtitle="Buku kas pemasukan dan pengeluaran, serta ekspor laporan PDF." />
      <Flash error={error} ok={ok} />
      <Card className="mb-6" padded>
        <form className="flex flex-wrap items-end gap-3">
          <Field label="Dari tanggal"><input type="date" name="from" defaultValue={from} className={input} /></Field>
          <Field label="Sampai tanggal"><input type="date" name="to" defaultValue={to} className={input} /></Field>
          <button className={btn.primary}>Terapkan Periode</button>
        </form>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Pemasukan POS", s.incomeTx.s, `${s.incomeTx.c} transaksi`],
          ["Penjualan Voucher", s.incomeVoucher.s, `${s.incomeVoucher.c} voucher`],
          ["Total Pengeluaran", s.expenses.s, `${s.expenses.c} catatan`],
          ["Laba Bersih (Kas)", s.net, s.net >= 0 ? "surplus" : "defisit"],
        ].map(([l, v, n]) => (
          <div key={l as string} className={`rounded-xl border p-4 ${l === "Laba Bersih (Kas)" ? "border-spa-primary bg-spa-primary text-white" : "border-spa-border bg-spa-surface"}`}>
            <p className="text-xl font-extrabold">{rupiah(v as number)}</p>
            <p className="text-sm font-semibold">{l}</p>
            <p className={`text-[11px] ${l === "Laba Bersih (Kas)" ? "text-white/65" : "text-spa-muted"}`}>{n}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <Card title="Pusat Laporan PDF" subtitle={`${fmtDate(from)} s/d ${fmtDate(to)}`}>
            <div className="space-y-2">
              {reports.map(([k, label]) => (
                <a key={k} href={`/api/pdf/report/${k}?${qs}`} className="flex items-center justify-between rounded-lg border border-spa-border bg-white px-4 py-3 text-sm font-bold transition hover:border-spa-primary">
                  {label} <Download className="h-4 w-4 text-spa-accent" />
                </a>
              ))}
            </div>
          </Card>
          <Card title="Catat Pengeluaran" subtitle="Pengeluaran operasional harian">
            <form action={addExpense} className="space-y-3">
              <Field label="Kategori"><input name="category" list="cats" required placeholder="mis. Listrik & Air" className={input} />
                <datalist id="cats">{["Listrik & Air", "Perlengkapan", "Kebersihan", "Pemasaran", "Sewa", "Lain-lain"].map((c) => <option key={c} value={c} />)}</datalist>
              </Field>
              <Field label="Keterangan"><input name="description" required className={input} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Nominal (Rp)"><input name="amount" type="number" min={1} required className={input} /></Field>
                <Field label="Tanggal"><input name="expense_date" type="date" defaultValue={todayStr()} className={input} /></Field>
              </div>
              <button className={`${btn.gold} w-full`}><Plus className="h-4 w-4" /> Simpan Pengeluaran</button>
            </form>
          </Card>
          {s.byCategory.length > 0 && (
            <Card title="Pengeluaran per Kategori">
              <ul className="space-y-2 text-sm">
                {s.byCategory.map((c) => <li key={c.category} className="flex justify-between"><span>{c.category}</span><b>{rupiah(c.s)}</b></li>)}
              </ul>
            </Card>
          )}
        </div>
        <Card className="xl:col-span-2" title="Buku Kas" subtitle={`${rows.length} catatan`} padded={false}>
          <div className="p-5">
            {rows.length === 0 ? <Empty>Tidak ada catatan pada periode ini.</Empty> : (
              <DataTable head={["Tanggal", "Kategori", "Keterangan", "Nominal", ""]}>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className={`${td} whitespace-nowrap text-xs`}>{fmtDate(r.date)}</td>
                    <td className={td}><Badge tone={r.kind === "in" ? "green" : "red"}>{r.category}</Badge></td>
                    <td className={`${td} text-xs`}>{r.description}</td>
                    <td className={`${td} whitespace-nowrap text-right font-bold ${r.kind === "in" ? "text-emerald-700" : "text-red-700"}`}>{r.kind === "in" ? "+" : "−"} {rupiah(r.amount)}</td>
                    <td className={td}>
                      {r.kind === "out" && r.category !== "Bonus Terapis" && (
                        <form action={deleteExpense}><input type="hidden" name="id" value={r.id} />
                          <button aria-label="Hapus" className="rounded-md p-1.5 text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </DataTable>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
