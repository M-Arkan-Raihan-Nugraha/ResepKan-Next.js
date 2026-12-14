"use client";

import { useState, useTransition } from "react";
import { HeartIcon } from "./icons";

export function FavoriteButton({
  recipeId,
  initialFavorite = false,
  variant = "icon",
  className = "",
}: {
  recipeId: string;
  initialFavorite?: boolean;
  variant?: "icon" | "full";
  className?: string;
}) {
  const [favorite, setFavorite] = useState(initialFavorite);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const toggle = () => {
    const next = !favorite;
    setFavorite(next);
    startTransition(async () => {
      try {
        const response = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipeId, favorite: next }),
        });
        if (!response.ok) throw new Error("request failed");
        const data = (await response.json()) as { favorite?: boolean };
        setFavorite(Boolean(data.favorite));
        setMessage(data.favorite ? "Tersimpan di favorit" : "Dihapus dari favorit");
      } catch {
        setFavorite(!next);
        setMessage("Gagal menyimpan, coba lagi.");
      } finally {
        setTimeout(() => setMessage(null), 2400);
      }
    });
  };

  if (variant === "full") {
    return (
      <div className={`flex flex-col items-start gap-1 ${className}`}>
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          aria-pressed={favorite}
          className={
            favorite
              ? "btn bg-clay-500 text-white shadow-float hover:bg-clay-600"
              : "btn border border-cream-300 bg-white text-forest-800 hover:border-clay-200 hover:text-clay-600"
          }
        >
          <HeartIcon filled={favorite} className="h-4 w-4" />
          {favorite ? "Tersimpan" : "Simpan resep"}
        </button>
        <span className="min-h-3 text-[10px] text-stone-400" aria-live="polite">
          {message}
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={favorite ? "Hapus dari favorit" : "Simpan ke favorit"}
      aria-pressed={favorite}
      title={favorite ? "Hapus dari favorit" : "Simpan ke favorit"}
      className={`grid h-11 w-11 place-items-center rounded-full border backdrop-blur transition active:scale-95 ${
        favorite
          ? "border-clay-500 bg-clay-500 text-white"
          : "border-white/70 bg-white/90 text-forest-700 hover:text-clay-500"
      } ${pending ? "opacity-70" : ""} ${className}`}
    >
      <HeartIcon filled={favorite} className="h-[18px] w-[18px]" />
    </button>
  );
}
