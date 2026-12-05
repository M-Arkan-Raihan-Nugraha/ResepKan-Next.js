import type { RecipeIngredientLine, RecipeSummary } from "./types";

/**
 * Pencocokan resep berbasis bahan yang tersedia.
 *
 * Fungsi di file ini murni (tanpa akses database / browser) sehingga bisa
 * dipakai di server component, API route, maupun di client (matcher interaktif).
 */

const SYNONYMS: Record<string, string> = {
  telur: "telur ayam",
  "telor": "telur ayam",
  "telur ayam kampung": "telur ayam",
  ayam: "daging ayam",
  "ayam fillet": "daging ayam",
  "daging ayam fillet": "daging ayam",
  "daging ayam kampung": "daging ayam",
  daging: "daging sapi",
  "daging sapi giling": "daging sapi",
  nasi: "nasi putih",
  "nasi putih matang": "nasi putih",
  "kacang": "kacang tanah",
  "kacang tanah kupas": "kacang tanah",
  santan: "santan kelapa",
  "santan instan": "santan kelapa",
  "santan kental": "santan kelapa",
  tahu: "tahu putih",
  "tahu kuning": "tahu putih",
  tempe: "tempe kedelai",
  "minyak": "minyak goreng",
  "minyak sayur": "minyak goreng",
  gula: "gula pasir",
  "gula aren": "gula merah",
  "gula jawa": "gula merah",
  cabai: "cabai merah",
  cabe: "cabai merah",
  "cabai keriting": "cabai merah",
  "cabe merah": "cabai merah",
  tomat: "tomat merah",
  kubis: "kol",
  "daun jeruk purut": "daun jeruk",
  "jeruk limo": "jeruk limau",
  "jeruk sambal": "jeruk limau",
  "bawang bombai": "bawang bombay",
  "tepung": "tepung terigu",
  "kecap": "kecap manis",
  "pisang kepok": "pisang",
  "air matang": "air",
};

export type MatchOptions = {
  /** Bumbu dasar (garam, gula, minyak, air, merica) dianggap tersedia. */
  assumeStaples?: boolean;
};

export type MatchTone = "complete" | "almost" | "partial" | "far";

export type RecipeMatch<T extends RecipeSummary & { ingredients: RecipeIngredientLine[] }> = {
  recipe: T;
  percent: number;
  tone: MatchTone;
  requiredCount: number;
  matchedCount: number;
  matched: RecipeIngredientLine[];
  pantry: RecipeIngredientLine[];
  missing: RecipeIngredientLine[];
  optionalMissing: RecipeIngredientLine[];
  isComplete: boolean;
};

export function normalizeIngredient(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function canonicalIngredient(value: string): string {
  const normalized = normalizeIngredient(value);
  if (!normalized) return "";
  return SYNONYMS[normalized] ?? normalized;
}

function toPantrySet(available: Iterable<string>): Set<string> {
  const set = new Set<string>();
  for (const item of available) {
    const canonical = canonicalIngredient(item);
    if (canonical) set.add(canonical);
  }
  return set;
}

function isAvailable(ingredient: RecipeIngredientLine, pantrySet: Set<string>): boolean {
  const canonical = canonicalIngredient(ingredient.name);
  if (pantrySet.has(canonical)) return true;
  // Toleransi kecocokan berbasis kata penuh (mis. "telur ayam" cocok dengan "telur ayam negeri"),
  // tanpa mencocokkan substring acak di tengah kata.
  const canonicalWords = canonical.split(" ");
  for (const item of pantrySet) {
    const itemWords = item.split(" ");
    if (canonicalWords.length > 1 && itemWords.every((w) => canonicalWords.includes(w))) return true;
    if (itemWords.length > 1 && canonicalWords.every((w) => itemWords.includes(w))) return true;
  }
  return false;
}

export function matchTone(percent: number): MatchTone {
  if (percent >= 100) return "complete";
  if (percent >= 75) return "almost";
  if (percent >= 40) return "partial";
  return "far";
}

export type IngredientLineMatch = {
  percent: number;
  tone: MatchTone;
  requiredCount: number;
  matchedCount: number;
  matched: RecipeIngredientLine[];
  pantry: RecipeIngredientLine[];
  missing: RecipeIngredientLine[];
  optionalMissing: RecipeIngredientLine[];
  isComplete: boolean;
};

/** Inti algoritma: bandingkan satu daftar bahan resep dengan isi dapur. */
export function matchIngredientLines(
  lines: RecipeIngredientLine[],
  available: Iterable<string>,
  options: MatchOptions = {},
): IngredientLineMatch {
  const pantrySet = toPantrySet(available);
  const assumeStaples = options.assumeStaples ?? true;

  const required = lines.filter((line) => !line.isOptional);
  const optional = lines.filter((line) => line.isOptional);

  const matched: RecipeIngredientLine[] = [];
  const pantry: RecipeIngredientLine[] = [];
  const missing: RecipeIngredientLine[] = [];

  for (const line of required) {
    if (isAvailable(line, pantrySet)) {
      matched.push(line);
    } else if (assumeStaples && line.isStaple) {
      pantry.push(line);
    } else {
      missing.push(line);
    }
  }

  const requiredCount = required.length;
  const matchedCount = matched.length + pantry.length;
  const percent = requiredCount === 0 ? 100 : Math.round((matchedCount / requiredCount) * 100);

  return {
    percent,
    tone: matchTone(percent),
    requiredCount,
    matchedCount,
    matched,
    pantry,
    missing,
    optionalMissing: optional.filter((line) => !isAvailable(line, pantrySet)),
    isComplete: missing.length === 0,
  };
}

export function evaluateRecipe<T extends RecipeSummary & { ingredients: RecipeIngredientLine[] }>(
  recipe: T,
  available: Iterable<string>,
  options: MatchOptions = {},
): RecipeMatch<T> {
  return { recipe, ...matchIngredientLines(recipe.ingredients, available, options) };
}

export function rankRecipeMatches<
  T extends RecipeSummary & { ingredients: RecipeIngredientLine[] },
>(items: T[], available: Iterable<string>, options: MatchOptions = {}): RecipeMatch<T>[] {
  return items
    .map((recipe) => evaluateRecipe(recipe, available, options))
    .sort((a, b) => {
      if (a.isComplete !== b.isComplete) return a.isComplete ? -1 : 1;
      if (a.missing.length !== b.missing.length) return a.missing.length - b.missing.length;
      if (b.percent !== a.percent) return b.percent - a.percent;
      if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
      if (a.recipe.totalMinutes !== b.recipe.totalMinutes) {
        return a.recipe.totalMinutes - b.recipe.totalMinutes;
      }
      return a.recipe.title.localeCompare(b.recipe.title);
    });
}

export function parsePantryInput(value: string | null | undefined): string[] {
  if (!value) return [];
  return Array.from(
    new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .slice(0, 40),
    ),
  );
}

export function serializePantry(items: Iterable<string>): string {
  return Array.from(new Set(Array.from(items).map((item) => item.trim()).filter(Boolean))).join(",");
}
