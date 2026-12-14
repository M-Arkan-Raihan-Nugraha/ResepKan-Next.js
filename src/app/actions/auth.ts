"use server";

import { revalidatePath } from "next/cache";
import { getSiteUrl } from "@/lib/supabase/config";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getDeviceId } from "@/lib/session";
import { migrateFavorites } from "@/lib/data/store";

import type { AuthState } from "@/lib/auth-state";

const NOT_CONFIGURED =
  "Fitur masuk belum tersedia. Kamu tetap bisa menjelajah resep sebagai tamu.";

function authCallbackUrl(next: string): string {
  return `${getSiteUrl().replace(/\/+$/, "")}/auth/callback?next=${encodeURIComponent(next)}`;
}

async function migrateDeviceFavorites(userId: string): Promise<void> {
  const deviceId = await getDeviceId();
  if (deviceId !== userId) {
    await migrateFavorites(deviceId, userId).catch(() => {});
  }
}

function field(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function translateError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) return "Email atau kata sandi salah.";
  if (normalized.includes("email not confirmed")) return "Email belum dikonfirmasi. Cek kotak masukmu.";
  if (normalized.includes("user already registered")) return "Email ini sudah terdaftar. Coba masuk.";
  if (normalized.includes("password should be")) return "Kata sandi minimal 6 karakter.";
  if (normalized.includes("rate limit")) return "Terlalu banyak percobaan. Coba lagi beberapa saat.";
  if (normalized.includes("invalid email")) return "Format email tidak valid.";
  return message;
}

export async function signInAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return { status: "error", message: NOT_CONFIGURED };

  const email = field(formData, "email");
  const password = field(formData, "password");
  if (!email || !password) return { status: "error", message: "Email dan kata sandi wajib diisi." };

  const { error, data } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { status: "error", message: translateError(error.message) };

  // Pindahkan favorit tamu (deviceId) ke akun Supabase yang baru login.
  if (data.user) {
    await migrateDeviceFavorites(data.user.id);
  }

  revalidatePath("/", "layout");
  return { status: "success", message: "Berhasil masuk. Favoritmu sekarang tersinkron." };
}

export async function signUpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return { status: "error", message: NOT_CONFIGURED };

  const email = field(formData, "email");
  const password = field(formData, "password");
  const fullName = field(formData, "full_name");
  if (!email || !password) return { status: "error", message: "Email dan kata sandi wajib diisi." };
  if (password.length < 6) return { status: "error", message: "Kata sandi minimal 6 karakter." };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName || email.split("@")[0] },
      emailRedirectTo: authCallbackUrl("/profile"),
    },
  });
  if (error) return { status: "error", message: translateError(error.message) };

  if (data.session && data.user) {
    await migrateDeviceFavorites(data.user.id);
  }

  return {
    status: "success",
    message: data.session
      ? "Akun dibuat. Kamu sudah masuk."
      : "Akun dibuat. Cek email untuk konfirmasi, lalu masuk.",
    redirect: Boolean(data.session),
  };
}

export async function magicLinkAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return { status: "error", message: NOT_CONFIGURED };

  const email = field(formData, "email");
  if (!email) return { status: "error", message: "Masukkan email dulu." };

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: authCallbackUrl("/generate") },
  });
  if (error) return { status: "error", message: translateError(error.message) };

  return {
    status: "success",
    message: "Tautan masuk sudah dikirim. Cek email kamu.",
    redirect: false,
  };
}

/** Dipanggil dari /auth/callback setelah sesi Supabase selesai dibuat. */
export async function migrateFavoritesAction(): Promise<void> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await migrateDeviceFavorites(data.user.id);
  revalidatePath("/", "layout");
}

export async function signOutAction(): Promise<void> {
  const supabase = await getSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
}

export async function forgotPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return { status: "error", message: NOT_CONFIGURED };

  const email = field(formData, "email");
  if (!email) return { status: "error", message: "Masukkan email dulu." };

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: authCallbackUrl("/reset-password"),
  });
  if (error) return { status: "error", message: translateError(error.message) };

  return {
    status: "success",
    message: "Jika email terdaftar, tautan atur ulang kata sandi sudah dikirim. Cek kotak masukmu.",
    redirect: false,
  };
}

export async function updatePasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return { status: "error", message: NOT_CONFIGURED };

  const password = field(formData, "password");
  const confirmation = field(formData, "password_confirmation");
  if (password.length < 6) {
    return { status: "error", message: "Kata sandi minimal 6 karakter." };
  }
  if (password !== confirmation) {
    return { status: "error", message: "Konfirmasi kata sandi tidak sama." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      status: "error",
      message: "Sesi atur ulang tidak ditemukan atau sudah kedaluwarsa. Minta tautan baru dari halaman masuk.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { status: "error", message: translateError(error.message) };

  return {
    status: "success",
    message: "Kata sandi berhasil diubah. Kamu sudah masuk.",
    redirect: true,
  };
}
