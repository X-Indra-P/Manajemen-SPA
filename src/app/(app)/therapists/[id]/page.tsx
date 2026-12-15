import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { fmtDateTime, monthLabel, rupiah } from "@/lib/format";
import { Badge, Card, DataTable, Empty, PageHeader, btn, td } from "@/components/ui";

const BONUS_TONE: Record<string, [string, string]> = {
  pending: ["gold", "Menunggu"], approved: ["blue", "Disetujui"], paid: ["green", "Dibayarkan"],
};

export default async function TherapistDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const t = one<{ id: number; therapist_code: string; name: string; phone: string | null; status: string }>(
    "SELECT * FROM therapists WHERE id=?", Number(id),
  );
  if (!t) notFound();

  const log = all<{ invoice_no: string; tx_id: number; item_name: string; item_type: string; price: number; bonus_amount: number; at: string; status: string; customer: string }>(
    `SELECT x.invoice_no, x.id AS tx_id, ti.item_name, ti.item_type, ti.price, ti.bonus_amount,
        COALESCE(x.paid_at, x.created_at) AS at, x.status, c.name AS customer
     FROM transaction_items ti JOIN transactions x ON x.id=ti.transaction_id JOIN customers c ON c.id=x.customer_id
     WHERE ti.therapist_id=? ORDER BY at DESC LIMIT 60`, t.id,
  );
  const bonus = all<{ period_month: string; approval_status: string; total: number; cnt: number; paid_at: string | null }>(
    `SELECT period_month, approval_status, SUM(amount) AS total, COUNT(*) AS cnt, MAX(paid_at) AS paid_at
     FROM therapist_bonuses WHERE therapist_id=? GROUP BY period_month, approval_status ORDER BY period_month DESC`, t.id,
  );
  const totalPaid = bonus.filter((b) => b.approval_status === "paid").reduce((s, b) => s + b.total, 0);
  const totalOpen = bonus.filter((b) => b.approval_status !== "paid").reduce((s, b) => s + b.total, 0);

  return (
    <>
      <PageHeader title={t.name} subtitle={`${t.therapist_code} • ${t.phone ?? "tanpa telepon"}`}>
        <Link href="/therapists" className={btn.outline}><ArrowLeft className="h-4 w-4" /> Kembali</Link>
      </PageHeader>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-spa-border bg-spa-surface p-4"><p className="text-2xl font-extrabold">{log.length}</p><p className="text-xs text-spa-muted">Layanan (60 terakhir)</p></div>
        <div className="rounded-xl border border-spa-border bg-spa-surface p-4"><p className="text-xl font-extrabold">{rupiah(totalPaid)}</p><p className="text-xs text-spa-muted">Bonus telah diterima</p></div>
        <div className="rounded-xl border border-spa-border bg-spa-surface p-4"><p className="text-xl font-extrabold">{rupiah(totalOpen)}</p><p className="text-xs text-spa-muted">Bonus belum dicairkan</p></div>
      </div>
      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3" title="Log Penugasan" padded={false}>
          <div className="p-5">
            {log.length === 0 ? <Empty>Belum ada penugasan.</Empty> : (
              <DataTable head={["Waktu", "Invoice", "Layanan", "Customer", ...(user.role === "admin" ? ["Bonus"] : [])]}>
                {log.map((l, i) => (
                  <tr key={i}>
                    <td className={`${td} whitespace-nowrap text-xs`}>{fmtDateTime(l.at)}</td>
                    <td className={td}><Link className="font-semibold text-spa-primary hover:underline" href={l.status === "paid" ? `/transactions/${l.tx_id}` : `/pos/${l.tx_id}`}>{l.invoice_no}</Link></td>
                    <td className={td}>{l.item_name}<span className="ml-1 text-xs text-spa-muted">{l.item_type === "addon" ? "(add-on)" : ""}</span></td>
                    <td className={td}>{l.customer}</td>
                    {user.role === "admin" && <td className={`${td} font-semibold`}>{rupiah(l.bonus_amount)}</td>}
                  </tr>
                ))}
              </DataTable>
            )}
          </div>
        </Card>
        <Card className="xl:col-span-2" title="Riwayat Bonus" subtitle="Per periode bulan" padded={false}>
          <div className="p-5">
            {bonus.length === 0 ? <Empty>Belum ada bonus.</Empty> : (
              <ul className="space-y-2">
                {bonus.map((b, i) => (
                  <li key={i} className="flex items-center justify-between rounded-lg border border-spa-border bg-white p-3 text-sm">
                    <div>
                      <p className="font-bold">{monthLabel(b.period_month)}</p>
                      <p className="text-xs text-spa-muted">{b.cnt} item{b.paid_at ? ` • dibayar ${fmtDateTime(b.paid_at)}` : ""}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold">{rupiah(b.total)}</p>
                      <Badge tone={BONUS_TONE[b.approval_status][0]}>{BONUS_TONE[b.approval_status][1]}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
