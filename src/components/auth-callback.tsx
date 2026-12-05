"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { migrateFavoritesAction } from "@/app/actions/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthCallback({ next }: { next: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("Menyelesaikan proses masuk...");

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setMessage("Login belum dikonfigurasi. Isi env Supabase dulu.");
        return;
      }

      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (cancelled) return;
        if (error) {
          setMessage(error.message);
          return;
        }
        await migrateFavoritesAction().catch(() => undefined);
        if (cancelled) return;
        router.replace(next);
        return;
      }

      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (cancelled) return;
        if (error) {
          setMessage(error.message);
          return;
        }
        await migrateFavoritesAction().catch(() => undefined);
        if (cancelled) return;
        router.replace(next);
        return;
      }

      setMessage("Tautan masuk tidak valid atau sudah kedaluwarsa.");
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [next, router]);

  return (
    <div className="mx-auto max-w-md">
      <div className="card p-6 text-center">
        <p className="eyebrow">Masuk</p>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">{message}</p>
      </div>
    </div>
  );
}
