import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Brand } from "@/components/brand";
import { InfoBanner } from "@/components/ui";
import { CheckIcon, LeafIcon } from "@/components/icons";
import { getViewer } from "@/lib/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Masuk", description: "Masuk ke ResepKan untuk menyinkronkan favoritmu di semua perangkat." };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; auth_error?: string }> }) {
  const params = await searchParams;
  const rawNext = params.next;
  const next = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/profile";
  const viewer = await getViewer();
  if (viewer.isAuthenticated) redirect(next);
  const authReady = isSupabaseConfigured();
  const authError = params.auth_error
    ? "Proses masuk belum berhasil. Coba lagi, dan pastikan kamu menyelesaikan login di browser yang sama."
    : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start"><div className="mx-auto w-full max-w-md space-y-4"><div className="card p-5 sm:p-6"><Brand className="mb-5" /><h1 className="font-display text-2xl leading-tight text-forest-900">Masuk supaya dapurmu ikut ke mana-mana</h1><p className="mt-1.5 text-sm leading-relaxed text-stone-600">Simpan favorit, koleksi resep, dan bahan dapurmu agar mudah ditemukan kembali di perangkat lain.</p>{authError && <p role="status" className="mt-4 rounded-2xl bg-clay-50 px-3.5 py-2.5 text-xs leading-relaxed text-clay-700">{authError}</p>}<div className="mt-5"><AuthForm configured={authReady} next={next} /></div><p className="mt-4 text-center text-[11px] text-stone-400">Belum siap masuk? <Link href="/explore" className="font-semibold text-forest-700 underline underline-offset-2">Lanjut sebagai tamu</Link></p></div><InfoBanner title="Tetap bisa memasak tanpa masuk" tone={authReady ? "forest" : "clay"}>{authReady ? "Masuk untuk menyimpan aktivitasmu. Kamu juga bisa menjelajah resep sebagai tamu." : "Kamu tetap bisa menjelajah resep sebagai tamu."}</InfoBanner></div><aside className="space-y-3"><div className="rounded-3xl border border-forest-100 bg-forest-800 p-5 text-cream-50"><span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wide"><LeafIcon className="h-3.5 w-3.5 text-saffron-300" /> Yang kamu dapat</span><ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-cream-100/85">{["Favorit tersimpan rapi", "Koleksi resep AI tersimpan", "Aktivitas memasak tetap tercatat", "Bisa dibuka dari perangkat lain"].map((item) => <li key={item} className="flex gap-2"><CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-saffron-300" />{item}</li>)}</ul></div><div className="card p-4 text-xs leading-relaxed text-stone-600"><p className="font-display text-base text-forest-900">Dapurmu tetap milikmu</p><p className="mt-1">Masuk hanya diperlukan jika kamu ingin menyimpan dan membawa aktivitasmu ke perangkat lain.</p></div></aside></div>
  );
}
