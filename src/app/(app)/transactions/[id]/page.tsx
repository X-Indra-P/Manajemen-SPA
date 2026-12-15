import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getInvoice } from "@/lib/invoice";
import { fmtDateTime, rupiah } from "@/lib/format";
import PrintButton from "@/components/print-button";
import { Flash, PageHeader, btn, readSP, type SP } from "@/components/ui";

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireUser();
  const { id } = await params;
  const { error, ok } = await readSP(searchParams);
  const inv = getInvoice(Number(id));
  if (!inv) notFound();
  if (inv.status !== "paid") redirect(`/pos/${inv.id}`);

  return (
    <>
      <PageHeader title="Invoice" subtitle={inv.invoice_no}>
        <Link href="/transactions" className={btn.outline}><ArrowLeft className="h-4 w-4" /> Riwayat</Link>
        <PrintButton />
        <a href={`/api/pdf/invoice/${inv.id}`} className={btn.gold}><Download className="h-4 w-4" /> Unduh PDF</a>
      </PageHeader>
      <Flash error={error} ok={ok} />
      <article className="mx-auto max-w-2xl rounded-xl border border-spa-border bg-spa-surface p-8 print:max-w-none print:border-0 print:p-0">
        <header className="flex items-start justify-between border-b-2 border-spa-primary pb-5">
          <div>
            <h2 className="text-2xl font-extrabold text-spa-primary">TERAPI &amp; SPA</h2>
            <p className="text-xs text-spa-muted">Invoice Pembayaran</p>
          </div>
          <div className="text-right">
            <p className="font-extrabold">{inv.invoice_no}</p>
            <p className="text-xs text-spa-muted">{fmtDateTime(inv.paid_at)}</p>
            <span className="mt-1 inline-block rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-extrabold text-white">LUNAS</span>
          </div>
        </header>
        <section className="grid grid-cols-2 gap-4 py-5 text-sm">
          <div><p className="text-xs font-semibold text-spa-muted">Customer</p><p className="font-bold">{inv.customer}</p><p className="text-xs">{inv.phone ?? ""}</p></div>
          <div className="text-right"><p className="text-xs font-semibold text-spa-muted">Kasir</p><p className="font-bold">{inv.cashier}</p></div>
        </section>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-spa-primary text-left text-xs uppercase text-white">
              <th className="px-3 py-2">Layanan</th><th className="px-3 py-2">Terapis</th><th className="px-3 py-2 text-right">Harga</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((i) => (
              <tr key={i.id} className="border-b border-spa-border">
                <td className="px-3 py-2"><b>{i.item_name}</b><span className="block text-xs text-spa-muted">{i.item_type === "package" ? `Paket • ${i.duration_minutes} menit` : "Add-on"}</span></td>
                <td className="px-3 py-2">{i.therapist}</td>
                <td className="px-3 py-2 text-right">{rupiah(i.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto mt-4 w-full max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupiah(inv.subtotal)}</dd></div>
          {inv.voucher_discount > 0 && <div className="flex justify-between"><dt>Voucher ({inv.voucher_code})</dt><dd>− {rupiah(inv.voucher_discount)}</dd></div>}
          <div className="flex justify-between border-t-2 border-spa-primary pt-2 text-lg font-extrabold"><dt>Total Bayar</dt><dd>{rupiah(inv.total_amount)}</dd></div>
          <div className="flex justify-between text-spa-muted"><dt>Dibayar tunai</dt><dd>{rupiah(inv.cash_paid)}</dd></div>
        </dl>
        <p className="mt-8 border-t border-spa-border pt-4 text-center text-xs text-spa-muted">Terima kasih atas kunjungan Anda.</p>
      </article>
    </>
  );
}
