"use client";

import { useSyncExternalStore } from "react";
import { PANTRY_STORAGE_KEY } from "./constants";

/**
 * Dapur pengguna = external store kecil di atas localStorage sehingga bisa
 * dipakai lintas halaman tanpa efek samping setState di dalam useEffect.
 */

const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function normalize(items: Iterable<string>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const value = raw.trim();
    const key = value.toLowerCase();
    if (!value || seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result.slice(0, 60);
}

function load(): string[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(PANTRY_STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    return normalize(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return EMPTY;
  }
}

function persist(items: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PANTRY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage penuh / diblokir - abaikan.
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribePantry(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPantrySnapshot(): string[] {
  if (cache === null) cache = load();
  return cache;
}

export function getPantryServerSnapshot(): string[] {
  return EMPTY;
}

/** Hook siap pakai di komponen client. */
export function usePantry(): string[] {
  return useSyncExternalStore(subscribePantry, getPantrySnapshot, getPantryServerSnapshot);
}

export function setPantry(items: Iterable<string>): void {
  cache = normalize(items);
  persist(cache);
  emit();
}

export function mergePantry(items: Iterable<string>): string[] {
  const merged = normalize([...getPantrySnapshot(), ...items]);
  setPantry(merged);
  return merged;
}

export function removePantryItem(name: string): void {
  setPantry(getPantrySnapshot().filter((item) => item.toLowerCase() !== name.toLowerCase()));
}

export function readPantry(): string[] {
  return getPantrySnapshot();
}

export function writePantry(items: string[]): void {
  setPantry(items);
}

export function addToPantry(items: string[]): string[] {
  return mergePantry(items);
}
