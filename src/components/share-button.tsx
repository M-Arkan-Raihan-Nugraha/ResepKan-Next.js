"use client";

import { useState } from "react";
import { ShareIcon } from "./icons";

export function ShareButton({ title, text }: { title: string; text?: string }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type="button" onClick={handleShare} className="btn-ghost btn-sm" aria-live="polite">
      <ShareIcon className="h-4 w-4" />
      {copied ? "Tautan disalin" : "Bagikan"}
    </button>
  );
}
