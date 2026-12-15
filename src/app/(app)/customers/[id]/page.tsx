import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Hourglass, ReceiptText, Save } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { fmtDate, fmtDateTime, rupiah } from "@/lib/format";
import { updateCustomer } from "@/actions/master";
import { Badge, Card, Empty, Field, Flash, PageHeader, btn, input, readSP, type SP } from "@/components/ui";

export default async function CustomerDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireUser();
  const { id } = await params;
  const { error, ok } = await readSP(searchParams);
  const c = one<{ id: number; customer_code: string; name: string; phone: string | null; notes: string | null; created_at: string }>(
    "SELECT * FROM customers WHERE id=?", Number(id),
  );
  if (!c) notFound();

  const txs = all<{ id: number; invoice_no: string; status: string; total_amount: number; subtotal: number; created_at: string; paid_at: string | null }>(
    "SELECT * FROM transactions WHERE customer_id=? ORDER BY created_at DESC", c.id,
  );
  const items = all<{ transaction_id: number; item_type: string; item_name: string; therapist: string; price: number }>(
    `SELECT ti.transaction_id, ti.item_type, ti.item_name, th.name AS therapist, ti.price
     FROM transaction_items ti JOIN therapists th ON th.id=ti.therapist_id
     WHERE ti.transaction_id IN (SELECT id FROM transactions WHERE customer_id=?) ORDER BY ti.id`, c.id,
  );
  const paid = txs.filter((t) => t.status === "paid");
  const activeBill = txs.find((t) => t.status === "draft");
  const spent = paid.reduce((s, t) => s + t.total_amount, 0);

  return (
    <>
      <PageHeader title={c.name} subtitle={`${c.customer_code} • Terdaftar ${fmtDate(c.created_at)}`}>
        <Link href="/customers" className={btn.outline}><ArrowLeft className="h-4 w-4" /> Kembali</Link>
        {activeBill ? (
          <Link href={`/pos/${activeBill.id}`} className={btn.outline}>
            <Hourglass className="h-4 w-4 text-spa-accent" /> Sedang Sesi ({activeBill.invoice_no})
          </Link>
        ) : (
          <form action="/pos"><input type="hidden" name="q" value={c.name} /><button className={btn.gold}><ReceiptText className="h-4 w-4" /> Transaksi Baru</button></form>
        )}
      </PageHeader>
      <Flash error={error} ok={ok} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <Card title="Profil Customer">
            <form action={updateCustomer} className="space-y-3">
              <input type="hidden" name="id" value={c.id} />
              <Field label="Nama lengkap"><input name="name" defaultValue={c.name} required className={input} /></Field>
              <Field label="Nomor telepon"><input name="phone" defaultValue={c.phone ?? ""} className={input} /></Field>
              <Field label="Catatan preferensi"><textarea name="notes" rows={3} defaultValue={c.notes ?? ""} className={input} /></Field>
              <button className={`${btn.primary} w-full`}><Save className="h-4 w-4" /> Simpan Perubahan</button>
            </form>
          </Card>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-spa-border bg-spa-surface p-4"><p className="text-2xl font-extrabold">{paid.length}</p><p className="text-xs text-spa-muted">Total kunjungan</p></div>
            <div className="rounded-xl border border-spa-border bg-spa-surface p-4"><p className="text-xl font-extrabold">{rupiah(spent)}</p><p className="text-xs text-spa-muted">Total belanja</p></div>
          </div>
        </div>
        <Card className="xl:col-span-2" title="Riwayat Kunjungan & Layanan" subtitle="Paket terapi dan layanan tambahan yang pernah diambil">
          {txs.length === 0 ? (
            <Empty>Customer ini belum memiliki transaksi.</Empty>
          ) : (
            <div className="space-y-4">
              {txs.map((t) => (
                <div key={t.id} className="rounded-lg border border-spa-border bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link href={t.status === "paid" ? `/transactions/${t.id}` : `/pos/${t.id}`} className="font-extrabold text-spa-primary hover:underline">{t.invoice_no}</Link>
                      <p className="text-xs text-spa-muted">{fmtDateTime(t.paid_at ?? t.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={t.status === "paid" ? "green" : "gold"}>{t.status === "paid" ? "Lunas" : "Sesi berjalan"}</Badge>
                      <b>{rupiah(t.status === "paid" ? t.total_amount : t.subtotal)}</b>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-1 text-sm">
                    {items.filter((i) => i.transaction_id === t.id).map((i, k) => (
                      <li key={k} className="flex justify-between gap-3 border-t border-spa-border/60 pt-1.5">
                        <span>{i.item_name} <span className="text-xs text-spa-muted">• {i.item_type === "package" ? "Paket" : "Add-on"} • {i.therapist}</span></span>
                        <span className="text-spa-muted">{rupiah(i.price)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
