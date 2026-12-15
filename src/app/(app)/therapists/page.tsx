import Link from "next/link";
import { Plus, Save } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { addTherapist, updateTherapist } from "@/actions/master";
import { Badge, Card, Field, Flash, PageHeader, btn, input, readSP, type SP } from "@/components/ui";

const STATUS: Record<string, { label: string; tone: string }> = {
  available: { label: "Tersedia", tone: "green" },
  busy: { label: "Sedang Bertugas", tone: "gold" },
  off: { label: "Libur", tone: "gray" },
};

export default async function TherapistsPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const { error, ok } = await readSP(searchParams);
  const rows = all<{ id: number; therapist_code: string; name: string; phone: string | null; status: string; is_active: number; sessions: number }>(
    `SELECT t.*, (SELECT COUNT(*) FROM transaction_items ti WHERE ti.therapist_id=t.id) AS sessions
     FROM therapists t ORDER BY t.is_active DESC, t.name`,
  );
  const summary = {
    available: rows.filter((r) => r.is_active && r.status === "available").length,
    busy: rows.filter((r) => r.is_active && r.status === "busy").length,
    off: rows.filter((r) => r.is_active && r.status === "off").length,
  };

  return (
    <>
      <PageHeader title="Manajemen Terapis" subtitle="Profil, status operasional, log penugasan, dan rekap bonus." />
      <Flash error={error} ok={ok} />
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[["Tersedia", summary.available], ["Sedang Bertugas", summary.busy], ["Libur", summary.off]].map(([l, v]) => (
          <div key={l} className="rounded-xl border border-spa-border bg-spa-surface p-4 text-center">
            <p className="text-2xl font-extrabold">{v}</p><p className="text-xs text-spa-muted">{l}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-2">
          {rows.map((t) => {
            const s = STATUS[t.status];
            return (
              <div key={t.id} className={`rounded-xl border border-spa-border bg-spa-surface p-4 ${t.is_active ? "" : "opacity-60"}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-spa-primary text-sm font-extrabold text-spa-accent">{t.name.slice(0, 1)}</span>
                    <div>
                      <Link href={`/therapists/${t.id}`} className="font-extrabold text-spa-text hover:underline">{t.name}</Link>
                      <p className="text-xs text-spa-muted">{t.therapist_code} • {t.phone ?? "tanpa telepon"} • {t.sessions} layanan</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!t.is_active && <Badge tone="red">Nonaktif</Badge>}
                    <Badge tone={s.tone}>{s.label}</Badge>
                    <Link href={`/therapists/${t.id}`} className={`${btn.outline} ${btn.sm}`}>Log & Bonus</Link>
                  </div>
                </div>
                {isAdmin && (
                  <form action={updateTherapist} className="mt-3 grid gap-2 border-t border-spa-border/70 pt-3 sm:grid-cols-[1fr_1fr_auto_auto_auto]">
                    <input type="hidden" name="id" value={t.id} />
                    <input name="name" defaultValue={t.name} required aria-label="Nama" className={input} />
                    <input name="phone" defaultValue={t.phone ?? ""} aria-label="Telepon" placeholder="Telepon" className={input} />
                    <select name="status" defaultValue={t.status === "off" ? "off" : "available"} disabled={t.status === "busy"} aria-label="Status" className={input}>
                      <option value="available">Tersedia</option>
                      <option value="off">Libur</option>
                    </select>
                    <label className="flex items-center gap-2 text-xs font-semibold">
                      <input type="checkbox" name="is_active" value="1" defaultChecked={!!t.is_active} /> Aktif
                    </label>
                    <button className={`${btn.primary} ${btn.sm}`}><Save className="h-3.5 w-3.5" /> Simpan</button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
        {isAdmin && (
          <Card title="Tambah Terapis" subtitle="Kode terapis dibuat otomatis">
            <form action={addTherapist} className="space-y-3">
              <Field label="Nama terapis"><input name="name" required className={input} /></Field>
              <Field label="Nomor telepon"><input name="phone" className={input} /></Field>
              <button className={`${btn.primary} w-full`}><Plus className="h-4 w-4" /> Tambah Terapis</button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
