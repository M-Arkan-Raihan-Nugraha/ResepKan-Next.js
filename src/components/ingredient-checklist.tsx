"use client";

import { useMemo, useState } from "react";
import { scaleAmount } from "@/lib/format";
import { canonicalIngredient, matchIngredientLines } from "@/lib/matching";
import { addToPantry, usePantry } from "@/lib/pantry-client";
import type { RecipeIngredientLine } from "@/lib/types";
import { CheckIcon, PotIcon } from "./icons";

export function IngredientChecklist({
  ingredients,
  servings,
}: {
  ingredients: RecipeIngredientLine[];
  servings: number;
}) {
  const pantry = usePantry();
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState(false);
  const [targetServings, setTargetServings] = useState(Math.max(1, servings));

  const available = useMemo(() => [...pantry, ...Array.from(checked)], [pantry, checked]);
  const match = useMemo(
    () => matchIngredientLines(ingredients, available, { assumeStaples: true }),
    [ingredients, available],
  );

  const toggle = (name: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const saveToPantry = () => {
    const names = ingredients.filter((line) => !line.isStaple).map((line) => line.name);
    addToPantry(names);
    setSaved(true);
    setTimeout(() => setSaved(false), 2600);
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-cream-200 px-4 py-3.5 sm:px-5">
        <div>
          <h2 className="font-display text-lg text-forest-900">Bahan-bahan</h2>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-stone-500">
            <span>{ingredients.length} bahan</span>
            <span>·</span>
            <div className="inline-flex items-center gap-1 rounded-full border border-cream-200 bg-cream-50 px-2 py-0.5 font-semibold text-forest-800">
              <button
                type="button"
                aria-label="Kurangi porsi"
                onClick={() => setTargetServings((prev) => Math.max(1, prev - 1))}
                className="grid h-4 w-4 place-items-center rounded-full hover:bg-cream-200"
              >
                -
              </button>
              <span className="tabular-nums">{targetServings} porsi</span>
              <button
                type="button"
                aria-label="Tambah porsi"
                onClick={() => setTargetServings((prev) => Math.min(12, prev + 1))}
                className="grid h-4 w-4 place-items-center rounded-full hover:bg-cream-200"
              >
                +
              </button>
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-wide text-stone-400">Siap di dapur</p>
          <p className="text-sm font-bold text-forest-800">
            {match.matchedCount}/{match.requiredCount}
          </p>
        </div>
      </div>

      <div className="px-4 py-1.5 sm:px-5">
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cream-200">
          <div
            className={`h-full rounded-full transition-all ${
              match.isComplete ? "bg-forest-700" : "bg-saffron-400"
            }`}
            style={{ width: `${match.percent}%` }}
          />
        </div>
      </div>

      <ul className="divide-y divide-cream-100 px-1.5 py-1 sm:px-2.5">
        {ingredients.map((line) => {
          const isChecked = checked.has(line.name);
          const canonicalLine = canonicalIngredient(line.name);
          const inPantry = pantry.some(
            (item) => canonicalIngredient(item) === canonicalLine,
          );
          return (
            <li key={line.ingredientId}>
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl px-2.5 py-2.5 transition hover:bg-cream-50 sm:px-3">
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${
                    isChecked
                      ? "border-forest-700 bg-forest-700 text-white"
                      : "border-cream-300 bg-white text-transparent"
                  }`}
                >
                  <CheckIcon className="h-3.5 w-3.5" />
                </span>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={isChecked}
                  onChange={() => toggle(line.name)}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-sm font-medium ${
                        isChecked ? "text-stone-400 line-through" : "text-forest-900"
                      }`}
                    >
                      {line.name}
                    </span>
                    {line.isOptional && (
                      <span className="rounded-full bg-cream-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-stone-500">
                        opsional
                      </span>
                    )}
                    {inPantry && !isChecked && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-forest-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-forest-700">
                        <PotIcon className="h-2.5 w-2.5" /> ada
                      </span>
                    )}
                  </span>
                  {line.note && <span className="mt-0.5 block text-[11px] text-stone-400">{line.note}</span>}
                </span>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-forest-700">
                  {scaleAmount(line.amount, servings, targetServings)} {line.unit}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-cream-200 p-3 sm:p-4">
        <button type="button" onClick={saveToPantry} className="btn-ghost btn-sm w-full">
          {saved ? "Bahan disimpan ke dapurku" : "Simpan bahan ini ke dapurku"}
        </button>
      </div>
    </div>
  );
}
