import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one } from "./db";

export const SESSION_COOKIE = "spa_session";
const MAX_AGE = 60 * 60 * 12; // 12 jam

const secret = () => process.env.SESSION_SECRET ?? "spa-local-dev-secret-ganti-di-produksi";

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export type SessionUser = {
  id: number;
  username: string;
  full_name: string;
  role: "admin" | "kasir";
};

export async function createSession(userId: number) {
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  const jar = await cookies();
  jar.set(SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL),
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { uid: number; exp: number };
    if (!uid || exp < Date.now()) return null;
    const u = one<SessionUser>(
      "SELECT id, username, full_name, role FROM users WHERE id = ? AND is_active = 1",
      uid,
    );
    return u ?? null;
  } catch {
    return null;
  }
}

export async function requireUser() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  return u;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "admin") redirect("/dashboard?error=" + encodeURIComponent("Halaman ini khusus Super Admin."));
  return u;
}
