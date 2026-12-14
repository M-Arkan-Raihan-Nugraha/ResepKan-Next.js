"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { updatePasswordAction } from "@/app/actions/auth";
import { emptyAuthState, type AuthState } from "@/lib/auth-state";

export function ResetPasswordForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    updatePasswordAction,
    emptyAuthState,
  );

  useEffect(() => {
    if (state.status === "success") {
      router.replace("/profile");
      router.refresh();
    }
  }, [state.status, router]);

  return (
    <form action={formAction} className="space-y-3">
      <div>
        <label htmlFor="password" className="field-label">
          Kata sandi baru
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
          className="input"
          placeholder="Minimal 6 karakter"
          autoComplete="new-password"
        />
      </div>
      <div>
        <label htmlFor="password_confirmation" className="field-label">
          Ulangi kata sandi baru
        </label>
        <input
          id="password_confirmation"
          name="password_confirmation"
          type="password"
          required
          minLength={6}
          className="input"
          placeholder="Ketik ulang kata sandi baru"
          autoComplete="new-password"
        />
      </div>
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Memproses..." : "Simpan kata sandi baru"}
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
    </form>
  );
}
