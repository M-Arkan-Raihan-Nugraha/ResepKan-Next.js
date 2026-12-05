"use client";

import { useEffect, useState } from "react";
import { DownloadIcon } from "./icons";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((registration) => registration.update())
        .catch(() => {
          // Offline support opsional - abaikan bila gagal (mis. preview iframe).
        });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}

export function InstallAppButton({ className = "" }: { className?: string }) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    const timer = isStandalone ? window.setTimeout(() => setInstalled(true), 0) : null;

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
      setHint(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleClick = async () => {
    if (!promptEvent) {
      setHint((prev) => !prev);
      return;
    }
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setPromptEvent(null);
  };

  if (installed) {
    return (
      <span className={`chip border-forest-100 bg-forest-50 text-forest-700 ${className}`}>
        <DownloadIcon className="h-4 w-4" /> Sudah terpasang
      </span>
    );
  }

  return (
    <div className={className}>
      <button type="button" onClick={handleClick} className="btn-ghost btn-sm w-full sm:w-auto">
        <DownloadIcon className="h-4 w-4" />
        Pasang aplikasi
      </button>
      {hint && (
        <div className="mt-2.5 rounded-2xl border border-cream-200 bg-cream-50/80 p-3 text-[11px] leading-relaxed text-stone-600">
          <p className="font-semibold text-forest-900">Cara memasang ResepKan di perangkatmu:</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              <span className="font-semibold text-forest-800">Android (Chrome/Edge):</span> buka menu titik tiga di
              pojok kanan atas lalu pilih <span className="font-medium">&ldquo;Instal aplikasi&rdquo;</span> atau{" "}
              <span className="font-medium">&ldquo;Tambahkan ke layar utama&rdquo;</span>.
            </li>
            <li>
              <span className="font-semibold text-forest-800">iPhone/iPad (Safari):</span> ketuk ikon{" "}
              <span className="font-medium">Bagikan (Share)</span> lalu pilih{" "}
              <span className="font-medium">&ldquo;Tambahkan ke Layar Utama&rdquo;</span>.
            </li>
            <li>
              <span className="font-semibold text-forest-800">Desktop (Chrome/Edge):</span> klik ikon pasang di sisi
              kanan address bar.
            </li>
          </ul>
          <p className="mt-1.5 text-[10px] text-stone-400">
            Catatan: tombol instal otomatis hanya muncul di browser yang mendukung lewat HTTPS dan tidak dalam mode
            penyamaran.
          </p>
        </div>
      )}
    </div>
  );
}
