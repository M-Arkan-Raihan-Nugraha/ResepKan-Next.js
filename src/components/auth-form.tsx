"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signInAction, signUpAction, magicLinkAction, forgotPasswordAction } from "@/app/actions/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { emptyAuthState, type AuthState } from "@/lib/auth-state";

export function AuthForm({ configured, next = "/profile" }: { configured: boolean; next?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"masuk" | "daftar" | "tautan" | "lupa">("masuk");
  const [googlePending, setGooglePending] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const action =
    mode === "masuk"
      ? signInAction
      : mode === "daftar"
        ? signUpAction
        : mode === "lupa"
          ? forgotPasswordAction
          : magicLinkAction;

  async function signInWithGoogle() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setGoogleError("Fitur masuk belum tersedia.");
      return;
    }
    setGooglePending(true);
    setGoogleError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      setGooglePending(false);
      setGoogleError("Masuk dengan Google belum tersedia. Coba cara lain.");
    }
  }
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, emptyAuthState);

  useEffect(() => {
    if (state.status === "success" && state.redirect !== false) {
      router.replace(next);
      router.refresh();
    }
  }, [state.status, state.redirect, next, router]);

  return (
    <div className="space-y-4">
      <div className="flex rounded-full bg-cream-100 p-1">
        {(["masuk", "daftar"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setMode(item)}
            className={`flex-1 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
              mode === item ? "bg-white text-forest-900 shadow-sm" : "text-stone-500"
            }`}
            aria-pressed={mode === item}
          >
            {item}
          </button>
        ))}
      </div>

      <form action={formAction} className="space-y-3">
        {mode === "daftar" && (
          <div>
            <label htmlFor="full_name" className="field-label">
              Nama
            </label>
            <input id="full_name" name="full_name" className="input" placeholder="Nama panggilan" autoComplete="name" />
          </div>
        )}
        <div>
          <label htmlFor="email" className="field-label">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="input"
            placeholder="kamu@email.com"
            autoComplete="email"
          />
        </div>
        {mode !== "tautan" && mode !== "lupa" && (
          <div>
            <label htmlFor="password" className="field-label">
              Kata sandi
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              className="input"
              placeholder="Minimal 6 karakter"
              autoComplete={mode === "masuk" ? "current-password" : "new-password"}
            />
          </div>
        )}
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending
            ? "Memproses..."
            : mode === "masuk"
              ? "Masuk ke ResepKan"
              : mode === "daftar"
              ? "Buat akun"
              : mode === "lupa"
                ? "Kirim tautan atur ulang"
                : "Kirim tautan masuk"}
        </button>
      </form>

      {configured && (
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={googlePending}
          className="btn-ghost w-full"
        >
          {googlePending ? "Menghubungkan ke Google..." : "Masuk dengan Google"}
        </button>
      )}
      {googleError && (
        <p role="status" className="rounded-2xl bg-clay-50 px-3.5 py-2.5 text-xs leading-relaxed text-clay-700">
          {googleError}
        </p>
      )}

      <button
        type="button"
        onClick={() => setMode(mode === "tautan" ? "masuk" : "tautan")}
        className="w-full text-center text-[11px] font-semibold text-forest-700 underline underline-offset-2 hover:text-clay-600"
      >
        {mode === "tautan" ? "Kembali ke kata sandi" : "Masuk dengan tautan email"}
      </button>
      <button
        type="button"
        onClick={() => setMode(mode === "lupa" ? "masuk" : "lupa")}
        className="w-full text-center text-[11px] font-semibold text-forest-700 underline underline-offset-2 hover:text-clay-600"
      >
        {mode === "lupa" ? "Kembali ke kata sandi" : "Lupa kata sandi?"}
      </button>

      {state.message && (
        <p
          role="status"
          className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
            state.status === "error" ? "bg-clay-50 text-clay-700" : "bg-forest-50 text-forest-700"
          }`}
        >
          {state.message}
        </p>
      )}

    </div>
  );
}
