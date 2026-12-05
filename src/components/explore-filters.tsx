"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DIFFICULTIES, MAX_COOK_MINUTES_OPTIONS, RECIPE_CATEGORIES, REGIONS } from "@/lib/constants";
import { SearchIcon, XIcon } from "./icons";

export type FilterState = {
  q: string;
  kategori: string;
  daerah: string;
  kesulitan: string;
  maks: string;
  alat: string;
  pedas: string;
};

export function ExploreFilters({ initial }: { initial: FilterState }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<FilterState>(initial);
  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(initial.daerah || initial.kesulitan || initial.maks || initial.alat || initial.pedas),
  );

  const activeCount = useMemo(
    () =>
      [state.kategori, state.daerah, state.kesulitan, state.maks, state.alat, state.pedas].filter((value) => Boolean(value)).length +
      (state.q ? 1 : 0),
    [state],
  );

  const apply = (next: FilterState) => {
    setState(next);
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.kategori) params.set("kategori", next.kategori);
    if (next.daerah) params.set("daerah", next.daerah);
    if (next.kesulitan) params.set("kesulitan", next.kesulitan);
    if (next.maks) params.set("maks", next.maks);
    if (next.alat) params.set("alat", next.alat);
    if (next.pedas) params.set("pedas", next.pedas);
    startTransition(() => {
      router.push(params.size > 0 ? `/explore?${params.toString()}` : "/explore");
    });
  };

  return (
    <div className={`space-y-3 ${pending ? "opacity-70" : ""}`}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          apply(state);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={state.q}
            onChange={(event) => setState({ ...state, q: event.target.value })}
            placeholder="Cari nama resep, daerah, atau bahan..."
            className="input pl-10 pr-10"
            aria-label="Cari resep"
          />
          {state.q.length > 0 && (
            <button
              type="button"
              onClick={() => apply({ ...state, q: "" })}
              aria-label="Hapus pencarian resep"
              className="absolute right-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-stone-400 transition hover:bg-cream-100 hover:text-forest-800"
            >
              <XIcon className="h-4 w-4" />
            </button>
          )}
        </div>
        <button type="submit" className="btn-primary btn-sm px-4">
          Cari
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => apply({ ...state, kategori: "" })}
          className={`chip ${state.kategori === "" ? "chip-active" : ""}`}
        >
          Semua resep
        </button>
        {RECIPE_CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => apply({ ...state, kategori: state.kategori === category ? "" : category })}
            className={`chip ${state.kategori === category ? "chip-active" : ""}`}
          >
            {category}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setShowAdvanced((value) => !value)}
          className={`chip ${showAdvanced ? "border-forest-200 text-forest-900" : ""}`}
          aria-expanded={showAdvanced}
        >
          {showAdvanced ? "Sembunyikan filter" : "Filter lain"}
        </button>
      </div>

      {showAdvanced && (
        <div className="grid gap-2 rounded-2xl border border-cream-200 bg-white/70 p-3 sm:grid-cols-3">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-forest-600">
            Daerah
            <select value={state.daerah} onChange={(event) => apply({ ...state, daerah: event.target.value })} className="input mt-1 py-2 text-sm font-normal normal-case tracking-normal">
              <option value="">Semua daerah</option>
              {REGIONS.map((region) => <option key={region} value={region}>{region}</option>)}
            </select>
          </label>
          <label className="text-[11px] font-semibold uppercase tracking-wide text-forest-600">
            Kesulitan
            <select value={state.kesulitan} onChange={(event) => apply({ ...state, kesulitan: event.target.value })} className="input mt-1 py-2 text-sm font-normal normal-case tracking-normal">
              <option value="">Semua tingkat</option>
              {DIFFICULTIES.map((difficulty) => <option key={difficulty} value={difficulty}>{difficulty}</option>)}
            </select>
          </label>
          <label className="text-[11px] font-semibold uppercase tracking-wide text-forest-600">
            Waktu maksimal
            <select
              value={state.maks}
              onChange={(event) => apply({ ...state, maks: event.target.value })}
              className="input mt-1 py-2 text-sm font-normal normal-case tracking-normal"
            >
              <option value="">Bebas waktu</option>
              {MAX_COOK_MINUTES_OPTIONS.map((minutes) => (
                <option key={minutes} value={String(minutes)}>
                  Maksimal {minutes} menit
                </option>
              ))}
            </select>
          </label>
          <label className="text-[11px] font-semibold uppercase tracking-wide text-forest-600">
            Peralatan
            <select value={state.alat} onChange={(event) => apply({ ...state, alat: event.target.value })} className="input mt-1 py-2 text-sm font-normal normal-case tracking-normal">
              <option value="">Semua alat</option>
              <option value="wajan">Wajan</option>
              <option value="rice cooker">Rice cooker</option>
              <option value="panci">Panci</option>
            </select>
          </label>
          <label className="text-[11px] font-semibold uppercase tracking-wide text-forest-600">
            Tingkat pedas
            <select value={state.pedas} onChange={(event) => apply({ ...state, pedas: event.target.value })} className="input mt-1 py-2 text-sm font-normal normal-case tracking-normal">
              <option value="">Semua tingkat</option>
              <option value="mild">Tidak pedas</option>
              <option value="medium">Sedang</option>
              <option value="hot">Pedas</option>
            </select>
          </label>
        </div>
      )}

      {activeCount > 0 && (
        <div className="flex items-center gap-2 text-[11px] text-stone-500">
          <span>
            {activeCount} filter aktif
          </span>
          <button
            type="button"
             onClick={() => apply({ q: "", kategori: "", daerah: "", kesulitan: "", maks: "", alat: "", pedas: "" })}
            className="inline-flex items-center gap-1 font-semibold text-clay-600 hover:underline"
          >
            <XIcon className="h-3 w-3" /> Reset
          </button>
        </div>
      )}
    </div>
  );
}
