"use client";

import { useEffect } from "react";
import Link from "next/link";
import { SparkIcon, XIcon } from "./icons";

export function UpgradeModal({
  open,
  onClose,
  resetAt,
}: {
  open: boolean;
  onClose: () => void;
  resetAt?: string | null;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-forest-900/60 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-cream-200 bg-white p-5 shadow-float sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="chip-clay">
              <SparkIcon className="h-3.5 w-3.5" />
              Kuota harian habis
            </span>
            <h2 id="upgrade-modal-title" className="mt-3 font-display text-2xl leading-tight text-forest-900">
              ResepKan Pro segera hadir
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-stone-500">
              Paket Free dibatasi 3 generate per hari. Paket Pro dengan kuota lebih besar sedang disiapkan untuk rilis berikutnya.
              {resetAt ? ` Kuota harianmu akan reset sekitar ${new Date(resetAt).toLocaleString("id-ID", { hour: "2-digit", minute: "2-digit" })}.` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-cream-200 text-stone-500 hover:bg-cream-50"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-cream-200 bg-cream-50 px-4 py-3 text-sm text-forest-800">
          Sambil menunggu kuota reset, kamu tetap bisa menjelajahi ratusan resep kurasi Nusantara secara gratis.
        </div>

        <div className="mt-4 flex justify-end">
          <Link href="/explore" className="btn-primary btn-sm" onClick={onClose}>
            Jelajah resep
          </Link>
        </div>
      </div>
    </div>
  );
}
