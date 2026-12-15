import Link from "next/link";
import { Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtDateTime, rupiah } from "@/lib/format";
import { Badge, Card, DataTable, Empty, Flash, PageHeader, btn, input, readSP, td, type SP } from "@/components/ui";

export default async function TransactionsPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const { get, error, ok } = await readSP(searchParams);
  const q = (get("q") ?? "").trim();
  const status = get("status") === "paid" || get("status") === "draft" ? get("status")! : "";
  const like = `%${q}%`;
  const rows = all<{ id: number; invoice_no: string; status: string; customer: string; cashier: string; total: number; voucher_discount: number; at: string }>(
    `SELECT t.id, t.invoice_no, t.status, c.name AS customer, u.full_name AS cashier,
        CASE WHEN t.status='paid' THEN t.total_amount ELSE t.subtotal END AS total,
        t.voucher_discount, COALESCE(t.paid_at, t.created_at) AS at
     FROM transactions t JOIN customers c ON c.id=t.customer_id JOIN users u ON u.id=t.cashier_id
     WHERE (? = '' OR t.status = ?) AND (? = '' OR t.invoice_no LIKE ? OR c.name LIKE ?)
     ORDER BY at DESC LIMIT 200`,
    status, status, q, like, like,
  );
  const tab = (value: string, label: string) => (
    <Link
      href={`/transactions?status=${value}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
      className={`rounded-lg px-3 py-1.5 text-sm font-bold ${status === value ? "bg-spa-primary text-white" : "border border-spa-border bg-white"}`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader title="Riwayat Transaksi" subtitle="Seluruh invoice lunas dan sesi yang masih berjalan." />
      <Flash error={error} ok={ok} />
      <Card padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-spa-border/70 p-4">
          <div className="flex gap-2">{tab("", "Semua")}{tab("paid", "Lunas")}{tab("draft", "Berjalan")}</div>
          <form className="relative w-64 max-w-full">
            {status && <input type="hidden" name="status" value={status} />}
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-spa-muted" />
            <input name="q" defaultValue={q} placeholder="Cari invoice / customer" className={`${input} pl-9`} />
          </form>
        </div>
        <div className="p-4">
          {rows.length === 0 ? <Empty>Tidak ada transaksi.</Empty> : (
            <DataTable head={["Invoice", "Customer", "Waktu", "Kasir", "Total", "Status", ""]}>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={`${td} font-bold`}>{r.invoice_no}</td>
                  <td className={td}>{r.customer}</td>
                  <td className={`${td} whitespace-nowrap text-xs`}>{fmtDateTime(r.at)}</td>
                  <td className={`${td} text-xs`}>{r.cashier}</td>
                  <td className={`${td} font-bold`}>{rupiah(r.total)}{r.voucher_discount > 0 && <span className="block text-[11px] font-normal text-spa-muted">voucher −{rupiah(r.voucher_discount)}</span>}</td>
                  <td className={td}><Badge tone={r.status === "paid" ? "green" : "gold"}>{r.status === "paid" ? "Lunas" : "Berjalan"}</Badge></td>
                  <td className={`${td} text-right`}>
                    <Link href={r.status === "paid" ? `/transactions/${r.id}` : `/pos/${r.id}`} className={`${btn.outline} ${btn.sm}`}>
                      {r.status === "paid" ? "Invoice" : "Lanjutkan"}
                    </Link>
                  </td>
                </tr>
              ))}
            </DataTable>
          )}
        </div>
      </Card>
    </>
  );
}
