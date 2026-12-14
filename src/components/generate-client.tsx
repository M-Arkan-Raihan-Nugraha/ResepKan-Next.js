"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UpgradeModal } from "./upgrade-modal";
import { EmptyState } from "./ui";
import {
  CheckIcon,
  ChefIcon,
  ClockIcon,
  PlusIcon,
  SparkIcon,
  UsersIcon,
  XIcon,
} from "./icons";
import { formatMinutes, scaleAmount } from "@/lib/format";
import { DIFFICULTIES, RECIPE_CATEGORIES, REGIONS } from "@/lib/constants";
import { usePantry } from "@/lib/pantry-client";
import type { IngredientOption } from "@/lib/types";
import type { GeneratePreferences, RecipeAI } from "@/lib/ai/types";

const PENDING_KEY = "resepkan.pendingSave";

type GenerationResult = {
  recipe: RecipeAI;
  generationId: string | null;
  generationToken?: string | null;
  remaining: number;
  loginRequiredForNext: boolean;
  model?: string;
};

function Choice({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`chip ${active ? "chip-active" : ""}`}
    >
      {children}
    </button>
  );
}

export function GenerateClient({
  ingredients,
  isAuthenticated,
  isUnlimited = false,
}: {
  ingredients: IngredientOption[];
  isAuthenticated: boolean;
  isUnlimited?: boolean;
}) {
  const router = useRouter();
  const pantry = usePantry();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [openCategories, setOpenCategories] = useState<Set<string>>(() => {
    const first = ingredients[0]?.category;
    return new Set(first ? [first] : []);
  });
  const [includeStaples, setIncludeStaples] = useState(true);
  const [spice, setSpice] = useState<GeneratePreferences["spice"]>(undefined);
  const [maxMinutes, setMaxMinutes] = useState<GeneratePreferences["max_minutes"]>(undefined);
  const [prefServings, setPrefServings] = useState<number | undefined>(undefined);
  const [difficulty, setDifficulty] = useState<GeneratePreferences["difficulty"]>(undefined);
  const [recipeCategory, setRecipeCategory] = useState("");
  const [equipment, setEquipment] = useState("");
  const [region, setRegion] = useState("");
  const [showExtraPrefs, setShowExtraPrefs] = useState(false);
  const [targetServings, setTargetServings] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [resetAt, setResetAt] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const pending = JSON.parse(raw) as { recipe?: RecipeAI; generationId?: string | null; generationToken?: string | null };
        if (!pending.recipe) return;
        setResult({
          recipe: pending.recipe,
          generationId: pending.generationId ?? null,
          generationToken: pending.generationToken ?? null,
          remaining: 0,
          loginRequiredForNext: false,
          model: "pending",
        });
        setError(null);
      } catch {
        sessionStorage.removeItem(PENDING_KEY);
      }
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isAuthenticated]);

  const groups = useMemo(() => {
    const term = query.trim().toLowerCase();
    const categoryOrder = [
      "Karbohidrat",
      "Protein",
      "Sayur",
      "Bumbu & Rempah",
      "Buah",
      "Santan & Olahan",
      "Bumbu Dasar",
    ];
    return Array.from(new Set(ingredients.map((item) => item.category)))
      .sort((a, b) => {
        const ia = categoryOrder.indexOf(a);
        const ib = categoryOrder.indexOf(b);
        return (ia === -1 ? categoryOrder.length : ia) - (ib === -1 ? categoryOrder.length : ib);
      })
      .map((category) => ({
        category,
        items: ingredients
          .filter((item) => item.category === category)
          .filter((item) => !term || item.name.toLowerCase().includes(term))
          .sort((a, b) => a.name.localeCompare(b.name, "id"))
          .slice(0, 80),
      }))
      .filter((group) => group.items.length > 0);
  }, [ingredients, query]);

  const filteredCount = useMemo(
    () => groups.reduce((total, group) => total + group.items.length, 0),
    [groups],
  );

  const selectedItems = useMemo(
    () => ingredients.filter((item) => selected.has(item.id)),
    [ingredients, selected],
  );

  const canGenerate = selected.size > 0;
  const extraPrefCount = [prefServings, recipeCategory, difficulty, equipment, region].filter(Boolean).length;

  const stapleLabel = useMemo(() => {
    const names = ingredients.filter((item) => item.isStaple).map((item) => item.name);
    if (names.length === 0) return "Garam, gula pasir, gula merah, minyak goreng, air, dan merica.";
    if (names.length === 1) return `${names[0]}.`;
    return `${names.slice(0, -1).join(", ")}, dan ${names[names.length - 1]}.`;
  }, [ingredients]);

  function toggleIngredient(item: IngredientOption) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) next.delete(item.id);
      else if (next.size < 20) next.add(item.id);
      return next;
    });
  }

  function toggleCategory(category: string) {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  }

  function selectPantry() {
    const ids = pantry
      .map((name) => ingredients.find((item) => item.name.toLowerCase() === name.toLowerCase())?.id)
      .filter((id): id is string => Boolean(id));
    setSelected(new Set(ids.slice(0, 20)));
  }

  function goToLogin() {
    if (result) {
      sessionStorage.setItem(
        PENDING_KEY,
        JSON.stringify({ recipe: result.recipe, generationId: result.generationId, generationToken: result.generationToken ?? null }),
      );
    }
    router.push("/login?next=/generate");
  }

  async function generate() {
    if (selected.size === 0) {
      setError("Pilih minimal satu bahan dulu.");
      return;
    }
    setLoading(true);
    setError(null);
    setNeedsLogin(false);
    setSavedSlug(null);
    setTargetServings(null);
    try {
      const response = await fetch("/api/generate-recipe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ingredientIds: Array.from(selected),
          includeStaples,
          preferences: {
            spice,
            max_minutes: maxMinutes,
            servings: prefServings,
            difficulty,
            category: recipeCategory || undefined,
            equipment: equipment || undefined,
            region: region || undefined,
          },
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        const code = json?.error?.code;
        if (code === "LOGIN_REQUIRED") {
          setError("Masuk untuk generate lagi.");
          setNeedsLogin(true);
        } else if (code === "QUOTA_EXCEEDED") {
          setError("Kuota harian habis.");
          setResetAt(json?.error?.resetAt ?? null);
          setShowUpgrade(true);
        } else {
          setError(json?.error?.message ?? "Gagal menyusun resep.");
        }
        return;
      }
      setResult({
        recipe: json.recipe,
        generationId: json.generationId ?? null,
        generationToken: json.generationToken ?? null,
        remaining: json.remaining ?? 0,
        loginRequiredForNext: Boolean(json.loginRequiredForNext),
        model: json.model,
      });
      setNeedsLogin(false);
    } catch {
      setError("Tidak bisa menghubungi server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    if (!result) return;
    if (!isAuthenticated) {
      sessionStorage.setItem(
        PENDING_KEY,
        JSON.stringify({ recipe: result.recipe, generationId: result.generationId, generationToken: result.generationToken ?? null }),
      );
      router.push("/login?next=/generate");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const body = result.generationId ? { generationId: result.generationId } : { generationToken: result.generationToken ?? null };
      const response = await fetch("/api/recipes/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await response.json();
      if (!response.ok) {
        if (json?.error?.code === "UNAUTHORIZED") {
          sessionStorage.setItem(
            PENDING_KEY,
            JSON.stringify({ recipe: result.recipe, generationId: result.generationId, generationToken: result.generationToken ?? null }),
          );
          router.push("/login?next=/generate");
        } else {
          setError(json?.error?.message ?? "Gagal menyimpan resep.");
        }
        return;
      }
      sessionStorage.removeItem(PENDING_KEY);
      setSavedSlug(json.slug);
      router.push(`/collections/${json.slug}/cook`);
    } catch {
      setError("Tidak bisa menyimpan resep. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[1.02fr_0.98fr]">
        <section className="min-w-0 space-y-4">
          <div className="card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow">Langkah 1</p>
                <h2 className="mt-1 font-display text-xl text-forest-900">Pilih bahan di dapurmu</h2>
              </div>
              <span className="chip shrink-0">{selected.size}/20</span>
            </div>

            <div className="relative mt-3">
              <input
                className="input pr-10"
                placeholder="Cari bahan... (mis. telur, tempe, bayam)"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Hapus pencarian bahan"
                  className="absolute right-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-stone-400 transition hover:bg-cream-100 hover:text-forest-800"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
                Kategori bahan
              </p>
              <div className="flex flex-wrap gap-2">
                {pantry.length > 0 && (
                  <button type="button" onClick={selectPantry} className="btn-ghost btn-sm">
                    Gunakan dapurkku ({pantry.length})
                  </button>
                )}
                {selected.size > 0 && (
                  <button type="button" onClick={() => setSelected(new Set())} className="btn-ghost btn-sm">
                    Kosongkan
                  </button>
                )}
              </div>
            </div>

            {selectedItems.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleIngredient(item)}
                    aria-pressed={true}
                    aria-label={`Hapus ${item.name} dari pilihan`}
                    className="chip chip-active"
                  >
                    {item.name}
                    <XIcon className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3 space-y-2">
              {groups.map((group) => {
                const open = query.trim().length > 0 || openCategories.has(group.category);
                const selectedInGroup = group.items.filter((item) => selected.has(item.id)).length;

                return (
                  <div key={group.category} className="overflow-hidden rounded-2xl border border-cream-200 bg-white">
                    <button
                      type="button"
                      onClick={() => toggleCategory(group.category)}
                      aria-expanded={open}
                      className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
                    >
                      <span className="flex items-center gap-2 text-xs font-semibold text-forest-800">
                        {group.category}
                        {selectedInGroup > 0 && (
                          <span className="rounded-full bg-forest-800 px-1.5 py-0.5 text-[9px] font-bold text-cream-50">
                            {selectedInGroup}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-2 text-[10px] text-stone-400">
                        {group.items.length} bahan
                        <svg
                          viewBox="0 0 20 20"
                          fill="none"
                          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        >
                          <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </button>
                    {open && (
                      <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto border-t border-cream-100 bg-cream-50/40 p-2.5 sm:grid-cols-3">
                        {group.items.map((item) => {
                          const active = selected.has(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => toggleIngredient(item)}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                                active
                                  ? "border-forest-800 bg-forest-800 text-cream-50"
                                  : "border-cream-200 bg-white text-forest-800 hover:border-forest-200"
                              }`}
                            >
                              <span className="truncate">{item.name}</span>
                              {active ? (
                                <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <PlusIcon className="h-3.5 w-3.5 shrink-0 text-forest-400" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {filteredCount === 0 && (
              <p className="mt-4 text-xs text-stone-500">
                Bahan tidak ditemukan. Coba kata kunci lain.
              </p>
            )}
          </div>

          <div className="card p-4 sm:p-5">
            <div>
              <p className="eyebrow">Langkah 2</p>
              <h2 className="mt-1 font-display text-xl text-forest-900">Atur preferensi</h2>
            </div>

            <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-2xl border border-cream-200 bg-cream-50/60 p-3 text-xs text-forest-800">
              <input
                type="checkbox"
                checked={includeStaples}
                onChange={(event) => setIncludeStaples(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-cream-300 accent-forest-700"
              />
              <span>
                <span className="font-semibold">Bumbu dasar tersedia</span>
                <span className="block text-stone-500 capitalize">{stapleLabel}</span>
                <span className="mt-0.5 block text-[11px] text-stone-400">
                  {includeStaples
                    ? "Aktif: AI boleh memakai bumbu dasar ini selain bahan yang kamu pilih."
                    : "Nonaktif: AI hanya akan memakai bahan yang kamu pilih saja."}
                </span>
              </span>
            </label>

            <div className="mt-4 space-y-3">
              <div>
                <p className="field-label">Tingkat pedas</p>
                <div className="flex flex-wrap gap-2">
                  <Choice active={spice === undefined} onClick={() => setSpice(undefined)}>Bebas</Choice>
                  <Choice active={spice === "mild"} onClick={() => setSpice("mild")}>Tidak pedas</Choice>
                  <Choice active={spice === "medium"} onClick={() => setSpice("medium")}>Sedang</Choice>
                  <Choice active={spice === "hot"} onClick={() => setSpice("hot")}>Pedas</Choice>
                </div>
              </div>
              <div>
                <p className="field-label">Waktu masak</p>
                <div className="flex flex-wrap gap-2">
                  <Choice active={maxMinutes === undefined} onClick={() => setMaxMinutes(undefined)}>Bebas</Choice>
                  <Choice active={maxMinutes === 15} onClick={() => setMaxMinutes(15)}>15 menit</Choice>
                  <Choice active={maxMinutes === 30} onClick={() => setMaxMinutes(30)}>30 menit</Choice>
                  <Choice active={maxMinutes === 60} onClick={() => setMaxMinutes(60)}>60 menit</Choice>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-cream-200">
                <button
                  type="button"
                  onClick={() => setShowExtraPrefs((prev) => !prev)}
                  aria-expanded={showExtraPrefs}
                  className="flex w-full items-center justify-between bg-cream-50/70 px-3.5 py-2.5 text-left transition hover:bg-cream-50"
                >
                  <span className="text-xs font-bold text-forest-900">Preferensi Tambahan</span>
                  <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-stone-500">
                    {extraPrefCount > 0 && (
                      <span className="rounded-full bg-forest-800 px-2 py-0.5 text-[10px] font-bold text-cream-50">
                        {extraPrefCount} aktif
                      </span>
                    )}
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      className={`h-3.5 w-3.5 transition-transform ${showExtraPrefs ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    >
                      <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </button>
                {showExtraPrefs && (
                  <div className="space-y-3 border-t border-cream-100 bg-white p-3.5">
                    <div>
                      <p className="field-label">Jumlah porsi</p>
                      <div className="flex flex-wrap gap-2">
                        <Choice active={prefServings === undefined} onClick={() => setPrefServings(undefined)}>Bebas</Choice>
                        {[1, 2, 4, 6].map((count) => (
                          <Choice key={count} active={prefServings === count} onClick={() => setPrefServings(count)}>
                            {count} porsi
                          </Choice>
                        ))}
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
                        Jenis hidangan
                        <select
                          value={recipeCategory}
                          onChange={(event) => setRecipeCategory(event.target.value)}
                          className="input mt-1 py-2 text-xs font-normal normal-case tracking-normal"
                        >
                          <option value="">Bebas</option>
                          {RECIPE_CATEGORIES.map((item) => (
                            <option key={item} value={item}>{item}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
                        Tingkat kesulitan
                        <select
                          value={difficulty ?? ""}
                          onChange={(event) => {
                            const val = event.target.value;
                            setDifficulty(
                              val === "Mudah" || val === "Sedang" || val === "Sulit" ? val : undefined,
                            );
                          }}
                          className="input mt-1 py-2 text-xs font-normal normal-case tracking-normal"
                        >
                          <option value="">Bebas</option>
                          {DIFFICULTIES.map((item) => (
                            <option key={item} value={item}>{item}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
                        Alat masak
                        <select
                          value={equipment}
                          onChange={(event) => setEquipment(event.target.value)}
                          className="input mt-1 py-2 text-xs font-normal normal-case tracking-normal"
                        >
                          <option value="">Bebas</option>
                          <option value="wajan">Wajan</option>
                          <option value="rice cooker">Rice cooker</option>
                          <option value="panci">Panci</option>
                        </select>
                      </label>
                      <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
                        Cita rasa
                        <select
                          value={region}
                          onChange={(event) => setRegion(event.target.value)}
                          className="input mt-1 py-2 text-xs font-normal normal-case tracking-normal"
                        >
                          <option value="">Bebas</option>
                          {REGIONS.map((item) => (
                            <option key={item} value={item}>{item}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={generate}
              disabled={loading || !canGenerate}
              className="btn-primary mt-5 w-full"
            >
              {loading ? "Menyusun resep..." : "Generate resep"}
            </button>
            <p className="mt-2 text-center text-[11px] text-stone-400">
              {isUnlimited
                ? "Mode uji coba: kuota generate tanpa batas"
                : isAuthenticated
                  ? "Kuota Free: 3 generate/hari"
                  : "Tamu: 1x generate. Masuk untuk lanjut."}
            </p>
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          {error && needsLogin ? (
            <div className="rounded-3xl border border-saffron-200 bg-saffron-50/80 p-5 shadow-card">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-saffron-400/25 text-forest-900">
                  <SparkIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg text-forest-900">Batas tamu sudah terpakai</p>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    Kamu sudah memakai 1x generate gratis sebagai tamu. Masuk atau daftar akun gratis untuk
                    mendapatkan kuota 3 generate setiap hari dan menyimpan resep ke koleksimu.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={goToLogin} className="btn-primary btn-sm">
                      Masuk / daftar akun
                    </button>
                    <Link href="/explore" className="btn-ghost btn-sm">
                      Jelajah katalog
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            error && (
              <div className="rounded-2xl border border-clay-100 bg-clay-50 px-4 py-3 text-xs leading-relaxed text-clay-700">
                {error}
              </div>
            )
          )}

          {result ? (
            <div className="card overflow-hidden">
              <div className="border-b border-cream-200 bg-cream-50/70 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip-clay">
                    <SparkIcon className="h-3.5 w-3.5" />
                    Hasil AI
                  </span>
                  {result.model && (
                    <span className="text-[10px] uppercase tracking-wide text-stone-400">{result.model}</span>
                  )}
                </div>
                <h2 className="mt-3 break-words font-display text-2xl leading-tight text-forest-900">{result.recipe.title}</h2>
                <p className="mt-1.5 break-words text-sm leading-relaxed text-stone-600">{result.recipe.summary}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                  <span className="chip">
                    <ClockIcon className="h-3.5 w-3.5" />
                    {formatMinutes(result.recipe.cook_time_minutes)}
                  </span>
                  <div className="inline-flex items-center gap-1 rounded-full border border-cream-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-forest-800">
                    <UsersIcon className="h-3.5 w-3.5 text-forest-600" />
                    <button
                      type="button"
                      aria-label="Kurangi porsi"
                      onClick={() =>
                        setTargetServings((prev) => Math.max(1, (prev ?? result.recipe.servings) - 1))
                      }
                      className="grid h-4 w-4 place-items-center rounded-full hover:bg-cream-100"
                    >
                      -
                    </button>
                    <span className="tabular-nums">{targetServings ?? result.recipe.servings} porsi</span>
                    <button
                      type="button"
                      aria-label="Tambah porsi"
                      onClick={() =>
                        setTargetServings((prev) => Math.min(12, (prev ?? result.recipe.servings) + 1))
                      }
                      className="grid h-4 w-4 place-items-center rounded-full hover:bg-cream-100"
                    >
                      +
                    </button>
                  </div>
                  <span className="chip">{result.recipe.category}</span>
                  <span className="chip">{result.recipe.difficulty}</span>
                </div>
              </div>

              <div className="space-y-5 p-5">
                <div>
                  <h3 className="font-display text-lg text-forest-900">Bahan</h3>
                  <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    {result.recipe.ingredients.map((line, index) => (
                      <li
                        key={`${line.name}-${index}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-cream-50 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-forest-900">{line.name}</span>
                        <span className="text-stone-500">
                          {scaleAmount(
                            line.amount,
                            result.recipe.servings,
                            targetServings ?? result.recipe.servings,
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-display text-lg text-forest-900">Langkah</h3>
                  <ol className="mt-2 space-y-2.5">
                    {result.recipe.steps.map((step) => (
                      <li key={step.step} className="flex gap-3 text-sm leading-relaxed text-stone-700">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-forest-800 text-[11px] font-bold text-cream-50">
                          {step.step}
                        </span>
                        <span>{step.instruction}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-2xl bg-forest-50 px-4 py-3 text-xs leading-relaxed text-forest-800">
                  <span className="font-bold">Tips: </span>
                  {result.recipe.cooking_tip}
                </div>

                {result.loginRequiredForNext && (
                  <div className="rounded-2xl border border-saffron-200 bg-saffron-50 px-4 py-3 text-xs leading-relaxed text-saffron-800">
                    <p>Ini generate gratis pertamamu. Masuk untuk menyimpan resep dan generate berikutnya.</p>
                    <button type="button" onClick={goToLogin} className="btn-primary btn-sm mt-2">
                      Masuk untuk lanjut
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={save} disabled={saving} className="btn-primary">
                    {saving ? "Menyimpan..." : "Simpan resep"}
                  </button>
                  <button type="button" onClick={generate} disabled={loading} className="btn-ghost">
                    Generate variasi
                  </button>
                </div>

                {savedSlug && (
                  <p className="text-xs text-forest-700">
                    Tersimpan.{" "}
                    <Link href={`/collections/${savedSlug}/cook`} className="font-semibold underline">
                      Buka Cooking Mode
                    </Link>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<ChefIcon className="h-6 w-6" />}
              title="Resepmu muncul di sini"
              description="Pilih bahan, atur preferensi, lalu tekan Generate. AI akan menyusun resep lengkap dengan takaran dan langkah."
            />
          )}
        </section>
      </div>

      <UpgradeModal open={showUpgrade} onClose={() => setShowUpgrade(false)} resetAt={resetAt} />
    </>
  );
}
