"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { RecipeDetail } from "@/lib/types";
import { extractStepSeconds, formatMinutes, scaleAmount } from "@/lib/format";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, ClockIcon, FlameIcon, UsersIcon } from "./icons";

type WakeLockSentinel = { release: () => Promise<void> };
type NavigatorWithWakeLock = Navigator & {
  wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinel> };
};

function formatTimerPreset(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds} dtk`;
  const mins = Math.round(totalSeconds / 60);
  return formatMinutes(mins);
}

function playTimerDoneChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Ignore audio errors when browser blocks autoplay
  }
}

export function CookingMode({ recipe }: { recipe: RecipeDetail }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [targetServings, setTargetServings] = useState(Math.max(1, recipe.servings));
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);
  const [finished, setFinished] = useState(false);

  const steps = recipe.steps;
  const current = steps[stepIndex];
  const progress = steps.length > 0 ? Math.round(((stepIndex + 1) / steps.length) * 100) : 0;
  const recipeMinutes = recipe.totalMinutes > 0 ? recipe.totalMinutes : Math.max(1, recipe.cookMinutes);
  const stepSeconds = current ? extractStepSeconds(current.instruction) : null;
  const fallbackStepSeconds = Math.max(60, Math.round((recipeMinutes * 60) / Math.max(1, steps.length)));
  const recommendedStepSeconds = stepSeconds ?? fallbackStepSeconds;

  useEffect(() => {
    let active = true;
    let sentinel: WakeLockSentinel | null = null;
    const nav = navigator as NavigatorWithWakeLock;
    if (nav.wakeLock) {
      nav.wakeLock
        .request("screen")
        .then((lock) => {
          if (active) sentinel = lock;
        })
        .catch(() => undefined);
    }
    return () => {
      active = false;
      sentinel?.release().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    if (!running || seconds <= 0) return;
    const id = window.setTimeout(() => {
      setSeconds((value) => {
        const next = Math.max(0, value - 1);
        if (next === 0) {
          setRunning(false);
          setTimerDone(true);
          playTimerDoneChime();
        }
        return next;
      });
    }, 1000);
    return () => window.clearTimeout(id);
  }, [running, seconds]);

  const timerLabel = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  function startTimer(durationSeconds: number) {
    setTimerDone(false);
    setSeconds(durationSeconds);
    setRunning(true);
  }

  function toggleIngredient(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (finished) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="card p-6 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-forest-50 text-forest-700">
            <CheckIcon className="h-7 w-7" />
          </span>
          <h1 className="mt-4 font-display text-2xl text-forest-900">Selamat memasak!</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-500">
            {recipe.title} sudah selesai. Resep ini tetap tersimpan di koleksimu.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/collections" className="btn-primary">
              Kembali ke koleksi
            </Link>
            <Link href="/generate" className="btn-ghost">
              Buat resep lain
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link href="/collections" className="btn-ghost btn-sm">
          <ArrowLeftIcon className="h-4 w-4" />
          Koleksi
        </Link>
        <span className="chip">
          Langkah {Math.min(stepIndex + 1, steps.length)}/{steps.length}
        </span>
      </div>

      <header className="card p-5">
        <p className="eyebrow">Cooking Mode</p>
        <h1 className="mt-1 font-display text-2xl leading-tight text-forest-900 sm:text-3xl">{recipe.title}</h1>
        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-forest-700">
          <span className="chip">
            <ClockIcon className="h-3.5 w-3.5" />
            {formatMinutes(recipeMinutes)}
          </span>
          <div className="inline-flex items-center gap-1 rounded-full border border-cream-200 bg-cream-50 px-2.5 py-1 text-[11px] font-semibold text-forest-800">
            <UsersIcon className="h-3.5 w-3.5" />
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
          <span className="chip">
            <FlameIcon className="h-3.5 w-3.5" />
            {recipe.difficulty}
          </span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-cream-200">
          <div className="h-full rounded-full bg-forest-700 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <section className="card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg text-forest-900">Checklist bahan</h2>
          <span className="text-[11px] text-stone-400">
            {checked.size}/{recipe.ingredients.length}
          </span>
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {recipe.ingredients.map((line) => {
            const done = checked.has(line.ingredientId);
            return (
              <li key={line.ingredientId}>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-cream-100 px-3 py-2.5 transition hover:bg-cream-50">
                  <span
                    className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${
                      done ? "border-forest-700 bg-forest-700 text-white" : "border-cream-300 bg-white text-transparent"
                    }`}
                  >
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={done}
                    onChange={() => toggleIngredient(line.ingredientId)}
                  />
                  <span className={`min-w-0 flex-1 text-sm ${done ? "text-stone-400 line-through" : "text-forest-900"}`}>
                    {line.name}
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold tabular-nums text-stone-500">
                    {scaleAmount(line.amount, recipe.servings, targetServings)} {line.unit}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card p-5">
        <p className="eyebrow">Langkah {stepIndex + 1}</p>
        <p className="mt-2 text-lg leading-relaxed text-forest-900">{current?.instruction}</p>

        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStepIndex((index) => Math.max(0, index - 1))}
              disabled={stepIndex === 0}
              className="btn-ghost btn-sm flex-1 sm:flex-none"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              Sebelumnya
            </button>
            {stepIndex < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIndex((index) => Math.min(steps.length - 1, index + 1))}
                className="btn-primary btn-sm flex-1 sm:flex-none"
              >
                Berikutnya
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" onClick={() => setFinished(true)} className="btn-primary btn-sm flex-1 sm:flex-none">
                Selesai
                <CheckIcon className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2.5 border-t border-cream-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => startTimer(recommendedStepSeconds)}
                className="btn-ghost btn-sm"
              >
                <ClockIcon className="h-3.5 w-3.5" />
                {stepSeconds ? `Timer langkah (${formatTimerPreset(recommendedStepSeconds)})` : `Timer ~${formatTimerPreset(recommendedStepSeconds)}`}
              </button>
              {recipeMinutes > 0 && recommendedStepSeconds !== recipeMinutes * 60 && (
                <button
                  type="button"
                  onClick={() => startTimer(recipeMinutes * 60)}
                  className="btn-ghost btn-sm"
                >
                  Total {formatMinutes(recipeMinutes)}
                </button>
              )}
            </div>

            {(seconds > 0 || timerDone) && (
              <div className="flex flex-wrap items-center gap-2.5">
                {seconds > 0 && (
                  <>
                    <span className="chip tabular-nums">{timerLabel}</span>
                    <button
                      type="button"
                      onClick={() => setRunning((prev) => !prev)}
                      className="rounded-full border border-forest-200 bg-forest-50 px-3 py-1.5 text-xs font-semibold text-forest-800 transition hover:bg-forest-100"
                    >
                      {running ? "Jeda" : "Lanjut"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRunning(false);
                        setSeconds(0);
                        setTimerDone(false);
                      }}
                      className="rounded-full border border-cream-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 transition hover:bg-cream-50"
                    >
                      Reset
                    </button>
                  </>
                )}
                {timerDone && seconds === 0 && (
                  <span className="chip-clay">Waktu selesai!</span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap justify-center gap-1.5 pb-2">
        {steps.map((step, index) => (
          <button
            key={step.stepNumber}
            type="button"
            aria-label={`Langkah ${index + 1}`}
            onClick={() => setStepIndex(index)}
            className={`h-2.5 rounded-full transition-all ${
              index === stepIndex ? "w-7 bg-forest-800" : "w-2.5 bg-cream-300 hover:bg-forest-300"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
