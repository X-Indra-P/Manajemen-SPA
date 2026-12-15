"use server";

import { redirect } from "next/navigation";
import { one } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "Username dan password wajib diisi." };
  const u = one<{ id: number; password_hash: string; is_active: number }>(
    "SELECT id, password_hash, is_active FROM users WHERE lower(username) = ?",
    username,
  );
  if (!u || !verifyPassword(password, u.password_hash)) return { error: "Username atau password salah." };
  if (!u.is_active) return { error: "Akun ini dinonaktifkan. Hubungi Super Admin." };
  await createSession(u.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
