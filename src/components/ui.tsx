import type { ReactNode } from "react";

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-spa-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-spa-primary-soft disabled:opacity-50",
  gold:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-spa-accent px-4 py-2 text-sm font-bold text-spa-text transition hover:brightness-95 disabled:opacity-50",
  outline:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-spa-border bg-white px-4 py-2 text-sm font-semibold text-spa-text transition hover:border-spa-primary",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50",
  sm: "px-3 py-1.5 text-xs",
};

export const input =
  "w-full rounded-lg border border-spa-border bg-white px-3 py-2 text-sm text-spa-text placeholder:text-spa-muted/70 focus:border-spa-accent focus:outline-none focus:ring-1 focus:ring-spa-accent";

export function Card({
  title, subtitle, action, children, className = "", padded = true,
}: {
  title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string; padded?: boolean;
}) {
  return (
    <section className={`rounded-xl border border-spa-border bg-spa-surface shadow-[0_1px_3px_rgba(62,39,35,0.06)] ${className}`}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-spa-border/70 px-5 py-4">
          <div>
            {title && <h2 className="text-base font-extrabold text-spa-text">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-spa-muted">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 print:hidden">
      <div>
        <h1 className="text-2xl font-extrabold text-spa-text">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-spa-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

const tones: Record<string, string> = {
  gold: "bg-spa-accent/15 text-[#8a5f0a] border-spa-accent/40",
  green: "bg-emerald-50 text-emerald-800 border-emerald-200",
  red: "bg-red-50 text-red-700 border-red-200",
  gray: "bg-stone-100 text-stone-600 border-stone-200",
  brown: "bg-spa-primary text-white border-spa-primary",
  blue: "bg-sky-50 text-sky-800 border-sky-200",
};

export function Badge({ tone = "gray", children }: { tone?: keyof typeof tones | string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${tones[tone] ?? tones.gray}`}>
      {children}
    </span>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-spa-text">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-spa-muted">{hint}</span>}
    </label>
  );
}

export function Flash({ error, ok }: { error?: string; ok?: string }) {
  if (!error && !ok) return null;
  return (
    <div
      role="status"
      className={`mb-5 rounded-lg border px-4 py-3 text-sm font-semibold print:hidden ${
        error ? "border-red-300 bg-red-50 text-red-800" : "border-emerald-300 bg-emerald-50 text-emerald-800"
      }`}
    >
      {error ?? ok}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-spa-border px-4 py-8 text-center text-sm text-spa-muted">{children}</p>;
}

export const th = "bg-spa-primary px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-white";
export const td = "px-4 py-3 text-sm";

export function DataTable({ head, children, className = "" }: { head: string[]; children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-x-auto rounded-lg border border-spa-border ${className}`}>
      <table className="w-full min-w-[560px] border-collapse">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} className={th}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr:nth-child(even)]:bg-spa-canvas/60 [&>tr]:border-t [&>tr]:border-spa-border/70">{children}</tbody>
      </table>
    </div>
  );
}

export type SP = Promise<Record<string, string | string[] | undefined>>;
export async function readSP(sp: SP) {
  const o = await sp;
  const get = (k: string) => (Array.isArray(o[k]) ? (o[k] as string[])[0] : (o[k] as string | undefined));
  return { get, error: get("error"), ok: get("ok") };
}
