import { Plus, Power, Save } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { all } from "@/lib/db";
import { rupiah } from "@/lib/format";
import { saveAddon, savePackage, toggleAddon, togglePackage } from "@/actions/master";
import { Badge, Card, Flash, PageHeader, btn, input, readSP, type SP } from "@/components/ui";

type Pkg = { id: number; package_name: string; description: string | null; duration_minutes: number; price: number; base_bonus: number; is_active: number };
type Addon = { id: number; addon_name: string; price: number; addon_bonus: number; is_active: number };

export default async function PackagesPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const { error, ok } = await readSP(searchParams);
  const packages = all<Pkg>("SELECT * FROM packages ORDER BY is_active DESC, duration_minutes, package_name");
  const addons = all<Addon>("SELECT * FROM addons ORDER BY is_active DESC, addon_name");
  const lbl = "mb-1 block text-[11px] font-semibold text-spa-muted";

  return (
    <>
      <PageHeader title="Paket Terapi & Layanan Tambahan" subtitle="Master harga, durasi, dan skema bonus terapis." />
      <Flash error={error} ok={ok} />

      <Card title="Master Paket Terapi & Spa" subtitle="Bonus dasar dibayarkan kepada terapis untuk setiap paket yang dikerjakan.">
        <div className="space-y-3">
          {packages.map((p) => (
            <form key={p.id} action={savePackage} className={`rounded-lg border border-spa-border bg-white p-3 ${p.is_active ? "" : "opacity-60"}`}>
              <input type="hidden" name="id" value={p.id} />
              <div className="grid gap-2 lg:grid-cols-[2fr_1fr_1.2fr_1.2fr_auto]">
                <div><span className={lbl}>Nama paket</span><input name="package_name" defaultValue={p.package_name} required className={input} /></div>
                <div><span className={lbl}>Durasi (menit)</span><input name="duration_minutes" type="number" min={1} defaultValue={p.duration_minutes} className={input} /></div>
                <div><span className={lbl}>Harga jual (Rp)</span><input name="price" type="number" min={0} defaultValue={p.price} className={input} /></div>
                <div><span className={lbl}>Bonus terapis (Rp)</span><input name="base_bonus" type="number" min={0} defaultValue={p.base_bonus} className={input} /></div>
                <div className="flex items-end gap-2">
                  <button className={`${btn.primary} ${btn.sm}`}><Save className="h-3.5 w-3.5" /> Simpan</button>
                  <button formAction={togglePackage} className={`${btn.outline} ${btn.sm}`}><Power className="h-3.5 w-3.5" /> {p.is_active ? "Nonaktifkan" : "Aktifkan"}</button>
                </div>
              </div>
              <div className="mt-2"><span className={lbl}>Deskripsi</span><input name="description" defaultValue={p.description ?? ""} className={input} /></div>
              {!p.is_active && <div className="mt-2"><Badge tone="red">Nonaktif</Badge></div>}
              <p className="mt-1 text-[11px] text-spa-muted">Harga saat ini {rupiah(p.price)}</p>
            </form>
          ))}
          <form action={savePackage} className="rounded-lg border-2 border-dashed border-spa-accent/60 bg-spa-accent/5 p-3">
            <p className="mb-2 text-sm font-extrabold">Tambah paket baru</p>
            <div className="grid gap-2 lg:grid-cols-[2fr_1fr_1.2fr_1.2fr_auto]">
              <input name="package_name" placeholder="Nama paket" required className={input} />
              <input name="duration_minutes" type="number" min={1} placeholder="Durasi (menit)" required className={input} />
              <input name="price" type="number" min={0} placeholder="Harga (Rp)" required className={input} />
              <input name="base_bonus" type="number" min={0} placeholder="Bonus (Rp)" className={input} />
              <button className={btn.gold}><Plus className="h-4 w-4" /> Tambah</button>
            </div>
            <input name="description" placeholder="Deskripsi layanan (opsional)" className={`${input} mt-2`} />
          </form>
        </div>
      </Card>

      <Card className="mt-6" title="Master Add-On & Skema Bonus" subtitle="Layanan tambahan yang dapat ditambahkan di tengah sesi terapi.">
        <div className="space-y-3">
          {addons.map((a) => (
            <form key={a.id} action={saveAddon} className={`grid gap-2 rounded-lg border border-spa-border bg-white p-3 lg:grid-cols-[2fr_1.2fr_1.2fr_auto] ${a.is_active ? "" : "opacity-60"}`}>
              <input type="hidden" name="id" value={a.id} />
              <div><span className={lbl}>Nama add-on</span><input name="addon_name" defaultValue={a.addon_name} required className={input} /></div>
              <div><span className={lbl}>Harga (Rp)</span><input name="price" type="number" min={0} defaultValue={a.price} className={input} /></div>
              <div><span className={lbl}>Bonus terapis (Rp)</span><input name="addon_bonus" type="number" min={0} defaultValue={a.addon_bonus} className={input} /></div>
              <div className="flex items-end gap-2">
                <button className={`${btn.primary} ${btn.sm}`}><Save className="h-3.5 w-3.5" /> Simpan</button>
                <button formAction={toggleAddon} className={`${btn.outline} ${btn.sm}`}><Power className="h-3.5 w-3.5" /> {a.is_active ? "Nonaktifkan" : "Aktifkan"}</button>
              </div>
            </form>
          ))}
          <form action={saveAddon} className="grid gap-2 rounded-lg border-2 border-dashed border-spa-accent/60 bg-spa-accent/5 p-3 lg:grid-cols-[2fr_1.2fr_1.2fr_auto]">
            <input name="addon_name" placeholder="Nama add-on baru" required className={input} />
            <input name="price" type="number" min={0} placeholder="Harga (Rp)" required className={input} />
            <input name="addon_bonus" type="number" min={0} placeholder="Bonus (Rp)" className={input} />
            <button className={btn.gold}><Plus className="h-4 w-4" /> Tambah</button>
          </form>
        </div>
      </Card>
    </>
  );
}
