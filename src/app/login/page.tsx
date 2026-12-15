import { redirect } from "next/navigation";
import { Flower2 } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "@/components/login-form";

export const metadata = { title: "Masuk — Sistem Manajemen Terapi & Spa" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-spa-primary p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-spa-accent/15" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-white/5" />
        <div className="relative flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-lg bg-spa-accent text-spa-primary">
            <Flower2 className="h-6 w-6" />
          </div>
          <span className="text-lg font-extrabold">Terapi &amp; Spa</span>
        </div>
        <div className="relative">
          <h1 className="text-4xl font-extrabold leading-tight">
            Kelola kasir, terapis,<br />dan keuangan dalam satu sistem.
          </h1>
          <p className="mt-4 max-w-md text-white/70">
            Open bill, add-on dinamis, bonus terapis otomatis, voucher, dan laporan PDF — semua tersimpan di database lokal.
          </p>
        </div>
        <p className="relative text-xs text-white/50">Sistem Manajemen Terapi &amp; Spa</p>
      </section>
      <section className="flex items-center justify-center bg-spa-canvas p-6">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-spa-primary text-spa-accent">
              <Flower2 className="h-5 w-5" />
            </div>
            <span className="font-extrabold">Terapi &amp; Spa</span>
          </div>
          <h2 className="text-2xl font-extrabold text-spa-text">Masuk ke akun Anda</h2>
          <p className="mb-6 mt-1 text-sm text-spa-muted">Gunakan akun Super Admin atau Kasir.</p>
          <div className="rounded-xl border border-spa-border bg-spa-surface p-6">
            <LoginForm />
          </div>
          <div className="mt-5 rounded-lg border border-spa-border bg-white/60 p-4 text-xs text-spa-muted">
            <p className="mb-1 font-bold text-spa-text">Akun contoh</p>
            <p>Super Admin: <code className="font-bold text-spa-text">admin</code> / <code className="font-bold text-spa-text">admin123</code></p>
            <p>Kasir: <code className="font-bold text-spa-text">kasir</code> / <code className="font-bold text-spa-text">kasir123</code></p>
          </div>
        </div>
      </section>
    </main>
  );
}
