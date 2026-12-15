import Link from "next/link";
import { CheckCheck, Download, Wallet } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { all } from "@/lib/db";
import { addMonths, monthLabel, monthStr, rupiah } from "@/lib/format";
import { approveBonuses, payBonuses } from "@/actions/admin";
import { Badge, Card, DataTable, Empty, Flash, PageHeader, btn, readSP, td, type SP } from "@/components/ui";

export default async function BonusesPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const { get, error, ok } = await readSP(searchParams);
  const month = /^\d{4}-\d{2}$/.test(get("month") ?? "") ? get("month")! : monthStr();
  const rows = all<{ id: number; name: string; code: string; items: number; total: number; pending: number; approved: number; paid: number }>(
    `SELECT th.id, th.name, th.therapist_code AS code, COUNT(b.id) AS items, COALESCE(SUM(b.amount),0) AS total,
        COALESCE(SUM(CASE WHEN b.approval_status='pending' THEN b.amount END),0) AS pending,
        COALESCE(SUM(CASE WHEN b.approval_status='approved' THEN b.amount END),0) AS approved,
        COALESCE(SUM(CASE WHEN b.approval_status='paid' THEN b.amount END),0) AS paid
     FROM therapists th JOIN therapist_bonuses b ON b.therapist_id=th.id AND b.period_month=?
     GROUP BY th.id ORDER BY total DESC`, month,
  );
  const sum = (k: "total" | "pending" | "approved" | "paid") => rows.reduce((a, r) => a + r[k], 0);
  const detail = all<{ name: string; item_name: string; item_type: string; invoice_no: string; amount: number; approval_status: string; at: string }>(
    `SELECT th.name, ti.item_name, ti.item_type, x.invoice_no, b.amount, b.approval_status, substr(x.paid_at,1,10) AS at
     FROM therapist_bonuses b JOIN therapists th ON th.id=b.therapist_id
     JOIN transaction_items ti ON ti.id=b.transaction_item_id JOIN transactions x ON x.id=ti.transaction_id
     WHERE b.period_month=? ORDER BY x.paid_at DESC LIMIT 100`, month,
  );
  const tone: Record<string, [string, string]> = { pending: ["gold", "Menunggu"], approved: ["blue", "Disetujui"], paid: ["green", "Dibayarkan"] };
  const prev = addMonths(month, -1);
  const next = addMonths(month, 1);

  return (
    <>
      <PageHeader title="Bonus Terapis" subtitle="Rekap komisi otomatis, persetujuan, dan pencairan oleh Super Admin.">
        <a href={`/api/pdf/report/bonuses?from=${month}-01&to=${month}-31`} className={btn.outline}><Download className="h-4 w-4" /> PDF Bulan Ini</a>
      </PageHeader>
      <Flash error={error} ok={ok} />
      <div className="mb-5 flex items-center gap-2">
        <Link href={`/bonuses?month=${prev}`} className={btn.outline}>‹</Link>
        <span className="min-w-44 rounded-lg bg-spa-primary px-4 py-2 text-center text-sm font-extrabold text-white">{monthLabel(month)}</span>
        <Link href={`/bonuses?month=${next}`} className={btn.outline}>›</Link>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Total Bonus", sum("total")], ["Menunggu", sum("pending")], ["Disetujui", sum("approved")], ["Dibayarkan", sum("paid")]].map(([l, v]) => (
          <div key={l as string} className="rounded-xl border border-spa-border bg-spa-surface p-4">
            <p className="text-xl font-extrabold">{rupiah(v as number)}</p><p className="text-xs text-spa-muted">{l}</p>
          </div>
        ))}
      </div>
      <Card title="Rekap per Terapis" padded={false}>
        <div className="p-5">
          {rows.length === 0 ? <Empty>Belum ada bonus pada periode ini.</Empty> : (
            <DataTable head={["Terapis", "Item", "Total", "Menunggu", "Disetujui", "Dibayarkan", "Aksi"]}>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={td}><Link href={`/therapists/${r.id}`} className="font-bold hover:underline">{r.name}</Link><p className="text-[11px] text-spa-muted">{r.code}</p></td>
                  <td className={td}>{r.items}</td>
                  <td className={`${td} font-extrabold`}>{rupiah(r.total)}</td>
                  <td className={td}>{rupiah(r.pending)}</td>
                  <td className={td}>{rupiah(r.approved)}</td>
                  <td className={td}>{rupiah(r.paid)}</td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-2">
                      {r.pending > 0 && (
                        <form action={approveBonuses}>
                          <input type="hidden" name="therapist_id" value={r.id} /><input type="hidden" name="month" value={month} />
                          <button className={`${btn.outline} ${btn.sm}`}><CheckCheck className="h-3.5 w-3.5" /> Setujui</button>
                        </form>
                      )}
                      {r.approved > 0 && (
                        <form action={payBonuses}>
                          <input type="hidden" name="therapist_id" value={r.id} /><input type="hidden" name="month" value={month} />
                          <button className={`${btn.gold} ${btn.sm}`}><Wallet className="h-3.5 w-3.5" /> Cairkan {rupiah(r.approved)}</button>
                        </form>
                      )}
                      {r.pending === 0 && r.approved === 0 && <Badge tone="green">Selesai</Badge>}
                    </div>
                  </td>
                </tr>
              ))}
            </DataTable>
          )}
        </div>
      </Card>
      <Card className="mt-6" title="Rincian Bonus" subtitle="100 catatan terbaru pada periode ini" padded={false}>
        <div className="p-5">
          {detail.length === 0 ? <Empty>Tidak ada rincian.</Empty> : (
            <DataTable head={["Tanggal", "Terapis", "Layanan", "Invoice", "Bonus", "Status"]}>
              {detail.map((d, i) => (
                <tr key={i}>
                  <td className={`${td} text-xs`}>{d.at}</td>
                  <td className={td}>{d.name}</td>
                  <td className={td}>{d.item_name}<span className="ml-1 text-xs text-spa-muted">{d.item_type === "addon" ? "(add-on)" : ""}</span></td>
                  <td className={`${td} text-xs`}>{d.invoice_no}</td>
                  <td className={`${td} font-semibold`}>{rupiah(d.amount)}</td>
                  <td className={td}><Badge tone={tone[d.approval_status][0]}>{tone[d.approval_status][1]}</Badge></td>
                </tr>
              ))}
            </DataTable>
          )}
        </div>
      </Card>
    </>
  );
}
