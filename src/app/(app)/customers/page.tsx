import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { addCustomer } from "@/actions/master";
import { Card, DataTable, Empty, Field, Flash, PageHeader, btn, input, readSP, td, type SP } from "@/components/ui";

export default async function CustomersPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const { get, error, ok } = await readSP(searchParams);
  const q = (get("q") ?? "").trim();
  const like = `%${q}%`;
  const rows = all<{ id: number; customer_code: string; name: string; phone: string | null; created_at: string; visits: number; last_visit: string | null }>(
    `SELECT c.id, c.customer_code, c.name, c.phone, c.created_at,
        (SELECT COUNT(*) FROM transactions t WHERE t.customer_id=c.id AND t.status='paid') AS visits,
        (SELECT MAX(paid_at) FROM transactions t WHERE t.customer_id=c.id AND t.status='paid') AS last_visit
     FROM customers c
     WHERE ? = '' OR c.name LIKE ? OR c.phone LIKE ? OR c.customer_code LIKE ?
     ORDER BY c.name LIMIT 200`,
    q, like, like, like,
  );

  return (
    <>
      <PageHeader title="Manajemen Customer" subtitle="Pendaftaran, pencarian cepat, dan riwayat kunjungan." />
      <Flash error={error} ok={ok} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={`Daftar Customer (${rows.length})`} padded={false}
          action={
            <form className="relative w-64 max-w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-spa-muted" />
              <input name="q" defaultValue={q} placeholder="Cari nama / telepon" className={`${input} pl-9`} />
            </form>
          }
        >
          <div className="p-5">
            {rows.length === 0 ? (
              <Empty>Tidak ada customer yang cocok dengan pencarian.</Empty>
            ) : (
              <DataTable head={["Kode", "Nama", "Telepon", "Kunjungan", "Terakhir", ""]}>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td className={`${td} font-semibold text-spa-muted`}>{c.customer_code}</td>
                    <td className={`${td} font-bold`}>{c.name}</td>
                    <td className={td}>{c.phone ?? "-"}</td>
                    <td className={td}>{c.visits}x</td>
                    <td className={td}>{fmtDate(c.last_visit)}</td>
                    <td className={`${td} text-right`}>
                      <Link href={`/customers/${c.id}`} className={`${btn.outline} ${btn.sm}`}>Detail</Link>
                    </td>
                  </tr>
                ))}
              </DataTable>
            )}
          </div>
        </Card>
        <Card title="Pendaftaran Customer" subtitle="Isi data singkat customer baru">
          <form action={addCustomer} className="space-y-3">
            <Field label="Nama lengkap"><input name="name" required className={input} /></Field>
            <Field label="Nomor telepon"><input name="phone" inputMode="tel" className={input} /></Field>
            <Field label="Catatan preferensi"><textarea name="notes" rows={3} className={input} /></Field>
            <button className={`${btn.primary} w-full`}><Plus className="h-4 w-4" /> Simpan Customer</button>
          </form>
        </Card>
      </div>
    </>
  );
}
