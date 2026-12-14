"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[GlobalError]", error);
    // Laporkan ke server agar kendala benar-benar tercatat.
    fetch("/api/client-error", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        message: error.message,
        digest: error.digest,
        path: window.location.pathname,
      }),
      keepalive: true,
    }).catch(() => undefined);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="eyebrow text-clay-600">Terjadi kesalahan</p>
      <h1 className="mt-2 font-display text-2xl text-forest-900 sm:text-3xl">
        Maaf, halaman ini sedang bermasalah
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-stone-600">
        Kami sudah mencatat kendala ini. Coba muat ulang halaman atau kembali ke beranda.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          Coba lagi
        </button>
        <Link href="/" className="btn-ghost">
          Ke beranda
        </Link>
      </div>
    </div>
  );
}
