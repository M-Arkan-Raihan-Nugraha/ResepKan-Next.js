import { db, hasDatabase } from "@/db";
import {
  favorites,
  ingredients,
  recipeIngredients,
  recipeSteps,
  recipes,
  type RecipeRow,
} from "@/db/schema";
import { and, asc, count, desc, eq, ilike, inArray, lte, ne, or, sql } from "drizzle-orm";
import { seedIngredients, seedRecipes } from "./seed-data";
import { REGION_ALIASES } from "../constants";
import { canonicalIngredient, matchTone, rankRecipeMatches } from "../matching";
import { logError } from "../logger";
import { unstable_cache } from "next/cache";
import type {
  IngredientOption,
  RecipeDetail,
  RecipeFilters,
  RecipeIngredientLine,
  RecipeStepLine,
  RecipeSummary,
} from "../types";

const MAX_LIMIT = 60;

export type DatabaseMatchResult = {
  recipe: Pick<RecipeSummary, "slug" | "title" | "region" | "category" | "difficulty" | "totalMinutes" | "imageUrl">;
  percent: number;
  tone: "complete" | "almost" | "partial" | "far";
  isComplete: boolean;
  requiredCount: number;
  matchedCount: number;
  matched: string[];
  fromPantry: string[];
  missing: string[];
  optionalMissing: string[];
};

const demoFavorites = new Map<string, Set<string>>();
const demoIngredientBySlug = new Map(seedIngredients.map((item) => [item.slug, item]));

function demoSummary(recipe: (typeof seedRecipes)[number]): RecipeSummary {
  return {
    id: recipe.id, slug: recipe.slug, title: recipe.title, description: recipe.description,
    region: recipe.region, category: recipe.category, difficulty: recipe.difficulty,
    prepMinutes: recipe.prepMinutes, cookMinutes: recipe.cookMinutes, totalMinutes: recipe.prepMinutes + recipe.cookMinutes,
    servings: recipe.servings, calories: recipe.calories, imageUrl: recipe.imageUrl,
    imageSourceUrl: null, imageLicense: "Pexels License", imageCredit: "Pexels",
    imageKind: recipe.imageUrl ? "dish" : "placeholder",
    equipment: recipe.equipment ?? ["wajan"], ingredientCount: recipe.ingredients.length,
    isPublic: true, userId: null, sourceType: "dataset",
  };
}

function demoDetail(recipe: (typeof seedRecipes)[number]): RecipeDetail {
  return {
    ...demoSummary(recipe), isPublished: true,
    sourceType: "dataset", sourceName: "ResepKan seed", sourceUrl: null,
    ingredients: recipe.ingredients.map((line) => {
      const ingredient = demoIngredientBySlug.get(line.ingredient);
      return { ingredientId: ingredient?.id ?? line.ingredient, slug: line.ingredient, name: ingredient?.name ?? line.ingredient, category: ingredient?.category ?? "Lainnya", isStaple: ingredient?.isStaple ?? false, amount: line.amount, unit: line.unit, isOptional: line.optional ?? false, note: line.note ?? null };
    }),
    steps: recipe.steps.map((instruction, index) => ({ stepNumber: index + 1, instruction })),
  };
}

function toSummary(row: RecipeRow, ingredientCount = 0): RecipeSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    region: row.region,
    category: row.category,
    difficulty: row.difficulty,
    prepMinutes: row.prepMinutes,
    cookMinutes: row.cookMinutes,
    totalMinutes: row.prepMinutes + row.cookMinutes,
    servings: row.servings,
    calories: row.calories,
    imageUrl: row.imageUrl,
    imageSourceUrl: row.imageSourceUrl,
    imageLicense: row.imageLicense,
    imageCredit: row.imageCredit,
    imageKind: row.imageKind,
    equipment: row.equipment ?? ["wajan"],
    ingredientCount,
    isPublic: row.isPublic,
    userId: row.userId,
    sourceType: row.sourceType,
  };
}

/* -------------------------------------------------------------------------- */
/* Seeding                                                                    */
/* -------------------------------------------------------------------------- */

let seedPromise: Promise<void> | null = null;

/** Idempotent seed: aman dipanggil berkali-kali, hanya mengisi saat tabel kosong. */
export function ensureSeeded(): Promise<void> {
  if (!hasDatabase) return Promise.resolve();
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        await runSeed();
      } catch (firstError) {
        // Satu kali retry untuk cold start pooler; setelah itu error
        // diteruskan apa adanya. Database yang dikonfigurasi tetapi gagal
        // TIDAK boleh diam-diam diganti data demo 38 resep.
        await new Promise((resolve) => setTimeout(resolve, 500));
        try {
          await runSeed();
        } catch {
          seedPromise = null;
          await logError("store/database", firstError);
          throw firstError;
        }
      }
    })();
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const [existing] = await db.select({ value: count() }).from(recipes);
  if (Number(existing?.value ?? 0) > 0) {
    // Katalog sudah ada: cukup pastikan bahan terkurasi untuk generate
    // lengkap (idempotent, slug yang sudah ada tidak diubah).
    await db
      .insert(ingredients)
      .values(
        seedIngredients.map((item) => ({
          id: item.id,
          slug: item.slug,
          name: item.name,
          category: item.category,
          unit: item.unit,
          isStaple: item.isStaple,
        })),
      )
      .onConflictDoNothing();
    return;
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(ingredients)
      .values(
        seedIngredients.map((item) => ({
          id: item.id,
          slug: item.slug,
          name: item.name,
          category: item.category,
          unit: item.unit,
          isStaple: item.isStaple,
        })),
      )
      .onConflictDoNothing();

    await tx
      .insert(recipes)
      .values(
        seedRecipes.map((recipe) => ({
          id: recipe.id,
          slug: recipe.slug,
          title: recipe.title,
          description: recipe.description,
          region: recipe.region,
          category: recipe.category,
          difficulty: recipe.difficulty,
          prepMinutes: recipe.prepMinutes,
          cookMinutes: recipe.cookMinutes,
          servings: recipe.servings,
          calories: recipe.calories,
          imageUrl: recipe.imageUrl,
          imageKind: recipe.imageUrl ? "dish" : "placeholder",
          imageLicense: recipe.imageUrl ? "Pexels License" : null,
          imageCredit: recipe.imageUrl ? "Pexels" : null,
          equipment: recipe.equipment ?? ["wajan"],
          // Dataset/seed recipes are publicly visible in the catalog.
          isPublic: true,
          isPublished: true,
        })),
      )
      .onConflictDoNothing();

    const idBySlug = new Map(seedIngredients.map((item) => [item.slug, item.id]));
    const lineRows = seedRecipes.flatMap((recipe) =>
      recipe.ingredients.map((line) => {
        const ingredientId = idBySlug.get(line.ingredient);
        if (!ingredientId) throw new Error(`Bahan seed tidak dikenal: ${line.ingredient}`);
        return {
          recipeId: recipe.id,
          ingredientId,
          amount: line.amount,
          unit: line.unit,
          isOptional: line.optional ?? false,
          note: line.note ?? null,
        };
      }),
    );
    if (lineRows.length > 0) {
      await tx.insert(recipeIngredients).values(lineRows).onConflictDoNothing();
    }

    const stepRows = seedRecipes.flatMap((recipe) =>
      recipe.steps.map((instruction, index) => ({
        recipeId: recipe.id,
        stepNumber: index + 1,
        instruction,
      })),
    );
    if (stepRows.length > 0) {
      await tx.insert(recipeSteps).values(stepRows).onConflictDoNothing();
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Recipes                                                                    */
/* -------------------------------------------------------------------------- */

const ingredientCountExpr = sql<number>`(
  select count(*)::int from recipe_ingredients ri
  where ri.recipe_id = recipes.id
)`;

function matchesDemoSpice(recipe: (typeof seedRecipes)[number], spice: "mild" | "medium" | "hot"): boolean {
  const text = `${recipe.title} ${recipe.description}`.toLowerCase();
  const names = recipe.ingredients.map((line) => line.ingredient.toLowerCase());
  const isHot =
    /(pedas|balado|rica|sambal|geprek|mercon|penyet|seblak)/.test(text) ||
    names.some((name) => name.includes("cabai-rawit") || name.includes("cabai rawit"));
  const hasChiliOrPepper = names.some(
    (name) => name.includes("cabai") || name.includes("merica") || name.includes("lada"),
  );

  if (spice === "hot") return isHot;
  if (spice === "medium") return !isHot && hasChiliOrPepper;
  return !isHot && !names.some((name) => name.includes("cabai") || name.includes("sambal"));
}

function matchesDemoFilters(recipe: (typeof seedRecipes)[number], filters: RecipeFilters): boolean {
  return (
    (!filters.q || `${recipe.title} ${recipe.description} ${recipe.region} ${recipe.category}`.toLowerCase().includes(filters.q.toLowerCase())) &&
    (!filters.category || recipe.category === filters.category) &&
    (!filters.region || (REGION_ALIASES[filters.region] ?? [filters.region]).includes(recipe.region)) &&
    (!filters.difficulty || recipe.difficulty === filters.difficulty) &&
    (!filters.maxMinutes || recipe.prepMinutes + recipe.cookMinutes <= filters.maxMinutes) &&
    (!filters.equipment || (recipe.equipment ?? ["wajan"]).includes(filters.equipment)) &&
    (!filters.spice || matchesDemoSpice(recipe, filters.spice))
  );
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function recipeConditions(filters: RecipeFilters) {
  const conditions = [eq(recipes.isPublished, true), eq(recipes.isPublic, true)];

  if (filters.q) {
    const term = `%${escapeLike(filters.q.trim().slice(0, 80))}%`;
    const search = or(
      ilike(recipes.title, term),
      ilike(recipes.description, term),
      ilike(recipes.region, term),
      ilike(recipes.category, term),
    );
    if (search) conditions.push(search);
  }
  if (filters.category) conditions.push(eq(recipes.category, filters.category));
  if (filters.region) conditions.push(inArray(recipes.region, REGION_ALIASES[filters.region] ?? [filters.region]));
  if (filters.difficulty) conditions.push(eq(recipes.difficulty, filters.difficulty));
  if (filters.maxMinutes && filters.maxMinutes > 0) {
    conditions.push(lte(sql<number>`${recipes.prepMinutes} + ${recipes.cookMinutes}`, filters.maxMinutes));
  }
  if (filters.equipment) conditions.push(sql`${filters.equipment} = any(${recipes.equipment})`);
  if (filters.spice) {
    const hasRawit = sql`exists (
      select 1 from recipe_ingredients ri
      join ingredients i on i.id = ri.ingredient_id
      where ri.recipe_id = ${recipes.id} and i.name ilike '%cabai rawit%'
    )`;
    const hasChiliOrPepper = sql`exists (
      select 1 from recipe_ingredients ri
      join ingredients i on i.id = ri.ingredient_id
      where ri.recipe_id = ${recipes.id} and (i.name ilike '%cabai%' or i.name ilike '%merica%' or i.name ilike '%lada%')
    )`;
    const hasChili = sql`exists (
      select 1 from recipe_ingredients ri
      join ingredients i on i.id = ri.ingredient_id
      where ri.recipe_id = ${recipes.id} and (i.name ilike '%cabai%' or i.name ilike '%sambal%')
    )`;
    const hotText = sql`(${recipes.title} ~* '(pedas|balado|rica|sambal|geprek|mercon|penyet|seblak)' or ${recipes.description} ~* '(pedas|balado|rica|sambal|geprek|mercon|penyet|seblak)')`;
    const isHot = sql`(${hotText} or ${hasRawit})`;

    if (filters.spice === "hot") {
      conditions.push(isHot);
    } else if (filters.spice === "medium") {
      conditions.push(sql`(not ${isHot} and ${hasChiliOrPepper})`);
    } else {
      conditions.push(sql`(not ${isHot} and not ${hasChili})`);
    }
  }

  return conditions;
}

async function fetchListRecipes(filters: RecipeFilters = {}): Promise<RecipeSummary[]> {
  const limit = Math.min(Math.max(filters.limit ?? 36, 1), MAX_LIMIT);
  const offset = Math.max(filters.offset ?? 0, 0);

  if (!hasDatabase) {
    return seedRecipes
      .filter((recipe) => matchesDemoFilters(recipe, filters))
      .slice(offset, offset + limit)
      .map(demoSummary);
  }
  await ensureSeeded();
  if (!hasDatabase) return fetchListRecipes(filters);

  const rows = await db
    .select({ recipe: recipes, ingredientCount: ingredientCountExpr })
    .from(recipes)
    .where(and(...recipeConditions(filters)))
    .orderBy(asc(recipes.title))
    .limit(limit)
    .offset(offset);

  return rows.map((row) => toSummary(row.recipe, Number(row.ingredientCount)));
}

async function fetchCountRecipes(filters: RecipeFilters = {}): Promise<number> {
  if (!hasDatabase) {
    return seedRecipes.filter((recipe) => matchesDemoFilters(recipe, filters)).length;
  }
  await ensureSeeded();
  if (!hasDatabase) return fetchCountRecipes(filters);

  const [row] = await db
    .select({ value: count() })
    .from(recipes)
    .where(and(...recipeConditions(filters)));
  return Number(row?.value ?? 0);
}

export async function getRecipeBySlug(slug: string, viewerId?: string): Promise<RecipeDetail | null> {
  if (!hasDatabase) return seedRecipes.find((recipe) => recipe.slug === slug) ? demoDetail(seedRecipes.find((recipe) => recipe.slug === slug)!) : null;
  await ensureSeeded();
  if (!hasDatabase) return getRecipeBySlug(slug, viewerId);
  const [row] = await db.select().from(recipes).where(eq(recipes.slug, slug)).limit(1);
  if (!row) return null;
  const visible =
    (row.isPublished && row.isPublic) ||
    (viewerId !== undefined && row.userId === viewerId);
  if (!visible) return null;

  const [lineRows, stepRows] = await Promise.all([
    db
      .select({ line: recipeIngredients, ingredient: ingredients })
      .from(recipeIngredients)
      .innerJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId))
      .where(eq(recipeIngredients.recipeId, row.id))
      .orderBy(asc(recipeIngredients.isOptional), asc(ingredients.name)),
    db
      .select()
      .from(recipeSteps)
      .where(eq(recipeSteps.recipeId, row.id))
      .orderBy(asc(recipeSteps.stepNumber)),
  ]);

  const ingredientLines: RecipeIngredientLine[] = lineRows.map(({ line, ingredient }) => ({
    ingredientId: ingredient.id,
    slug: ingredient.slug,
    name: ingredient.name,
    category: ingredient.category,
    isStaple: ingredient.isStaple,
    amount: line.amount,
    unit: line.unit,
    isOptional: line.isOptional,
    note: line.note,
  }));

  const steps: RecipeStepLine[] = stepRows.map((step) => ({
    stepNumber: step.stepNumber,
    instruction: step.instruction,
  }));

  return {
    ...toSummary(row, ingredientLines.length),
    isPublished: row.isPublished,
    sourceType: row.sourceType,
    sourceName: row.sourceName,
    sourceUrl: row.sourceUrl,
    ingredients: ingredientLines,
    steps,
  };
}

export async function getAllRecipeDetails(): Promise<RecipeDetail[]> {
  if (!hasDatabase) return seedRecipes.map(demoDetail);
  await ensureSeeded();
  if (!hasDatabase) return getAllRecipeDetails();
  const [recipeRows, lineRows, stepCountRows] = await Promise.all([
    db.select().from(recipes).where(and(eq(recipes.isPublished, true), eq(recipes.isPublic, true))).orderBy(asc(recipes.title)),
    db
      .select({ line: recipeIngredients, ingredient: ingredients })
      .from(recipeIngredients)
      .innerJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId)),
    db
      .select({ recipeId: recipeSteps.recipeId, total: count() })
      .from(recipeSteps)
      .groupBy(recipeSteps.recipeId),
  ]);

  const linesByRecipe = new Map<string, RecipeIngredientLine[]>();
  for (const { line, ingredient } of lineRows) {
    const bucket = linesByRecipe.get(line.recipeId) ?? [];
    bucket.push({
      ingredientId: ingredient.id,
      slug: ingredient.slug,
      name: ingredient.name,
      category: ingredient.category,
      isStaple: ingredient.isStaple,
      amount: line.amount,
      unit: line.unit,
      isOptional: line.isOptional,
      note: line.note,
    });
    linesByRecipe.set(line.recipeId, bucket);
  }

  return recipeRows.map((row) => {
    const lines = linesByRecipe.get(row.id) ?? [];
    const stepCount = Number(stepCountRows.find((item) => item.recipeId === row.id)?.total ?? 0);
    return {
      ...toSummary(row, lines.length),
      isPublished: row.isPublished,
      sourceType: row.sourceType,
      sourceName: row.sourceName,
      sourceUrl: row.sourceUrl,
      ingredients: lines,
      steps: Array.from({ length: stepCount }, (_, index) => ({
        stepNumber: index + 1,
        instruction: "",
      })),
    };
  });
}

/**
 * Rank recipes in PostgreSQL so the full catalog never crosses the network to
 * the browser. The in-memory path remains available for local demo mode.
 */
export async function matchRecipesInDatabase(
  available: string[],
  options: { assumeStaples?: boolean; limit?: number; maxMinutes?: number; equipment?: string; category?: string; region?: string; hemat?: boolean } = {},
): Promise<DatabaseMatchResult[]> {
  if (!hasDatabase) {
    let recipes = await getAllRecipeDetails();
    if (options.maxMinutes && options.maxMinutes > 0) recipes = recipes.filter((r) => r.totalMinutes <= options.maxMinutes!);
    if (options.equipment) recipes = recipes.filter((r) => r.equipment.includes(options.equipment!));
    if (options.category) recipes = recipes.filter((r) => r.category === options.category);
    if (options.region) recipes = recipes.filter((r) => (REGION_ALIASES[options.region!] ?? [options.region!]).includes(r.region));
    if (options.hemat) recipes = recipes.filter((r) => r.ingredientCount <= 6);
    return rankRecipeMatches(recipes, available, options)
      .slice(0, Math.min(Math.max(options.limit ?? 24, 1), 24))
      .map((item) => ({
        recipe: {
          slug: item.recipe.slug,
          title: item.recipe.title,
          region: item.recipe.region,
          category: item.recipe.category,
          difficulty: item.recipe.difficulty,
          totalMinutes: item.recipe.totalMinutes,
          imageUrl: item.recipe.imageUrl,
        },
        percent: item.percent,
        tone: item.tone,
        isComplete: item.isComplete,
        requiredCount: item.requiredCount,
        matchedCount: item.matchedCount,
        matched: item.matched.map((line) => line.name),
        fromPantry: item.pantry.map((line) => line.name),
        missing: item.missing.map((line) => line.name),
        optionalMissing: item.optionalMissing.map((line) => line.name),
      }));
  }

  await ensureSeeded();
  if (!hasDatabase) return matchRecipesInDatabase(available, options);

  const normalized = Array.from(new Set(available.map((item) => canonicalIngredient(item)).filter(Boolean)));
  const availableSql = sql`ARRAY[${sql.join(normalized.map((item) => sql`${item}`), sql`, `)}]::text[]`;
  const assumeStaples = options.assumeStaples ?? true;
  const limit = Math.min(Math.max(options.limit ?? 24, 1), 24);
  const matchExpression = sql`(
    lower(trim(${ingredients.name})) = any(${availableSql})
    ${assumeStaples ? sql`or ${ingredients.isStaple} = true` : sql``}
  )`;
  const titleHit = sql`(case when exists (
    select 1 from unnest(${availableSql}) as q(name)
    where ${recipes.title} ilike '%' || q.name || '%'
  ) then 1 else 0 end)`;
  const singleIngredient = normalized.length === 1;

  const rows = await db.execute(sql`
    with candidate_recipes as (
      select distinct ${recipeIngredients.recipeId} as recipe_id
      from ${recipeIngredients}
      inner join ${ingredients} on ${ingredients.id} = ${recipeIngredients.ingredientId}
      where ${recipeIngredients.isOptional} = false
        and lower(trim(${ingredients.name})) = any(${availableSql})
    ),
    match_stats as (
      select
        ${recipeIngredients.recipeId} as recipe_id,
        count(*) filter (where ${recipeIngredients.isOptional} = false)::int as required_count,
        count(*) filter (where ${recipeIngredients.isOptional} = false and ${matchExpression})::int as matched_count,
        count(*) filter (where ${recipeIngredients.isOptional} = false and lower(trim(${ingredients.name})) = any(${availableSql}))::int as available_match_count,
        array_agg(${ingredients.name} order by ${ingredients.name}) filter (where ${recipeIngredients.isOptional} = false and not ${matchExpression}) as missing,
        array_agg(${ingredients.name} order by ${ingredients.name}) filter (where ${recipeIngredients.isOptional} = false and ${matchExpression} and lower(trim(${ingredients.name})) = any(${availableSql})) as matched,
        array_agg(${ingredients.name} order by ${ingredients.name}) filter (where ${recipeIngredients.isOptional} = true and not ${matchExpression}) as optional_missing,
        array_agg(${ingredients.name} order by ${ingredients.name}) filter (where ${recipeIngredients.isOptional} = false and ${matchExpression} and ${ingredients.isStaple} = true and lower(trim(${ingredients.name})) <> all(${availableSql})) as from_pantry
      from ${recipeIngredients}
      inner join ${ingredients} on ${ingredients.id} = ${recipeIngredients.ingredientId}
      inner join candidate_recipes on candidate_recipes.recipe_id = ${recipeIngredients.recipeId}
      group by ${recipeIngredients.recipeId}
    )
    select
      ${recipes.slug}, ${recipes.title}, ${recipes.region}, ${recipes.category}, ${recipes.difficulty},
      (${recipes.prepMinutes} + ${recipes.cookMinutes})::int as total_minutes, ${recipes.imageUrl},
      stats.required_count, stats.matched_count, stats.available_match_count, stats.missing, stats.matched, stats.optional_missing, stats.from_pantry,
      ${titleHit} as title_hit,
      case when stats.required_count = 0 then 100 else least(100, round(stats.matched_count * 100.0 / stats.required_count)::int) end as percent
    from ${recipes}
    inner join match_stats stats on stats.recipe_id = ${recipes.id}
    where ${recipes.isPublished} = true and ${recipes.isPublic} = true and stats.available_match_count > 0
      ${options.maxMinutes && options.maxMinutes > 0 ? sql`and (${recipes.prepMinutes} + ${recipes.cookMinutes}) <= ${options.maxMinutes}` : sql``}
      ${options.equipment ? sql`and ${options.equipment} = any(${recipes.equipment})` : sql``}
      ${options.category ? sql`and ${recipes.category} = ${options.category}` : sql``}
      ${options.region ? sql`and ${recipes.region} = any(${sql`ARRAY[${sql.join((REGION_ALIASES[options.region] ?? [options.region]).map((r) => sql`${r}`), sql`, `)}]::text[]`})` : sql``}
      ${options.hemat ? sql`and ${ingredientCountExpr} <= 6` : sql``}
    order by (stats.missing is null) desc,
      ${singleIngredient ? sql`title_hit desc,` : sql``}
      coalesce(array_length(stats.missing, 1), 0) asc,
      ${singleIngredient ? sql`` : sql`title_hit desc,`}
      percent desc, stats.matched_count desc, total_minutes asc, ${recipes.title} asc
    limit ${limit}
  `);

  return (rows.rows as Array<Record<string, unknown>>).map((row) => {
    const missing = Array.isArray(row.missing) ? row.missing.filter((item): item is string => typeof item === "string") : [];
    const matched = Array.isArray(row.matched) ? row.matched.filter((item): item is string => typeof item === "string") : [];
    const optionalMissing = Array.isArray(row.optional_missing) ? row.optional_missing.filter((item): item is string => typeof item === "string") : [];
    const fromPantry = Array.isArray(row.from_pantry) ? row.from_pantry.filter((item): item is string => typeof item === "string") : [];
    const requiredCount = Number(row.required_count ?? 0);
    const matchedCount = Number(row.matched_count ?? 0);
    const percent = Number(row.percent ?? 0);
    return {
      recipe: {
        slug: String(row.slug), title: String(row.title), region: String(row.region), category: String(row.category),
        difficulty: String(row.difficulty), totalMinutes: Number(row.total_minutes ?? 0), imageUrl: typeof row.image_url === "string" ? row.image_url : null,
      },
      percent, tone: matchTone(percent), isComplete: missing.length === 0, requiredCount, matchedCount,
      matched, fromPantry, missing, optionalMissing,
    };
  });
}

export async function getRecipesBySlugs(slugs: string[], viewerId?: string): Promise<RecipeSummary[]> {
  if (slugs.length === 0) return [];
  if (!hasDatabase) return slugs.map((slug) => seedRecipes.find((recipe) => recipe.slug === slug)).filter((recipe): recipe is (typeof seedRecipes)[number] => Boolean(recipe)).map(demoSummary);
  await ensureSeeded();
  if (!hasDatabase) return getRecipesBySlugs(slugs, viewerId);
  const visibility = viewerId
    ? or(
        and(eq(recipes.isPublished, true), eq(recipes.isPublic, true)),
        eq(recipes.userId, viewerId),
      )
    : and(eq(recipes.isPublished, true), eq(recipes.isPublic, true));
  const rows = await db
    .select({ recipe: recipes, ingredientCount: ingredientCountExpr })
    .from(recipes)
    .where(and(visibility, inArray(recipes.slug, slugs)));
  const summaries = rows.map((row) => toSummary(row.recipe, Number(row.ingredientCount)));
  return slugs
    .map((slug) => summaries.find((item) => item.slug === slug))
    .filter((item): item is RecipeSummary => Boolean(item));
}

export async function listUserRecipes(userId: string): Promise<RecipeSummary[]> {
  if (!hasDatabase) return [];
  await ensureSeeded();
  if (!hasDatabase) return [];
  const rows = await db
    .select({ recipe: recipes, ingredientCount: ingredientCountExpr })
    .from(recipes)
    .where(and(eq(recipes.userId, userId), eq(recipes.sourceType, "ai_saved")))
    .orderBy(desc(recipes.createdAt));
  return rows.map((row) => toSummary(row.recipe, Number(row.ingredientCount)));
}

export async function getRelatedRecipes(
  recipe: { id: string; category: string },
  limit = 3,
): Promise<RecipeSummary[]> {
  if (!hasDatabase) return seedRecipes.filter((item) => item.category === recipe.category && item.id !== recipe.id).slice(0, limit).map(demoSummary);
  await ensureSeeded();
  if (!hasDatabase) return getRelatedRecipes(recipe, limit);
  const rows = await db
    .select({ recipe: recipes, ingredientCount: ingredientCountExpr })
    .from(recipes)
    .where(
      and(
        eq(recipes.isPublished, true),
        eq(recipes.isPublic, true),
        eq(recipes.category, recipe.category),
        ne(recipes.id, recipe.id),
      ),
    )
    .orderBy(asc(recipes.cookMinutes))
    .limit(limit);
  return rows.map((row) => toSummary(row.recipe, Number(row.ingredientCount)));
}

async function fetchRecipeStats(): Promise<{
  recipeCount: number;
  ingredientCount: number;
  regionCount: number;
  totalMinutes: number;
}> {
  if (!hasDatabase) return { recipeCount: seedRecipes.length, ingredientCount: seedIngredients.length, regionCount: new Set(seedRecipes.map((item) => item.region)).size, totalMinutes: seedRecipes.reduce((total, item) => total + item.prepMinutes + item.cookMinutes, 0) };
  await ensureSeeded();
  if (!hasDatabase) return fetchRecipeStats();
  const publicFilter = and(eq(recipes.isPublished, true), eq(recipes.isPublic, true));
  const [[recipesRow], [ingredientRow], [regionRow]] = await Promise.all([
    db.select({ value: count() }).from(recipes).where(publicFilter),
    db.select({ value: count() }).from(ingredients),
    db.select({ value: sql<number>`count(distinct ${recipes.region})::int` }).from(recipes).where(publicFilter),
  ]);
  const [minutesRow] = await db
    .select({ value: sql<number>`coalesce(sum(${recipes.prepMinutes} + ${recipes.cookMinutes}), 0)::int` })
    .from(recipes)
    .where(publicFilter);
  return {
    recipeCount: Number(recipesRow?.value ?? 0),
    ingredientCount: Number(ingredientRow?.value ?? 0),
    regionCount: Number(regionRow?.value ?? 0),
    totalMinutes: Number(minutesRow?.value ?? 0),
  };
}

/* -------------------------------------------------------------------------- */
/* Ingredients                                                                */
/* -------------------------------------------------------------------------- */

function toIngredientOption(row: typeof ingredients.$inferSelect): IngredientOption {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    unit: row.unit,
    isStaple: row.isStaple,
  };
}

export async function getIngredientCatalog(): Promise<IngredientOption[]> {
  if (!hasDatabase) return seedIngredients;
  await ensureSeeded();
  if (!hasDatabase) return getIngredientCatalog();
  const rows = await db
    .select()
    .from(ingredients)
    .orderBy(asc(ingredients.isStaple), asc(ingredients.category), asc(ingredients.name));
  return rows.map(toIngredientOption);
}

/**
 * Bahan yang paling sering dipakai di katalog. Dipakai sebagai daftar awal di
 * halaman pencocokan supaya payload tetap kecil (dulu 25 ribu bahan dikirim ke browser).
 */
async function fetchPopularIngredients(limit = 240): Promise<IngredientOption[]> {
  const capped = Math.min(Math.max(limit, 1), 500);
  if (!hasDatabase) {
    return seedIngredients.filter((item) => item.category !== "Lainnya").slice(0, capped);
  }
  await ensureSeeded();
  if (!hasDatabase) return fetchPopularIngredients(limit);

  const usage = count(recipeIngredients.id);
  const rows = await db
    .select({ ingredient: ingredients, usage })
    .from(ingredients)
    .leftJoin(recipeIngredients, eq(recipeIngredients.ingredientId, ingredients.id))
    .where(ne(ingredients.category, "Lainnya"))
    .groupBy(ingredients.id)
    .orderBy(desc(usage), asc(ingredients.name))
    .limit(capped);
  return rows.map((row) => toIngredientOption(row.ingredient));
}

/** Pencarian bahan di server (dipakai /api/ingredients?q=...). */
async function fetchSearchIngredients(term: string, limit = 12): Promise<IngredientOption[]> {
  const query = term.trim().toLowerCase();
  if (!query) return [];
  const capped = Math.min(Math.max(limit, 1), 50);

  if (!hasDatabase) {
    return seedIngredients
      .filter((item) => item.name.toLowerCase().includes(query))
      .slice(0, capped);
  }
  await ensureSeeded();
  if (!hasDatabase) return fetchSearchIngredients(term, limit);

  const usage = count(recipeIngredients.id);
  const rows = await db
    .select({ ingredient: ingredients, usage })
    .from(ingredients)
    .leftJoin(recipeIngredients, eq(recipeIngredients.ingredientId, ingredients.id))
    .where(ilike(ingredients.name, `%${escapeLike(query.slice(0, 80))}%`))
    .groupBy(ingredients.id)
    .orderBy(desc(usage), asc(ingredients.name))
    .limit(capped);
  return rows.map((row) => toIngredientOption(row.ingredient));
}

async function fetchCategoryCounts(): Promise<Record<string, number>> {
  if (!hasDatabase) {
    return seedRecipes.reduce<Record<string, number>>((acc, recipe) => {
      acc[recipe.category] = (acc[recipe.category] ?? 0) + 1;
      return acc;
    }, {});
  }
  await ensureSeeded();
  if (!hasDatabase) return fetchCategoryCounts();
  const rows = await db
    .select({ category: recipes.category, value: count() })
    .from(recipes)
    .where(and(eq(recipes.isPublished, true), eq(recipes.isPublic, true)))
    .groupBy(recipes.category);
  return Object.fromEntries(rows.map((row) => [row.category, Number(row.value)]));
}

const FEATURED_KEYWORDS = [
  "nasi goreng",
  "soto ayam",
  "rendang",
  "ayam goreng",
  "gado-gado",
  "sate ayam",
  "tempe orek",
  "bakso",
];

/** Pilihan editor: satu resep per hidangan ikonik, bukan 60 resep alfabetis pertama. */
async function fetchFeaturedRecipes(limit = 4): Promise<RecipeSummary[]> {
  if (!hasDatabase) {
    const picked: RecipeSummary[] = [];
    for (const keyword of FEATURED_KEYWORDS) {
      const found = seedRecipes.find(
        (recipe) =>
          recipe.title.toLowerCase().includes(keyword) &&
          !picked.some((item) => item.id === recipe.id),
      );
      if (found) picked.push(demoSummary(found));
      if (picked.length >= limit) break;
    }
    return picked;
  }
  await ensureSeeded();
  if (!hasDatabase) return fetchFeaturedRecipes(limit);

  const results = await Promise.all(
    FEATURED_KEYWORDS.map(async (keyword) => {
      const [row] = await db
        .select({ recipe: recipes, ingredientCount: ingredientCountExpr })
        .from(recipes)
        .where(and(eq(recipes.isPublished, true), eq(recipes.isPublic, true), ilike(recipes.title, `%${keyword}%`)))
        .orderBy(asc(recipes.title))
        .limit(1);
      return row ? toSummary(row.recipe, Number(row.ingredientCount)) : null;
    }),
  );

  const picked: RecipeSummary[] = [];
  for (const item of results) {
    if (!item || picked.some((pickedItem) => pickedItem.id === item.id)) continue;
    picked.push(item);
    if (picked.length >= limit) break;
  }
  return picked;
}

/* -------------------------------------------------------------------------- */
/* Favorites                                                                  */
/* -------------------------------------------------------------------------- */

export async function getFavoriteIds(userId: string): Promise<string[]> {
  if (!hasDatabase) return Array.from(demoFavorites.get(userId) ?? []);
  await ensureSeeded();
  if (!hasDatabase) return getFavoriteIds(userId);
  const rows = await db
    .select({ recipeId: favorites.recipeId })
    .from(favorites)
    .where(eq(favorites.userId, userId))
    .orderBy(desc(favorites.createdAt));
  return rows.map((row) => row.recipeId);
}

export async function getFavoriteRecipes(userId: string): Promise<RecipeSummary[]> {
  if (!hasDatabase) {
    const ids = demoFavorites.get(userId) ?? new Set<string>();
    return seedRecipes.filter((recipe) => ids.has(recipe.id)).map(demoSummary);
  }
  await ensureSeeded();
  if (!hasDatabase) return getFavoriteRecipes(userId);
  const visibility = or(
    and(eq(recipes.isPublished, true), eq(recipes.isPublic, true)),
    eq(recipes.userId, userId),
  );
  const rows = await db
    .select({ recipe: recipes, ingredientCount: ingredientCountExpr })
    .from(favorites)
    .innerJoin(recipes, eq(recipes.id, favorites.recipeId))
    .where(and(eq(favorites.userId, userId), visibility))
    .orderBy(desc(favorites.createdAt));
  return rows.map((row) => toSummary(row.recipe, Number(row.ingredientCount)));
}

export async function setFavorite(
  userId: string,
  recipeId: string,
  isFavorite: boolean,
): Promise<boolean | null> {
  if (!hasDatabase) {
    const ids = demoFavorites.get(userId) ?? new Set<string>();
    if (isFavorite) ids.add(recipeId); else ids.delete(recipeId);
    demoFavorites.set(userId, ids);
    return isFavorite;
  }
  await ensureSeeded();
  if (!hasDatabase) return setFavorite(userId, recipeId, isFavorite);
  if (isFavorite) {
    // Hanya resep publik atau milik sendiri yang boleh difavoritkan;
    // UUID acak / resep privat orang lain ditolak (null -> 404).
    const [recipe] = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(
        and(
          eq(recipes.id, recipeId),
          or(
            and(eq(recipes.isPublished, true), eq(recipes.isPublic, true)),
            eq(recipes.userId, userId),
          ),
        ),
      )
      .limit(1);
    if (!recipe) return null;
    await db.insert(favorites).values({ userId, recipeId }).onConflictDoNothing();
    return true;
  }
  await db.delete(favorites).where(and(eq(favorites.userId, userId), eq(favorites.recipeId, recipeId)));
  return false;
}

export async function getFavoriteCount(userId: string): Promise<number> {
  if (!hasDatabase) return (demoFavorites.get(userId) ?? new Set<string>()).size;
  await ensureSeeded();
  if (!hasDatabase) return getFavoriteCount(userId);
  const [row] = await db.select({ value: count() }).from(favorites).where(eq(favorites.userId, userId));
  return Number(row?.value ?? 0);
}

/**
 * Migrasi favorit: salin entri dari `deviceId` ke `userId` Supabase, lalu
 * hapus entri lama. Idempoten — jika sudah ada (conflict), abaikan saja.
 */
export async function migrateFavorites(
  deviceId: string,
  userId: string,
): Promise<number> {
  if (deviceId === userId) return 0;
  if (!hasDatabase) {
    const deviceFavs = demoFavorites.get(deviceId);
    if (!deviceFavs || deviceFavs.size === 0) return 0;
    const userFavs = demoFavorites.get(userId) ?? new Set<string>();
    for (const id of deviceFavs) userFavs.add(id);
    demoFavorites.set(userId, userFavs);
    demoFavorites.delete(deviceId);
    return deviceFavs.size;
  }
  await ensureSeeded();
  if (!hasDatabase) return migrateFavorites(deviceId, userId);

  // Salin favorit perangkat ke akun (abaikan duplikat)
  const deviceRows = await db
    .select({ recipeId: favorites.recipeId })
    .from(favorites)
    .where(eq(favorites.userId, deviceId));

  if (deviceRows.length === 0) return 0;

  for (const { recipeId } of deviceRows) {
    await db.insert(favorites).values({ userId, recipeId }).onConflictDoNothing();
  }

  // Hapus entri perangkat lama
  await db.delete(favorites).where(eq(favorites.userId, deviceId));
  return deviceRows.length;
}

/* -------------------------------------------------------------------------- */
/* Cache katalog publik (5 menit)                                             */
/* Katalog dataset jarang berubah; halaman tetap dinamis untuk sesi user,     */
/* tetapi query katalognya tidak lagi menghantam database setiap kunjungan.   */
/* -------------------------------------------------------------------------- */

const CATALOG_CACHE = { revalidate: 300, tags: ["catalog"] };

export const listRecipes = unstable_cache(fetchListRecipes, ["list-recipes"], CATALOG_CACHE);
export const countRecipes = unstable_cache(fetchCountRecipes, ["count-recipes"], CATALOG_CACHE);
export const getRecipeStats = unstable_cache(fetchRecipeStats, ["recipe-stats"], CATALOG_CACHE);
export const getCategoryCounts = unstable_cache(fetchCategoryCounts, ["category-counts"], CATALOG_CACHE);
export const getFeaturedRecipes = unstable_cache(fetchFeaturedRecipes, ["featured-recipes"], CATALOG_CACHE);
export const getPopularIngredients = unstable_cache(fetchPopularIngredients, ["popular-ingredients"], CATALOG_CACHE);
export const searchIngredients = unstable_cache(fetchSearchIngredients, ["search-ingredients"], CATALOG_CACHE);

/** Slug resep publik untuk sitemap (di-cache 1 jam). */
export const listPublicRecipeSlugs = unstable_cache(
  async (limit = 5000): Promise<Array<{ slug: string; createdAt: Date }>> => {
    if (!hasDatabase) {
      return seedRecipes.slice(0, limit).map((recipe) => ({ slug: recipe.slug, createdAt: new Date() }));
    }
    await ensureSeeded();
    return db
      .select({ slug: recipes.slug, createdAt: recipes.createdAt })
      .from(recipes)
      .where(and(eq(recipes.isPublished, true), eq(recipes.isPublic, true)))
      .orderBy(asc(recipes.title))
      .limit(Math.min(Math.max(limit, 1), 10000));
  },
  ["public-recipe-slugs"],
  { revalidate: 3600, tags: ["catalog"] },
);

/** Nama seluruh bahan katalog (cache 1 jam) untuk validasi langkah AI. */
export const getIngredientNames = unstable_cache(
  async (): Promise<string[]> => {
    if (!hasDatabase) return seedIngredients.map((item) => item.name);
    await ensureSeeded();
    const rows = await db.select({ name: ingredients.name }).from(ingredients);
    return rows.map((row) => row.name);
  },
  ["ingredient-names"],
  { revalidate: 3600, tags: ["catalog"] },
);

/**
 * Bahan terkurasi untuk halaman generate: daftar sehari-hari yang
 * dipelihara di seed-data, diambil dari database berdasarkan slug
 * (agar ID-nya valid untuk generate) dengan urutan kurasi.
 */
export const getCuratedIngredients = unstable_cache(
  async (): Promise<IngredientOption[]> => {
    if (!hasDatabase) return seedIngredients;
    await ensureSeeded();
    const slugs = seedIngredients.map((item) => item.slug);
    const rows = await db
      .select()
      .from(ingredients)
      .where(inArray(ingredients.slug, slugs));
    const bySlug = new Map(rows.map((row) => [row.slug, toIngredientOption(row)]));
    return seedIngredients
      .map((item) => {
        const row = bySlug.get(item.slug);
        // Kategori mengikuti daftar kurasi, bukan database katalog:
        // kategori katalog (mis. "Bumbu", "Lainnya") memecah grup generate.
        return row ? { ...row, category: item.category } : undefined;
      })
      .filter((item): item is IngredientOption => Boolean(item));
  },
  // Jumlah bahan di kunci cache: daftar baru langsung tampil setelah deploy.
  ["curated-ingredients", String(seedIngredients.length), "kategori-kurasi-v2"],
  { revalidate: 300, tags: ["catalog"] },
);
