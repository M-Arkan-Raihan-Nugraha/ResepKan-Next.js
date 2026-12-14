-- ============================================================================
-- ResepKan v2.1 - skema PostgreSQL untuk Supabase
-- Jalankan di Supabase SQL Editor (atau `supabase db push`) sebelum seed.sql.
-- Skema ini identik dengan Drizzle di `src/db/schema.ts`.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. ingredients - kamus bahan
-- ---------------------------------------------------------------------------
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

create index if not exists ingredients_category_idx on public.ingredients (category);

comment on column public.ingredients.is_staple is
  'Bumbu dasar (garam, gula, minyak, air, merica) yang boleh dianggap tersedia saat membuat resep.';

-- ---------------------------------------------------------------------------
-- 2. recipes - satu tabel untuk katalog dataset & resep AI
-- ---------------------------------------------------------------------------
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  description text not null,
  region text not null,
  category text not null,
  difficulty text not null default 'Mudah',
  prep_minutes integer not null default 0 check (prep_minutes >= 0),
  cook_minutes integer not null default 0 check (cook_minutes >= 0),
  servings integer not null default 2 check (servings > 0),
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
  user_id uuid references auth.users (id) on delete cascade,
  ai_payload jsonb,
  prompt_hash text,
  model text,
  tokens_in integer,
  tokens_out integer,
  created_at timestamptz not null default now(),
  constraint recipes_slug_unique unique (slug),
  constraint recipes_source_type_check check (source_type in ('dataset', 'ai_saved')),
  constraint recipes_source_owner_check check (
      (source_type = 'dataset' and user_id is null)
      or (source_type = 'ai_saved' and user_id is not null and is_public = false and is_published = false)
    ),
  constraint recipes_calories_check check (calories is null or calories >= 0),
  constraint recipes_tokens_check check (
    (tokens_in is null or tokens_in >= 0) and (tokens_out is null or tokens_out >= 0)
  )
);

create index if not exists recipes_category_idx on public.recipes (category);
create index if not exists recipes_region_idx on public.recipes (region);
create index if not exists recipes_user_id_idx on public.recipes (user_id);
create index if not exists recipes_public_idx on public.recipes (is_public);
create index if not exists recipes_public_published_idx
  on public.recipes (is_public, is_published, category);

-- ---------------------------------------------------------------------------
-- 3. profiles - kuota & preferensi pengguna
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free',
  daily_ai_count integer not null default 0,
  last_ai_reset_at date not null default (now() at time zone 'Asia/Jakarta')::date,
  pro_expires_at timestamptz,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_plan_check check (plan in ('free', 'pro'))
);

-- ---------------------------------------------------------------------------
-- 4. guest_generations - kuota & hasil generate tamu (1x per device)
-- ---------------------------------------------------------------------------
create table if not exists public.guest_generations (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null unique,
  ip_hash text not null,
  payload jsonb not null,
  consumed boolean not null default false,
  claimed_by uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create index if not exists guest_generations_ip_idx
  on public.guest_generations (ip_hash, created_at);

-- ---------------------------------------------------------------------------
-- 5. recipe_ingredients - relasi resep <-> bahan
-- ---------------------------------------------------------------------------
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

create index if not exists recipe_ingredients_recipe_idx on public.recipe_ingredients (recipe_id);
create index if not exists recipe_ingredients_ingredient_idx on public.recipe_ingredients (ingredient_id);

-- ---------------------------------------------------------------------------
-- 6. recipe_steps - langkah memasak
-- ---------------------------------------------------------------------------
create table if not exists public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  step_number integer not null check (step_number > 0),
  instruction text not null,
  created_at timestamptz not null default now(),
  constraint recipe_steps_recipe_step_unique unique (recipe_id, step_number)
);

create index if not exists recipe_steps_recipe_idx on public.recipe_steps (recipe_id);

-- ---------------------------------------------------------------------------
-- 7. favorites - simpanan resep per pengguna
-- ---------------------------------------------------------------------------
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint favorites_user_recipe_unique unique (user_id, recipe_id)
);

create index if not exists favorites_user_idx on public.favorites (user_id);
create index if not exists favorites_recipe_idx on public.favorites (recipe_id);

-- Favorit tamu memakai UUID perangkat (bukan auth.users), jadi FK lama harus dilepas.
alter table public.favorites drop constraint if exists favorites_user_id_fkey;

-- ---------------------------------------------------------------------------
-- 8. Profil otomatis saat user baru mendaftar
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================================
-- Row Level Security
-- Catatan: ResepKan mengakses data lewat Drizzle (koneksi Postgres langsung).
-- Policy di bawah ini melindungi akses langsung memakai supabase-js/anon key.
-- ============================================================================
alter table public.ingredients enable row level security;
alter table public.recipes enable row level security;
alter table public.profiles enable row level security;
alter table public.guest_generations enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.favorites enable row level security;

-- Bahan publik.
drop policy if exists "ingredients_public_read" on public.ingredients;
create policy "ingredients_public_read" on public.ingredients
  for select using (true);

-- Resep: publik/dataset, atau milik sendiri.
drop policy if exists "recipes_public_read" on public.recipes;
drop policy if exists "recipes_read" on public.recipes;
create policy "recipes_read" on public.recipes
  for select using (
    (is_published = true and is_public = true)
    or auth.uid() = user_id
  );

drop policy if exists "recipes_insert_own" on public.recipes;
create policy "recipes_insert_own" on public.recipes
  for insert with check (
    auth.uid() = user_id
    and source_type = 'ai_saved'
    and is_public = false
    and is_published = false
  );

drop policy if exists "recipes_update_own" on public.recipes;
create policy "recipes_update_own" on public.recipes
  for update using (
    auth.uid() = user_id
    and source_type = 'ai_saved'
  ) with check (
    auth.uid() = user_id
    and source_type = 'ai_saved'
    and is_public = false
    and is_published = false
  );

drop policy if exists "recipes_delete_own" on public.recipes;
create policy "recipes_delete_own" on public.recipes
  for delete using (
    auth.uid() = user_id
    and source_type = 'ai_saved'
  );

-- Profil: hanya pemilik yang boleh membaca. Kuota/plan hanya diubah server.
drop policy if exists "profiles_owner_read" on public.profiles;
create policy "profiles_owner_read" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_owner_update" on public.profiles;
revoke update on public.profiles from anon, authenticated;

-- guest_generations: hanya server (Drizzle/service role). Tanpa policy = deny anon.

-- Bahan & langkah: hanya boleh dibaca jika resepnya terlihat oleh pemanggil.
drop policy if exists "recipe_ingredients_public_read" on public.recipe_ingredients;
drop policy if exists "recipe_ingredients_read" on public.recipe_ingredients;
create policy "recipe_ingredients_read" on public.recipe_ingredients
  for select using (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_id
        and (
          (r.is_published = true and r.is_public = true)
          or r.user_id = auth.uid()
        )
    )
  );

drop policy if exists "recipe_steps_public_read" on public.recipe_steps;
drop policy if exists "recipe_steps_read" on public.recipe_steps;
create policy "recipe_steps_read" on public.recipe_steps
  for select using (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_id
        and (
          (r.is_published = true and r.is_public = true)
          or r.user_id = auth.uid()
        )
    )
  );

-- Favorit milik sendiri.
drop policy if exists "favorites_owner_read" on public.favorites;
create policy "favorites_owner_read" on public.favorites
  for select using (auth.uid() = user_id);

drop policy if exists "favorites_owner_write" on public.favorites;
create policy "favorites_owner_write" on public.favorites
  for insert with check (auth.uid() = user_id);

drop policy if exists "favorites_owner_delete" on public.favorites;
create policy "favorites_owner_delete" on public.favorites
  for delete using (auth.uid() = user_id);
