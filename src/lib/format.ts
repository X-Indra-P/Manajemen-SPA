const pad = (n: number) => String(n).padStart(2, "0");

export const rupiah = (n: number | null | undefined) =>
  "Rp " + Math.round(n ?? 0).toLocaleString("id-ID");

export const rupiahShort = (n: number) => {
  const v = Math.round(n);
  if (Math.abs(v) >= 1_000_000_000) return `Rp ${(v / 1_000_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 1_000_000) return `Rp ${(v / 1_000_000).toFixed(1)}jt`;
  if (Math.abs(v) >= 1_000) return `Rp ${Math.round(v / 1_000)}rb`;
  return `Rp ${v}`;
};

export function nowStr(d: Date = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function todayStr(d: Date = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthStr(d: Date = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function addMonths(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  return monthStr(new Date(y, m - 1 + delta, 1));
}

export function addDays(date: string, delta: number) {
  const [y, m, d] = date.split("-").map(Number);
  return todayStr(new Date(y, m - 1, d + delta));
}

export function parseDate(s: string) {
  return new Date(s.length > 10 ? s.replace(" ", "T") : `${s}T00:00:00`);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTHS_LONG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function fmtDate(s: string | null | undefined) {
  if (!s) return "-";
  const d = parseDate(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtDateTime(s: string | null | undefined) {
  if (!s) return "-";
  const d = parseDate(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function monthLabel(m: string) {
  const [y, mm] = m.split("-").map(Number);
  return `${MONTHS_LONG[mm - 1]} ${y}`;
}

export function monthShort(m: string) {
  const [, mm] = m.split("-").map(Number);
  return MONTHS_LONG[mm - 1];
}

export function longToday() {
  const d = new Date();
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  return `${days[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function timeAgo(s: string) {
  const diff = Math.max(0, Date.now() - parseDate(s).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "baru saja";
  if (min < 60) return `${min} menit lalu`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  return `${d} hari lalu`;
}

export function growth(cur: number, prev: number) {
  if (prev === 0) return cur > 0 ? 100 : 0;
  return Math.round(((cur - prev) / prev) * 1000) / 10;
}
