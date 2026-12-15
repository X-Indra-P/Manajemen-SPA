import { DatabaseBackup, KeyRound, Plus, Power } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { addUser, resetData, resetPassword, toggleUser } from "@/actions/admin";
import { Badge, Card, DataTable, Field, Flash, PageHeader, btn, input, readSP, td, type SP } from "@/components/ui";

export default async function UsersPage({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin();
  const { error, ok } = await readSP(searchParams);
  const users = all<{ id: number; username: string; full_name: string; role: string; is_active: number; created_at: string }>(
    "SELECT id, username, full_name, role, is_active, created_at FROM users ORDER BY role, username",
  );

  return (
    <>
      <PageHeader title="Pengguna & Data" subtitle="Manajemen akun Super Admin / Kasir dan pengelolaan data sistem." />
      <Flash error={error} ok={ok} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Daftar Pengguna" padded={false}>
          <div className="p-5">
            <DataTable head={["Pengguna", "Peran", "Dibuat", "Status", "Aksi"]}>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className={td}><b>{u.full_name}</b><p className="text-xs text-spa-muted">@{u.username}</p></td>
                  <td className={td}><Badge tone={u.role === "admin" ? "brown" : "gold"}>{u.role === "admin" ? "Super Admin" : "Kasir"}</Badge></td>
                  <td className={`${td} text-xs`}>{fmtDate(u.created_at)}</td>
                  <td className={td}><Badge tone={u.is_active ? "green" : "red"}>{u.is_active ? "Aktif" : "Nonaktif"}</Badge></td>
                  <td className={td}>
                    <div className="flex flex-wrap items-center gap-2">
                      {u.id !== me.id && (
                        <form action={toggleUser}><input type="hidden" name="id" value={u.id} />
                          <button className={`${btn.outline} ${btn.sm}`}><Power className="h-3.5 w-3.5" /> {u.is_active ? "Nonaktifkan" : "Aktifkan"}</button>
                        </form>
                      )}
                      <form action={resetPassword} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={u.id} />
                        <input name="password" type="password" placeholder="Password baru" minLength={6} required aria-label="Password baru" className={`${input} w-32 !py-1.5 text-xs`} />
                        <button aria-label="Ubah password" className={`${btn.outline} ${btn.sm}`}><KeyRound className="h-3.5 w-3.5" /></button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </DataTable>
          </div>
        </Card>
        <Card title="Tambah Pengguna">
          <form action={addUser} className="space-y-3">
            <Field label="Nama lengkap"><input name="full_name" required className={input} /></Field>
            <Field label="Username"><input name="username" required autoComplete="off" className={input} /></Field>
            <Field label="Password (min. 6 karakter)"><input name="password" type="password" minLength={6} required autoComplete="new-password" className={input} /></Field>
            <Field label="Peran">
              <select name="role" className={input}><option value="kasir">Kasir (Front Desk)</option><option value="admin">Super Admin (Owner)</option></select>
            </Field>
            <button className={`${btn.primary} w-full`}><Plus className="h-4 w-4" /> Tambah Pengguna</button>
          </form>
        </Card>
      </div>

      <Card className="mt-6 border-red-200" title="Manajemen Data Sistem" subtitle="Gunakan saat berpindah dari data contoh ke operasional sebenarnya. Tindakan ini tidak dapat dibatalkan.">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { mode: "sample", title: "Muat Ulang Data Contoh", desc: "Menghapus semua data lalu mengisi ulang data contoh (paket, terapis, customer, transaksi, dll).", cls: btn.outline },
            { mode: "operational", title: "Kosongkan Transaksi & Customer", desc: "Menghapus customer, transaksi, voucher, bonus, dan pengeluaran. Paket, add-on, dan terapis dipertahankan.", cls: btn.gold },
            { mode: "all", title: "Kosongkan Semua Data", desc: "Menghapus seluruh data master & transaksi. Hanya akun pengguna yang dipertahankan.", cls: btn.danger },
          ].map((o) => (
            <form key={o.mode} action={resetData} className="flex flex-col rounded-lg border border-spa-border bg-white p-4">
              <input type="hidden" name="mode" value={o.mode} />
              <p className="flex items-center gap-2 text-sm font-extrabold"><DatabaseBackup className="h-4 w-4" />{o.title}</p>
              <p className="mb-3 mt-1 flex-1 text-xs text-spa-muted">{o.desc}</p>
              <input name="confirm" placeholder='Ketik "RESET"' autoComplete="off" className={`${input} mb-2`} />
              <button className={o.cls}>Jalankan</button>
            </form>
          ))}
        </div>
      </Card>
    </>
  );
}
