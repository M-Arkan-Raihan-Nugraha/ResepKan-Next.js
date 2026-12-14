import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * ResepKan data model.
 *
 * The same shape is mirrored in `supabase/schema.sql` so the app can run against
 * either the local PostgreSQL instance (preview) or a Supabase project.
 * `user_id` columns intentionally do not use a foreign key so the app works for
 * both anonymous device viewers and Supabase `auth.users` ids.
 */

export const ingredients = pgTable(
  "ingredients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    unit: text("unit").notNull().default("gram"),
    isStaple: boolean("is_staple").notNull().default(false),
    imageUrl: text("image_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("ingredients_slug_key").on(table.slug),
    index("ingredients_category_idx").on(table.category),
  ],
);

export const recipes = pgTable(
  "recipes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    region: text("region").notNull(),
    category: text("category").notNull(),
    difficulty: text("difficulty").notNull(),
    prepMinutes: integer("prep_minutes").notNull().default(0),
    cookMinutes: integer("cook_minutes").notNull().default(0),
    servings: integer("servings").notNull().default(2),
    calories: integer("calories"),
    imageUrl: text("image_url"),
    imageSourceUrl: text("image_source_url"),
    imageLicense: text("image_license"),
    imageCredit: text("image_credit"),
    imageKind: text("image_kind").notNull().default("placeholder"),
    equipment: text("equipment").array().notNull().default(sql`ARRAY['wajan']::text[]`),
    sourceType: text("source_type").notNull().default("dataset"),
    sourceName: text("source_name"),
    sourceUrl: text("source_url"),
    isPublic: boolean("is_public").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(true),
    userId: uuid("user_id"),
    aiPayload: jsonb("ai_payload"),
    promptHash: text("prompt_hash"),
    model: text("model"),
    tokensIn: integer("tokens_in"),
    tokensOut: integer("tokens_out"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("recipes_slug_key").on(table.slug),
    index("recipes_category_idx").on(table.category),
    index("recipes_region_idx").on(table.region),
    index("recipes_user_id_idx").on(table.userId),
    index("recipes_public_idx").on(table.isPublic),
    index("recipes_public_published_idx").on(table.isPublic, table.isPublished, table.category),
    check(
      "recipes_source_owner_check",
      sql`((${table.sourceType} = 'dataset' and ${table.userId} is null) or (${table.sourceType} = 'ai_saved' and ${table.userId} is not null and ${table.isPublic} = false and ${table.isPublished} = false))`,
    ),
    check("recipes_calories_check", sql`${table.calories} is null or ${table.calories} >= 0`),
    check("recipes_tokens_check", sql`(${table.tokensIn} is null or ${table.tokensIn} >= 0) and (${table.tokensOut} is null or ${table.tokensOut} >= 0)`),
  ],
);

export const recipeIngredients = pgTable(
  "recipe_ingredients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    ingredientId: uuid("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "restrict" }),
    amount: text("amount").notNull(),
    unit: text("unit").notNull(),
    isOptional: boolean("is_optional").notNull().default(false),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("recipe_ingredients_recipe_ingredient_key").on(
      table.recipeId,
      table.ingredientId,
    ),
    index("recipe_ingredients_recipe_idx").on(table.recipeId),
    index("recipe_ingredients_ingredient_idx").on(table.ingredientId),
  ],
);

export const recipeSteps = pgTable(
  "recipe_steps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    stepNumber: integer("step_number").notNull(),
    instruction: text("instruction").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("recipe_steps_recipe_step_key").on(table.recipeId, table.stepNumber),
    index("recipe_steps_recipe_idx").on(table.recipeId),
  ],
);

export const favorites = pgTable(
  "favorites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("favorites_user_recipe_key").on(table.userId, table.recipeId),
    index("favorites_user_idx").on(table.userId),
  ],
);

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  plan: text("plan").notNull().default("free"),
  dailyAiCount: integer("daily_ai_count").notNull().default(0),
  lastAiResetAt: date("last_ai_reset_at")
    .notNull()
    .default(sql`(now() at time zone 'Asia/Jakarta')::date`),
  proExpiresAt: timestamp("pro_expires_at", { withTimezone: true }),
  preferences: jsonb("preferences").notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const guestGenerations = pgTable(
  "guest_generations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    deviceId: uuid("device_id").notNull(),
    ipHash: text("ip_hash").notNull(),
    payload: jsonb("payload").notNull(),
    consumed: boolean("consumed").notNull().default(false),
    claimedBy: uuid("claimed_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true })
      .notNull()
      .default(sql`now() + interval '24 hours'`),
  },
  (table) => [
    uniqueIndex("guest_generations_device_id_key").on(table.deviceId),
    index("guest_generations_ip_idx").on(table.ipHash, table.createdAt),
  ],
);

export type IngredientRow = typeof ingredients.$inferSelect;
export type RecipeRow = typeof recipes.$inferSelect;
export type RecipeIngredientRow = typeof recipeIngredients.$inferSelect;
export type RecipeStepRow = typeof recipeSteps.$inferSelect;
export type FavoriteRow = typeof favorites.$inferSelect;
export type ProfileRow = typeof profiles.$inferSelect;
export type GuestGenerationRow = typeof guestGenerations.$inferSelect;
