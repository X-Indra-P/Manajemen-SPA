import { Gift, Save, Ticket } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { expireVouchers } from "@/lib/domain";
import { fmtDate, rupiah } from "@/lib/format";
import { createVoucher, saveLoyalty } from "@/actions/admin";
import { Badge, Card, DataTable, Empty, Field, Flash, PageHeader, btn, input, readSP, td, type SP } from "@/components/ui";

export default async function VouchersPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const { get, error, ok } = await readSP(searchParams);
  expireVouchers();
  const status = ["active", "used", "expired"].includes(get("status") ?? "") ? get("status")! : "";
  const rows = all<{ id: number; voucher_code: string; source_type: string; nominal_value: number; sell_price: number; status: string; expired_at: string | null; created_at: string; used_at: string | null; customer: string | null }>(
    `SELECT v.*, c.name AS customer FROM vouchers v LEFT JOIN customers c ON c.id=v.customer_id
     WHERE ? = '' OR v.status = ? ORDER BY v.created_at DESC LIMIT 200`, status, status,
  );
  const counts = one<{ a: number; u: number; e: number }>(
    `SELECT SUM(status='active') AS a, SUM(status='used') AS u, SUM(status='expired') AS e FROM vouchers`,
  )!;
  const loyalty = one<{ is_enabled: number; min_transaction_amount: number; reward_nominal: number; validity_days: number }>(
    "SELECT * FROM loyalty_settings WHERE id=1",
  )!;
  const customers = all<{ id: number; name: string }>("SELECT id, name FROM customers ORDER BY name");
  const tone: Record<string, [string, string]> = { active: ["green", "Aktif"], used: ["gray", "Terpakai"], expired: ["red", "Kedaluwarsa"] };

  const filter = (v: string, label: string) => (
    <a href={`/vouchers?status=${v}`} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${status === v ? "bg-spa-primary text-white" : "border border-spa-border bg-white"}`}>{label}</a>
  );

  return (
    <>
      <PageHeader title="Voucher & Loyalty" subtitle="Penjualan voucher, program voucher gratis, dan monitoring masa berlaku." />
      <Flash error={error} ok={ok} />
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[["Aktif", counts.a ?? 0], ["Terpakai", counts.u ?? 0], ["Kedaluwarsa", counts.e ?? 0]].map(([l, v]) => (
          <div key={l as string} className="rounded-xl border border-spa-border bg-spa-surface p-4 text-center"><p className="text-2xl font-extrabold">{v}</p><p className="text-xs text-spa-muted">{l}</p></div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:order-2">
          <Card title="Terbitkan Voucher" subtitle="Voucher untuk dijual ke customer">
            <form action={createVoucher} className="space-y-3">
              <Field label="Nominal potongan (Rp)"><input name="nominal_value" type="number" min={1} required className={input} /></Field>
              <Field label="Harga jual (Rp)" hint="Dicatat sebagai pemasukan kas. Isi 0 jika voucher dibagikan gratis."><input name="sell_price" type="number" min={0} defaultValue={0} className={input} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Masa berlaku (hari)"><input name="validity_days" type="number" min={1} defaultValue={30} className={input} /></Field>
                <Field label="Jumlah"><input name="quantity" type="number" min={1} max={50} defaultValue={1} className={input} /></Field>
              </div>
              <Field label="Kode (opsional)" hint="Kosongkan untuk kode otomatis."><input name="voucher_code" className={`${input} uppercase`} /></Field>
              <Field label="Khusus customer (opsional)">
                <select name="customer_id" className={input}><option value="">Semua customer</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              </Field>
              <button className={`${btn.primary} w-full`}><Ticket className="h-4 w-4" /> Terbitkan</button>
            </form>
          </Card>
          <Card title="Program Voucher Gratis" subtitle="Reward otomatis setelah transaksi memenuhi syarat">
            <form action={saveLoyalty} className="space-y-3">
              <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="is_enabled" value="1" defaultChecked={!!loyalty.is_enabled} /> Aktifkan program</label>
              <Field label="Minimal total transaksi (Rp)"><input name="min_transaction_amount" type="number" min={0} defaultValue={loyalty.min_transaction_amount} className={input} /></Field>
              <Field label="Nominal voucher gratis (Rp)"><input name="reward_nominal" type="number" min={0} defaultValue={loyalty.reward_nominal} className={input} /></Field>
              <Field label="Masa berlaku (hari)"><input name="validity_days" type="number" min={1} defaultValue={loyalty.validity_days} className={input} /></Field>
              <button className={`${btn.gold} w-full`}><Save className="h-4 w-4" /> Simpan Aturan</button>
              <p className="flex items-start gap-2 text-[11px] text-spa-muted"><Gift className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Setiap transaksi lunas ≥ {rupiah(loyalty.min_transaction_amount)} menghasilkan voucher {rupiah(loyalty.reward_nominal)} untuk customer.</p>
            </form>
          </Card>
        </div>
        <Card className="xl:col-span-2 xl:order-1" title="Daftar Voucher" action={<div className="flex gap-2">{filter("", "Semua")}{filter("active", "Aktif")}{filter("used", "Terpakai")}{filter("expired", "Kedaluwarsa")}</div>} padded={false}>
          <div className="p-5">
            {rows.length === 0 ? <Empty>Belum ada voucher.</Empty> : (
              <DataTable head={["Kode", "Jenis", "Nominal", "Harga Jual", "Berlaku s/d", "Customer", "Status"]}>
                {rows.map((v) => (
                  <tr key={v.id}>
                    <td className={`${td} font-mono font-bold`}>{v.voucher_code}</td>
                    <td className={td}><Badge tone={v.source_type === "sold" ? "brown" : "gold"}>{v.source_type === "sold" ? "Dijual" : "Reward"}</Badge></td>
                    <td className={`${td} font-semibold`}>{rupiah(v.nominal_value)}</td>
                    <td className={td}>{v.sell_price ? rupiah(v.sell_price) : "-"}</td>
                    <td className={`${td} text-xs`}>{fmtDate(v.expired_at)}</td>
                    <td className={`${td} text-xs`}>{v.customer ?? "Umum"}</td>
                    <td className={td}><Badge tone={tone[v.status][0]}>{tone[v.status][1]}</Badge>{v.used_at && <p className="text-[10px] text-spa-muted">{fmtDate(v.used_at)}</p>}</td>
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
