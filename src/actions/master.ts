"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser, requireAdmin } from "@/lib/auth";
import { one, run } from "@/lib/db";
import { createCustomer, fail, int, str, succeed } from "@/lib/domain";
import { nowStr } from "@/lib/format";

export async function addCustomer(formData: FormData) {
  await requireUser();
  const name = str(formData.get("name"));
  const phone = str(formData.get("phone"));
  if (!name) fail("/customers", "Nama customer wajib diisi.");
  if (phone && one("SELECT 1 AS x FROM customers WHERE phone = ?", phone))
    fail("/customers", "Nomor telepon sudah terdaftar pada customer lain.");
  createCustomer(name, phone, str(formData.get("notes")));
  revalidatePath("/customers");
  succeed("/customers", `Customer ${name} berhasil didaftarkan.`);
}

export async function updateCustomer(formData: FormData) {
  await requireUser();
  const id = int(formData.get("id"));
  const name = str(formData.get("name"));
  if (!name) fail(`/customers/${id}`, "Nama customer wajib diisi.");
  run(
    "UPDATE customers SET name=?, phone=?, notes=? WHERE id=?",
    name, str(formData.get("phone")) || null, str(formData.get("notes")) || null, id,
  );
  revalidatePath("/customers");
  succeed(`/customers/${id}`, "Profil customer diperbarui.");
}

/* ---------------- Terapis ---------------- */

export async function addTherapist(formData: FormData) {
  await requireAdmin();
  const name = str(formData.get("name"));
  if (!name) fail("/therapists", "Nama terapis wajib diisi.");
  const n = one<{ n: number }>("SELECT COALESCE(MAX(id),0)+1 AS n FROM therapists")!.n;
  run(
    "INSERT INTO therapists (therapist_code, name, phone, status, is_active, created_at) VALUES (?,?,?,'available',1,?)",
    "TRP-" + String(n).padStart(3, "0"), name, str(formData.get("phone")) || null, nowStr(),
  );
  revalidatePath("/therapists");
  succeed("/therapists", `Terapis ${name} ditambahkan.`);
}

export async function updateTherapist(formData: FormData) {
  await requireAdmin();
  const id = int(formData.get("id"));
  const name = str(formData.get("name"));
  if (!name) fail("/therapists", "Nama terapis wajib diisi.");
  const t = one<{ status: string }>("SELECT status FROM therapists WHERE id=?", id);
  if (!t) fail("/therapists", "Terapis tidak ditemukan.");
  let status = str(formData.get("status"));
  if (t.status === "busy") status = "busy"; // status sedang bertugas dikelola otomatis oleh POS
  else if (status !== "off") status = "available";
  const active = formData.get("is_active") === "1" ? 1 : 0;
  run("UPDATE therapists SET name=?, phone=?, status=?, is_active=? WHERE id=?", name, str(formData.get("phone")) || null, status, active, id);
  revalidatePath("/therapists");
  succeed("/therapists", "Data terapis diperbarui.");
}

/* ---------------- Paket & Add-on ---------------- */

export async function savePackage(formData: FormData) {
  await requireAdmin();
  const id = int(formData.get("id"));
  const name = str(formData.get("package_name"));
  const duration = int(formData.get("duration_minutes"));
  const price = int(formData.get("price"));
  if (!name || duration <= 0 || price < 0) fail("/packages", "Nama, durasi, dan harga paket wajib valid.");
  const bonus = Math.max(0, int(formData.get("base_bonus")));
  const desc = str(formData.get("description")) || null;
  if (id) {
    run("UPDATE packages SET package_name=?, description=?, duration_minutes=?, price=?, base_bonus=? WHERE id=?", name, desc, duration, price, bonus, id);
  } else {
    run("INSERT INTO packages (package_name, description, duration_minutes, price, base_bonus, is_active) VALUES (?,?,?,?,?,1)", name, desc, duration, price, bonus);
  }
  revalidatePath("/packages");
  succeed("/packages", `Paket ${name} disimpan.`);
}

export async function togglePackage(formData: FormData) {
  await requireAdmin();
  run("UPDATE packages SET is_active = 1 - is_active WHERE id=?", int(formData.get("id")));
  revalidatePath("/packages");
  redirect("/packages");
}

export async function saveAddon(formData: FormData) {
  await requireAdmin();
  const id = int(formData.get("id"));
  const name = str(formData.get("addon_name"));
  const price = int(formData.get("price"));
  if (!name || price < 0) fail("/packages", "Nama dan harga add-on wajib valid.");
  const bonus = Math.max(0, int(formData.get("addon_bonus")));
  if (id) {
    run("UPDATE addons SET addon_name=?, price=?, addon_bonus=? WHERE id=?", name, price, bonus, id);
  } else {
    run("INSERT INTO addons (addon_name, price, addon_bonus, is_active) VALUES (?,?,?,1)", name, price, bonus);
  }
  revalidatePath("/packages");
  succeed("/packages", `Add-on ${name} disimpan.`);
}

export async function toggleAddon(formData: FormData) {
  await requireAdmin();
  run("UPDATE addons SET is_active = 1 - is_active WHERE id=?", int(formData.get("id")));
  revalidatePath("/packages");
  redirect("/packages");
}
