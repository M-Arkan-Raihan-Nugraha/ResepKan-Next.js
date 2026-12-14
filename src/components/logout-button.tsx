"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOutAction } from "@/app/actions/auth";

/**
 * Logout button that also clears the PWA cache. Personalized pages such as
 * /home and /favorites are not cached by the service worker anymore, but
 * clearing here makes sure a previous session leaves no stale shell behind.
 */
export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    setPending(true);
    try {
      if (typeof window !== "undefined" && "caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      await signOutAction();
      router.replace("/profile");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={pending}
      className="btn-ghost btn-sm"
    >
      {pending ? "Keluar..." : "Keluar"}
    </button>
  );
}
