import { config } from "dotenv";
import { Pool } from "pg";

config({ path: ".env.local" });

/**
 * Migrasi idempotent untuk database ResepKan.
 * Aman dijalankan berulang kali (`npm run db:migrate`).
 *
 * Menjaga skema fisik tetap sinkron dengan `src/db/schema.ts`.
 */
const STATEMENTS: Array<{ label: string; sql: string }> = [
  {
    label: "core tables bootstrap",
    sql: `
create extension if not exists pgcrypto;

create table if not exists public.ingredients (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  category text not null,
  unit text not null default 'gram',
  is_staple boolean not null default false,
  image_url text,
  created_at timestamptz not null default now(),
  constraint ingredients_slug_unique unique (slug)
);

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  description text not null,
  region text not null,
  category text not null,
  difficulty text not null default 'Mudah',
  prep_minutes integer not null default 0,
  cook_minutes integer not null default 0,
  servings integer not null default 2,
  calories integer,
  image_url text,
  image_source_url text,
  image_license text,
  image_credit text,
  image_kind text not null default 'placeholder',
  equipment text[] not null default '{wajan}',
  source_type text not null default 'dataset',
  source_name text,
  source_url text,
  is_public boolean not null default false,
  is_published boolean not null default true,
  user_id uuid,
  ai_payload jsonb,
  prompt_hash text,
  model text,
  tokens_in integer,
  tokens_out integer,
  created_at timestamptz not null default now(),
  constraint recipes_slug_unique unique (slug)
);

create table if not exists public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  ingredient_id uuid not null references public.ingredients (id) on delete restrict,
  amount text not null,
  unit text not null,
  is_optional boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  constraint recipe_ingredients_recipe_ingredient_unique unique (recipe_id, ingredient_id)
);

create table if not exists public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  step_number integer not null check (step_number > 0),
  instruction text not null,
  created_at timestamptz not null default now(),
  constraint recipe_steps_recipe_step_unique unique (recipe_id, step_number)
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint favorites_user_recipe_unique unique (user_id, recipe_id)
);

create index if not exists recipes_category_idx on public.recipes (category);
create index if not exists recipes_region_idx on public.recipes (region);
create index if not exists recipes_user_id_idx on public.recipes (user_id);
create index if not exists recipes_public_idx on public.recipes (is_public);
create index if not exists recipe_ingredients_recipe_idx on public.recipe_ingredients (recipe_id);
create index if not exists recipe_steps_recipe_idx on public.recipe_steps (recipe_id);
create index if not exists favorites_user_idx on public.favorites (user_id);
create index if not exists favorites_recipe_idx on public.favorites (recipe_id);
`,
  },
  {
    label: "recipes.source_type",
    sql: `alter table public.recipes add column if not exists source_type text not null default 'dataset'`,
  },
  {
    label: "recipes.source_name",
    sql: `alter table public.recipes add column if not exists source_name text`,
  },
  {
    label: "recipes.source_url",
    sql: `alter table public.recipes add column if not exists source_url text`,
  },
  {
    label: "recipes.image_source_url",
    sql: `alter table public.recipes add column if not exists image_source_url text`,
  },
  {
    label: "recipes.image_license",
    sql: `alter table public.recipes add column if not exists image_license text`,
  },
  {
    label: "recipes.image_credit",
    sql: `alter table public.recipes add column if not exists image_credit text`,
  },
  {
    label: "recipes.image_kind",
    sql: `alter table public.recipes add column if not exists image_kind text not null default 'placeholder'`,
  },
  {
    label: "recipes.equipment default",
    sql: `alter table public.recipes alter column equipment set default '{wajan}'`,
  },
  {
    label: "recipes.published index",
    sql: `create index if not exists recipes_published_idx on public.recipes (is_published)`,
  },
  {
    label: "ingredients name lower index",
    sql: `create index if not exists ingredients_name_lower_idx on public.ingredients (lower(name))`,
  },
  {
    label: "ingredients category index",
    sql: `create index if not exists ingredients_category_idx on public.ingredients (category)`,
  },
  {
    label: "recipe_ingredients ingredient index",
    sql: `create index if not exists recipe_ingredients_ingredient_idx on public.recipe_ingredients (ingredient_id)`,
  },
  {
    label: "favorites unique pair",
    sql: `create unique index if not exists favorites_user_recipe_key on public.favorites (user_id, recipe_id)`,
  },
  {
    // Tamu memakai UUID perangkat, bukan auth.users, jadi FK ke auth.users harus dilepas.
    label: "favorites drop auth.users fk",
    sql: `alter table public.favorites drop constraint if exists favorites_user_id_fkey`,
  },
  {
    label: "recipes.user_id rename",
    sql: `do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='recipes' and column_name='author_id')
     and not exists (select 1 from information_schema.columns where table_schema='public' and table_name='recipes' and column_name='user_id') then
    alter table public.recipes rename column author_id to user_id;
  end if;
end $$`,
  },
  {
    label: "recipes.user_id column",
    sql: `alter table public.recipes add column if not exists user_id uuid`,
  },
  {
    label: "recipes.is_public",
    sql: `alter table public.recipes add column if not exists is_public boolean not null default false`,
  },
  {
    label: "recipes.is_public backfill",
    sql: `update public.recipes set is_public = true where source_type in ('official','dataset')`,
  },
  {
    label: "recipes.source_type normalize",
    sql: `update public.recipes set source_type = 'dataset' where source_type = 'official'`,
  },
  {
    label: "recipes.source_type default",
    sql: `alter table public.recipes alter column source_type set default 'dataset'`,
  },
  {
    label: "recipes.source_type check",
    sql: `alter table public.recipes drop constraint if exists recipes_source_type_check;
alter table public.recipes add constraint recipes_source_type_check check (source_type in ('dataset','ai_saved'))`,
  },
  {
    label: "recipes.ai columns",
    sql: `alter table public.recipes
  add column if not exists ai_payload jsonb,
  add column if not exists prompt_hash text,
  add column if not exists model text,
  add column if not exists tokens_in integer,
  add column if not exists tokens_out integer`,
  },
  {
    label: "recipes.user_id index",
    sql: `create index if not exists recipes_user_id_idx on public.recipes (user_id)`,
  },
  {
    label: "recipes.is_public index",
    sql: `create index if not exists recipes_public_idx on public.recipes (is_public)`,
  },
  {
    label: "profiles table",
    sql: `create table if not exists public.profiles (
  id uuid primary key,
  plan text not null default 'free',
  daily_ai_count integer not null default 0,
  last_ai_reset_at date not null default (now() at time zone 'Asia/Jakarta')::date,
  pro_expires_at timestamptz,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
)`,
  },
  {
    label: "profiles plan check",
    sql: `alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check check (plan in ('free','pro'))`,
  },
  {
    label: "guest_generations table",
    sql: `create table if not exists public.guest_generations (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null unique,
  ip_hash text not null,
  payload jsonb not null,
  consumed boolean not null default false,
  claimed_by uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index if not exists guest_generations_ip_idx on public.guest_generations (ip_hash, created_at)`,
  },
  {
    label: "profiles auth fk",
    sql: `do $$
begin
  if exists (select 1 from information_schema.tables where table_schema='auth' and table_name='users') then
    alter table public.profiles drop constraint if exists profiles_id_fkey;
    alter table public.profiles add constraint profiles_id_fkey foreign key (id) references auth.users(id) on delete cascade;
  end if;
end $$`,
  },
  {
    label: "recipes user_id auth fk",
    sql: `do $$
begin
  if exists (select 1 from information_schema.tables where table_schema='auth' and table_name='users') then
    alter table public.recipes drop constraint if exists recipes_user_id_fkey;
    alter table public.recipes add constraint recipes_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
end $$`,
  },
  {
    label: "handle_new_user function",
    sql: `create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$`,
  },
  {
    label: "on_auth_user_created trigger",
    sql: `do $$
begin
  if exists (select 1 from information_schema.tables where table_schema='auth' and table_name='users') then
    execute 'drop trigger if exists on_auth_user_created on auth.users';
    execute 'create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user()';
  end if;
end $$`,
  },
  {
    label: "recipes RLS",
    sql: `do $do$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='auth' and p.proname='uid') then
    execute $p$alter table public.recipes enable row level security$p$;
    execute $p$drop policy if exists "recipes_public_read" on public.recipes$p$;
    execute $p$drop policy if exists "recipes_read" on public.recipes$p$;
    execute $p$create policy "recipes_read" on public.recipes for select using ((is_published = true and is_public = true) or auth.uid() = user_id)$p$;
    execute $p$drop policy if exists "recipes_insert_own" on public.recipes$p$;
    execute $p$create policy "recipes_insert_own" on public.recipes for insert with check (auth.uid() = user_id and source_type = 'ai_saved' and is_public = false and is_published = false)$p$;
    execute $p$drop policy if exists "recipes_update_own" on public.recipes$p$;
    execute $p$create policy "recipes_update_own" on public.recipes for update using (auth.uid() = user_id and source_type = 'ai_saved') with check (auth.uid() = user_id and source_type = 'ai_saved' and is_public = false and is_published = false)$p$;
    execute $p$drop policy if exists "recipes_delete_own" on public.recipes$p$;
    execute $p$create policy "recipes_delete_own" on public.recipes for delete using (auth.uid() = user_id and source_type = 'ai_saved')$p$;
  end if;
end
$do$`,
  },
  {
    label: "recipe children RLS",
    sql: `do $do$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='auth' and p.proname='uid') then
    execute $p$alter table public.recipe_ingredients enable row level security$p$;
    execute $p$drop policy if exists "recipe_ingredients_public_read" on public.recipe_ingredients$p$;
    execute $p$drop policy if exists "recipe_ingredients_read" on public.recipe_ingredients$p$;
    execute $p$create policy "recipe_ingredients_read" on public.recipe_ingredients for select using (exists (select 1 from public.recipes r where r.id = recipe_id and ((r.is_published = true and r.is_public = true) or r.user_id = auth.uid())))$p$;
    execute $p$alter table public.recipe_steps enable row level security$p$;
    execute $p$drop policy if exists "recipe_steps_public_read" on public.recipe_steps$p$;
    execute $p$drop policy if exists "recipe_steps_read" on public.recipe_steps$p$;
    execute $p$create policy "recipe_steps_read" on public.recipe_steps for select using (exists (select 1 from public.recipes r where r.id = recipe_id and ((r.is_published = true and r.is_public = true) or r.user_id = auth.uid())))$p$;
  end if;
end
$do$`,
  },
  {
    label: "profiles RLS",
    sql: `do $do$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='auth' and p.proname='uid') then
    execute $p$alter table public.profiles enable row level security$p$;
    execute $p$drop policy if exists "profiles_owner_read" on public.profiles$p$;
    execute $p$create policy "profiles_owner_read" on public.profiles for select using (auth.uid() = id)$p$;
    execute $p$drop policy if exists "profiles_owner_update" on public.profiles$p$;
    execute $p$revoke update on public.profiles from anon, authenticated$p$;
  end if;
end
$do$`,
  },
  {
    label: "guest_generations RLS",
    sql: `do $do$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='auth' and p.proname='uid') then
    execute $p$alter table public.guest_generations enable row level security$p$;
  end if;
end
$do$`,
  },
  {
    label: "ingredients and favorites RLS",
    sql: `do $do$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='auth' and p.proname='uid') then
    execute $p$alter table public.ingredients enable row level security$p$;
    execute $p$drop policy if exists "ingredients_public_read" on public.ingredients$p$;
    execute $p$create policy "ingredients_public_read" on public.ingredients for select using (true)$p$;

    execute $p$alter table public.favorites enable row level security$p$;
    execute $p$drop policy if exists "favorites_owner_read" on public.favorites$p$;
    execute $p$create policy "favorites_owner_read" on public.favorites for select using (auth.uid() = user_id)$p$;
    execute $p$drop policy if exists "favorites_owner_write" on public.favorites$p$;
    execute $p$create policy "favorites_owner_write" on public.favorites for insert with check (auth.uid() = user_id)$p$;
    execute $p$drop policy if exists "favorites_owner_delete" on public.favorites$p$;
    execute $p$create policy "favorites_owner_delete" on public.favorites for delete using (auth.uid() = user_id)$p$;
  end if;
end
$do$`,
  },
  {
    label: "recipes invariant constraints",
    sql: `
-- Resep AI tidak boleh publik/terbit; perbaiki baris lama sebelum constraint.
update public.recipes
set is_public = false, is_published = false
where source_type = 'ai_saved' and (is_public = true or is_published = true);

do $do$
begin
  if not exists (select 1 from pg_constraint where conname = 'recipes_source_owner_check') then
    alter table public.recipes add constraint recipes_source_owner_check check (
      (source_type = 'dataset' and user_id is null)
      or (source_type = 'ai_saved' and user_id is not null and is_public = false and is_published = false)
    ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'recipes_calories_check') then
    alter table public.recipes add constraint recipes_calories_check
      check (calories is null or calories >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'recipes_tokens_check') then
    alter table public.recipes add constraint recipes_tokens_check
      check ((tokens_in is null or tokens_in >= 0) and (tokens_out is null or tokens_out >= 0)) not valid;
  end if;
end
$do$;

create index if not exists recipes_public_published_idx
  on public.recipes (is_public, is_published, category);
`,
  },
];

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL belum diatur di .env.local");

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1")
      ? undefined
      : { rejectUnauthorized: false },
    max: 2,
  });

  const client = await pool.connect();
  try {
    await client.query("begin");
    for (const statement of STATEMENTS) {
      await client.query(statement.sql);
      console.log(`ok  ${statement.label}`);
    }
    await client.query("commit");
    console.log("Migrasi selesai.");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
