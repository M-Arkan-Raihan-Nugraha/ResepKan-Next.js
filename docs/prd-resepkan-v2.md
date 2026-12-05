# Product Requirements Document (PRD) — ResepKan v2.1

**Versi:** 2.1 (Generate-on-Demand, Guest-First, Free Tier)
**Status:** Fase 1 (backend) & Fase 2 (UI generate/koleksi/Cooking Mode) implemented; provider AI masih `mock` sampai API key Groq/Gemini diisi.
**Target Platform:** Progressive Web App (PWA), *mobile-first*
**Stack Utama:** Next.js (App Router), Supabase (PostgreSQL, Auth), Vercel, Groq / Gemini API

---

## 1. Ringkasan Produk & Visi

**ResepKan v2** adalah PWA *mobile-first* yang membantu pengguna menemukan ide masakan cepat dari bahan yang tersedia di rumah melalui **pemilihan bahan sekali ketuk**, **generasi resep berbasis AI on-demand**, **penyimpanan resep ke database**, **Cooking Mode**, dan **kuota Freemium**.

Fokus v2 bukan lagi mengolah dataset besar, tetapi:

> **Pilih bahan → AI menyusun resep → simpan sekali → masak berulang.**

---

## 2. Keputusan Final (Hasil Diskusi)

| Area | Keputusan |
| --- | --- |
| **Data model** | **Satu tabel `recipes`** — tidak dipisah ke `user_recipes` |
| **Penanda resep** | `user_id` (nullable), `source_type` (`'dataset' \| 'ai_saved'`), `is_public` (default `false`) |
| **Resep dataset** | `user_id = NULL`, `source_type = 'dataset'`, `is_public = true`, `is_published = true` |
| **Resep AI** | `user_id = <pemilik>`, `source_type = 'ai_saved'`, `is_public = false`, `is_published = false` |
| **Auth** | Tamu boleh **generate 1x**; login wajib untuk menyimpan atau generate ke-2 |
| **Metode login** | Google OAuth + email magic link (email/password tetap ada) |
| **Provider AI** | **Groq `openai/gpt-oss-20b`** sebagai primary, **Gemini `gemini-3.5-flash-lite`** sebagai fallback |
| **Kuota Free** | **3 generate/hari**, reset berdasarkan `Asia/Jakarta` |
| **Pro** | **Coming soon** — tampilkan waitlist, tidak ada pembayaran palsu |
| **Penyimpanan bahan/langkah** | Tetap relasional (`recipe_ingredients`, `recipe_steps`) + `ai_payload` untuk audit |
| **Kategori & kesulitan AI** | Ditambahkan ke output JSON AI (bukan ditebak dari judul) |

---

## 3. Perubahan Inti dari v1 ke v2

1. **Menghilangkan ketergantungan pada pipeline dataset eksternal** untuk konten baru. Dataset lama tetap dipakai sebagai katalog publik, fallback, dan inspirasi.
2. **Generate-on-Demand + Save-to-DB:** AI menghasilkan JSON terstruktur; user menyimpan ke Supabase; Cooking Mode membaca dari DB tanpa memanggil AI lagi.
3. **Guest-first funnel:** pengunjung bisa mencoba 1x tanpa login, lalu diarahkan login saat mau menyimpan atau generate lagi.
4. **Freemium quota:** Free 3x/hari; Pro disiapkan sebagai *coming soon*.
5. **Satu skema resep:** katalog dataset dan resep AI memakai tabel `recipes` yang sama, dibedakan oleh `source_type`, `user_id`, dan `is_public`.

---

## 4. Target Pengguna & Value Proposition

### Target Pengguna

- **Pengguna rumahan & anak kos:** bahan terbatas, ingin keputusan masak cepat tanpa mengetik prompt panjang.
- **Pengguna aktif:** memasak rutin, ingin koleksi resep pribadi dan Cooking Mode yang nyaman.

### Value Proposition

1. **Zero Prompting di Dapur:** pilih bahan lewat tap + toggle bumbu dasar.
2. **Simpan Sekali, Pakai Berulang:** resep AI disimpan ke Supabase, bisa dibuka tanpa memanggil AI lagi.
3. **Cooking Mode Mobile-First:** langkah demi langkah, checklist bahan, navigasi sentuh.
4. **Kontrol Kuota:** Free 3x/hari; Pro disiapkan untuk kebutuhan lebih besar.

---

## 5. Cakupan Fitur MVP v2

### 5.1 Pemilihan Bahan & Preferensi

- Katalog bahan memakai tabel `ingredients` yang sudah ada (±2.908 bahan kanonik + 625 alias).
- Kategori: Protein, Sayur, Karbohidrat, Bumbu Dasar, Buah, Santan & Olahan, Lainnya.
- Toggle **Bumbu Dasar Tersedia** (`is_staple = true`).
- Preferensi opsional (enum, bukan teks bebas):
  - `spice`: `mild | medium | hot`
  - `max_minutes`: `15 | 30 | 60`
  - `style`: `hemat | protein | bebas`
- Batas pemilihan: maksimal 20 bahan per generate.

### 5.2 Generasi Resep via AI

- Endpoint `POST /api/generate-recipe`.
- Output **JSON ketat** (lihat §8), divalidasi di server sebelum dikirim ke klien.
- Provider:
  - Primary: **Groq `openai/gpt-oss-20b`** dengan *strict JSON Schema*.
  - Fallback: **Gemini `gemini-3.5-flash-lite`** dengan `response_mime_type: application/json`.
- Timeout 20–25 detik; retry 1x; jika tetap gagal → `502 AI_FAILED`.
- Hasil generation dicatat di `recipes.ai_payload` (saat disimpan) atau tabel audit `ai_generations` (opsional).

### 5.3 Guest-First Flow (1x Generate)

- Guest (belum login) boleh **1x generate seumur device**.
- Kuota guest disimpan server-side di tabel `guest_generations` (bukan cookie saja).
- Batas tambahan per IP: **5 generate/hari** untuk mencegah hapus cookie.
- Setelah generate pertama:
  - Tombol **Simpan** → modal login.
  - Tombol **Generate lagi** → modal login (`401 LOGIN_REQUIRED`).
- Hasil guest disimpan sementara di `guest_generations` (24 jam) agar bisa diklaim setelah login.

### 5.4 Simpan Resep & Koleksi

- `POST /api/recipes/save` dengan `{ generationId }` (guest) atau `{ recipe }` (user login).
- Wajib login.
- Server memverifikasi generation milik device/user, lalu insert ke `recipes`:
  - `source_type = 'ai_saved'`
  - `user_id = viewer.id`
  - `is_public = false`
  - `is_published = false`
- Halaman `/koleksi` menampilkan resep milik user (`where user_id = viewer.id`).
- Resep AI **tidak boleh muncul** di `/jelajah`, pencarian, beranda, atau filter publik.

### 5.5 Cooking Mode

- Route `/koleksi/[slug]/masak`.
- Fitur:
  - Satu langkah per layar, navigasi Sebelumnya/Berikutnya.
  - Checklist bahan (centang bahan yang sudah disiapkan).
  - Timer opsional per langkah.
  - Screen Wake Lock saat memasak.
  - Tombol selesai → tandai resep sudah dimasak (opsional).
- Data dibaca dari `recipe_ingredients` + `recipe_steps` (relasional), bukan memanggil AI.

### 5.6 Kuota Harian & Pro

- **Free:** 3 generate/hari.
- **Pro:** 30 generate/hari (belum diaktifkan).
- Reset harian memakai zona waktu `Asia/Jakarta`.
- Saat kuota habis:
  - `429 QUOTA_EXCEEDED` dengan `remaining`, `resetAt`, `plan`.
  - Modal menampilkan "Kuota harian habis" + tombol **"Pro segera hadir — daftar waitlist"**.
- **Tidak ada** simulasi pembayaran di produksi. Jika perlu demo, gunakan flag server `DEMO_MODE` dan allowlist email, bukan tombol publik.

### 5.7 PWA & Offline

- Manifest, ikon, app shell, dan halaman `/offline` tetap dipakai.
- Service worker **tidak boleh** meng-cache:
  - `/api/*`
  - `/koleksi/*`
  - `/profil`
  - `/resep/*` milik user (private)
- Cache hanya aset statis + halaman publik.
- Hapus cache saat logout; naikkan `CACHE_VERSION` setiap deploy.

---

## 6. Arsitektur Teknis & Alur Data

### 6.1 Modul Utama

```text
src/
  app/
    generate/page.tsx              pilih bahan + preferensi
    koleksi/page.tsx               daftar resep AI milik user
    koleksi/[slug]/masak/page.tsx  Cooking Mode
    api/generate-recipe/route.ts   generate + kuota
    api/recipes/save/route.ts      simpan generation
    api/recipes/mine/route.ts      koleksi user
  lib/
    ai/provider.ts                 Groq + Gemini fallback
    ai/schema.ts                   JSON Schema + Zod validation
    ai/prompt.ts                   prompt builder
    ai/guard.ts                    ingredient adherence + safety
    quota.ts                       kuota atomik
```

### 6.2 Alur Guest

```text
Guest pilih bahan
  → POST /api/generate-recipe (tanpa auth)
  → cek guest_generations (device_id unik) + IP harian
  → panggil AI
  → validasi JSON + adherence
  → simpan ke guest_generations
  → return { generationId, recipe, loginRequiredForNext: true }

Guest klik Simpan
  → modal login (Google / email magic link)
  → setelah login: POST /api/recipes/save { generationId }
  → server klaim guest_generations → insert recipes
```

### 6.3 Alur User Login

```text
User pilih bahan
  → POST /api/generate-recipe (auth)
  → cek profiles (3x/hari, atomic)
  → panggil AI (Groq → fallback Gemini)
  → validasi JSON + adherence
  → return { recipe, generationId, remaining }

User klik Simpan
  → POST /api/recipes/save { generationId }
  → insert recipes (source_type='ai_saved', is_public=false)
  → redirect /koleksi
```

### 6.4 Kontrak API

| Endpoint | Auth | Request | Response sukses | Error |
| --- | --- | --- | --- | --- |
| `POST /api/generate-recipe` | optional | `{ ingredientIds, includeStaples, preferences }` | `{ recipe, generationId, remaining, loginRequiredForNext }` | `401 LOGIN_REQUIRED`, `429 QUOTA_EXCEEDED`, `422 INVALID_AI_OUTPUT`, `502 AI_FAILED` |
| `POST /api/recipes/save` | wajib | `{ generationId }` (guest) atau `{ recipe }` (login) | `{ id, slug }` | `401`, `404 GENERATION_NOT_FOUND`, `409 ALREADY_SAVED` |
| `GET /api/recipes/mine` | wajib | — | `{ data: RecipeSummary[] }` | `401` |
| `GET /api/recipes/[slug]` | optional | — | `RecipeDetail` | `404` (kecuali pemilik) |

Format error konsisten:

```json
{ "error": { "code": "QUOTA_EXCEEDED", "message": "...", "remaining": 0, "resetAt": "2026-11-29T00:00:00+07:00" } }
```

---

## 7. Skema Database

### 7.1 `recipes` — Satu Tabel untuk Semua

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | `uuid` PK | `gen_random_uuid()` |
| `slug` | `text` unique not null | Dataset: slug lama; AI: `slugify(title)-<shortid>` |
| `title` | `text` not null | Dari AI |
| `description` | `text` not null | Dari AI `summary`; fallback teks umum |
| `region` | `text` not null | AI: `'Nusantara'` |
| `category` | `text` not null | Dari AI (enum) |
| `difficulty` | `text` not null | Dari AI (enum) |
| `prep_minutes` | `int` not null default 0 | AI: 0 |
| `cook_minutes` | `int` not null | AI: `cook_time_minutes` |
| `servings` | `int` not null default 2 | Dari AI |
| `calories` | `int` null | Belum diisi AI |
| `image_url` | `text` null | AI: null → placeholder |
| `equipment` | `text[]` not null default `'{wajan}'` | Default |
| `source_type` | `text` not null default `'dataset'` | `'dataset' \| 'ai_saved'` |
| `source_name` | `text` null | Dataset: nama sumber |
| `source_url` | `text` null | Dataset: URL sumber |
| `is_public` | `boolean` not null default false | Dataset: true; AI: false |
| `is_published` | `boolean` not null default true | **Legacy**; AI wajib false |
| `user_id` | `uuid` null | Dataset: null; AI: pemilik |
| `ai_payload` | `jsonb` null | JSON mentah AI untuk audit |
| `prompt_hash` | `text` null | Hash bahan + preferensi |
| `model` | `text` null | Model AI yang dipakai |
| `tokens_in` | `int` null | Audit biaya |
| `tokens_out` | `int` null | Audit biaya |
| `created_at` | `timestamptz` not null default now() | — |

**Aturan konsistensi:**

```text
dataset  : user_id NULL, source_type 'dataset',  is_public true,  is_published true
ai_saved : user_id NOT NULL, source_type 'ai_saved', is_public false, is_published false
```

**Peringatan:** semua query publik yang ada memfilter `is_published = true`. Karena itu resep AI **wajib** `is_published = false`, dan query pemilik **wajib** memakai `user_id`, bukan `is_published`.

### 7.2 `profiles`

```sql
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free','pro')),
  daily_ai_count int not null default 0,
  last_ai_reset_at date not null default (now() at time zone 'Asia/Jakarta')::date,
  pro_expires_at timestamptz,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Trigger pembuatan profil:

```sql
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
```

### 7.3 `guest_generations`

```sql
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
```

### 7.4 Tabel Anak (Tetap Relasional)

- `recipe_ingredients`: `recipe_id`, `ingredient_id`, `amount`, `unit`, `is_optional`, `note`.
- `recipe_steps`: `recipe_id`, `step_number`, `instruction`.

Saat menyimpan resep AI:

1. Normalisasi nama bahan AI ke `ingredients.id` lewat kamus/alias.
2. Insert `recipes`.
3. Insert `recipe_ingredients` + `recipe_steps`.
4. Simpan JSON mentah di `recipes.ai_payload`.

### 7.5 RLS

```sql
alter table public.recipes enable row level security;

drop policy if exists "recipes_public_read" on public.recipes;
create policy "recipes_read" on public.recipes
for select using (
  is_public = true
  or source_type = 'dataset'
  or auth.uid() = user_id
);

drop policy if exists "recipes_insert_own" on public.recipes;
create policy "recipes_insert_own" on public.recipes
for insert with check (
  auth.uid() = user_id
  and source_type = 'ai_saved'
);

drop policy if exists "recipes_update_own" on public.recipes;
create policy "recipes_update_own" on public.recipes
for update using (
  auth.uid() = user_id and source_type = 'ai_saved'
) with check (
  auth.uid() = user_id and source_type = 'ai_saved'
);

drop policy if exists "recipes_delete_own" on public.recipes;
create policy "recipes_delete_own" on public.recipes
for delete using (
  auth.uid() = user_id and source_type = 'ai_saved'
);
```

**Catatan penting:** `src/db/index.ts` memakai Drizzle + `DATABASE_URL` langsung, sehingga **melewati RLS**. RLS hanya melindungi akses via `supabase-js`. Aplikasi tetap wajib menambahkan `where user_id = viewer.id` pada setiap query resep AI.

### 7.6 Urutan Migrasi

1. Rename `author_id` → `user_id` (jika ada).
2. Tambah `is_public boolean not null default false`.
3. Backfill: `update recipes set is_public = true where source_type in ('official','dataset')`.
4. Normalisasi: `update recipes set source_type = 'dataset' where source_type = 'official'`.
5. Ubah default `source_type` menjadi `'dataset'`.
6. Tambah kolom audit AI: `ai_payload`, `prompt_hash`, `model`, `tokens_in`, `tokens_out`.
7. Buat `profiles`, `guest_generations`, index, trigger.
8. Terapkan RLS.
9. Ubah kode: `sourceType: "official"` → `"dataset"` di `prepare-kaggle.py`, `import-kaggle.ts`, `store.ts`, `schema.ts`, `migrate.ts`.

**Jangan lupa:** `data/processed/kaggle-recipes.json` juga berisi `"sourceType": "official"`. Ubah di pipeline atau map saat import.

---

## 8. Kontrak JSON Output AI

```json
{
  "title": "Tumis Telur Tahu Bawang Putih",
  "summary": "Masakan rumahan cepat dan gurih dengan bahan sederhana.",
  "cook_time_minutes": 15,
  "servings": 2,
  "category": "Lauk Pendamping",
  "difficulty": "Mudah",
  "ingredients": [
    { "name": "telur ayam", "amount": "2 butir", "is_staple": false },
    { "name": "tahu putih", "amount": "4 buah", "is_staple": false },
    { "name": "bawang putih", "amount": "3 siung", "is_staple": true },
    { "name": "minyak goreng", "amount": "2 sdm", "is_staple": true },
    { "name": "garam", "amount": "1/2 sdt", "is_staple": true }
  ],
  "steps": [
    { "step": 1, "instruction": "Potong dadu tahu putih, lalu iris tipis bawang putih." },
    { "step": 2, "instruction": "Panaskan minyak goreng, tumis bawang putih hingga harum." },
    { "step": 3, "instruction": "Masukkan tahu dan telur, aduk rata, lalu bumbui garam hingga matang." }
  ],
  "cooking_tip": "Gunakan api sedang agar tahu tidak mudah hancur saat diaduk."
}
```

### Aturan Validasi Server

1. Semua field wajib; `additionalProperties: false`.
2. `title` 3–80 karakter; `summary` 20–240 karakter.
3. `cook_time_minutes` 5–180; `servings` 1–8.
4. `category` ∈ `{Makanan Utama, Lauk Pendamping, Berkuah, Camilan, Hidangan Manis}`.
5. `difficulty` ∈ `{Mudah, Sedang, Sulit}`.
6. `ingredients` 3–15; `steps` 3–12; `step` berurutan.
7. **Setiap bahan non-staple wajib ada di `ingredientIds` yang dipilih.**
8. Bahan staple hanya boleh dari `ingredients.is_staple = true`.
9. Normalisasi nama bahan ke `ingredients.id`; simpan `raw_name` di `ai_payload`.
10. Tolak URL/HTML, bahasa non-Indonesia, dan instruksi tidak aman.
11. Jika gagal: retry 1x dengan prompt perbaikan; jika tetap gagal → refund kuota + `422`/`502`.

---

## 9. Kuota & Anti-Abuse

### 9.1 Kuota Login (Atomic)

```sql
update public.profiles p
set daily_ai_count = case
      when p.last_ai_reset_at < (now() at time zone 'Asia/Jakarta')::date then 1
      else p.daily_ai_count + 1
    end,
    last_ai_reset_at = (now() at time zone 'Asia/Jakarta')::date
where p.id = $1
  and (
    p.last_ai_reset_at < (now() at time zone 'Asia/Jakarta')::date
    or p.daily_ai_count < 3
  )
returning p.daily_ai_count, p.last_ai_reset_at;
```

- `0 rows` → `429 QUOTA_EXCEEDED`.
- Increment dilakukan **sebelum** panggilan AI.
- Jika AI gagal, refund (decrement) dengan `generation_id` agar idempoten.

### 9.2 Kuota Guest

- `guest_generations.device_id` unik → **1x seumur device**.
- `ip_hash` + `created_at` → maksimal **5/hari per IP**.
- Jika device sudah pernah generate → `401 LOGIN_REQUIRED`.
- Jika IP melebihi batas → `429 QUOTA_EXCEEDED`.

### 9.3 Batas Global & Biaya

- Cap global harian (mis. 90 generate/hari) sebagai kill switch.
- Rate limit per IP/user (mis. 10/menit).
- Cache hasil berdasarkan `prompt_hash` untuk menghemat token.
- Pantau `tokens_in`/`tokens_out` dan biaya harian.

---

## 10. Provider AI

### 10.1 Groq (Primary)

- Endpoint: `POST https://api.groq.com/openai/v1/chat/completions`
- Model: `openai/gpt-oss-20b` (strict JSON Schema) atau `openai/gpt-oss-120b`.
- **Jangan** memakai `llama-3.3-70b-versatile` / `llama-3.1-8b-instant` — keduanya sudah enterprise-only di free plan.
- `response_format: { type: "json_schema", json_schema: { name: "recipe", strict: true, schema: {...} } }`
- `max_tokens: 1200`, `temperature: 0.5`, timeout 20s.
- Free tier: 30 RPM, 1.000 request/hari, 8.000 token/menit, **200.000 token/hari**.
- Estimasi 1 generasi ±1.900 token → **±105 generasi/hari**. Cukup untuk demo, tidak cukup untuk publik.

### 10.2 Gemini (Fallback)

- Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent`
- `generationConfig: { responseMimeType: "application/json", responseJsonSchema: {...}, maxOutputTokens: 1200, temperature: 0.5 }`
- Free tier tersedia, tetapi **data free tier dipakai untuk meningkatkan produk Google**. Tambahkan disclaimer/consent atau gunakan paid tier untuk produksi.

### 10.3 Environment

```env
AI_PROVIDER=groq
GROQ_API_KEY=...
GEMINI_API_KEY=...
AI_MODEL=openai/gpt-oss-20b
AI_FALLBACK_MODEL=gemini-3.5-flash-lite
AI_TIMEOUT_MS=20000
AI_MAX_OUTPUT_TOKENS=1200
```

### 10.4 Prompt System (Ringkas)

```text
Kamu adalah koki Indonesia berpengalaman.
Buat satu resep dari bahan yang diberikan.
Aturan:
- Jangan menambah bahan non-staple di luar daftar.
- Boleh memakai bumbu dasar yang tersedia.
- Takaran realistis untuk jumlah porsi.
- Langkah jelas, aman, dan berurutan.
- Bahasa Indonesia.
- Output hanya JSON sesuai skema.
```

---

## 11. UI/UX & State

### Route

| Route | Fungsi |
| --- | --- |
| `/generate` | Pilih bahan, toggle staples, preferensi, tombol Generate |
| `/koleksi` | Daftar resep AI milik user |
| `/koleksi/[slug]/masak` | Cooking Mode |
| `/masuk` | Google OAuth + magic link + email/password |
| `/upgrade` | Halaman "Pro segera hadir" + waitlist |

### State Wajib

- **Loading:** skeleton + teks "Menyusun resep…" + tombol batal.
- **Guest limit:** modal login setelah generate pertama.
- **Quota habis:** modal 429 + `resetAt` + tombol waitlist Pro.
- **AI gagal:** pesan ramah + tombol coba lagi + fallback katalog.
- **Offline:** halaman `/offline` + resep tersimpan tetap bisa dibuka.
- **Empty state:** koleksi kosong → CTA ke `/generate`.

---

## 12. Non-Goals (Di Luar Cakupan v2.1)

- Pembayaran nyata / integrasi Midtrans/Xendit (Pro masih *coming soon*).
- Resep publik/share sosial/komentar.
- Moderasi resep manual.
- Generate gambar hidangan.
- Analisis gizi mendalam / klaim medis.
- Multi-bahasa.
- Scraping situs resep eksternal.

---

## 13. Kriteria Keberhasilan

1. Guest bisa generate 1x tanpa login.
2. Guest diarahkan login saat menyimpan atau generate ke-2.
3. User login bisa generate 3x/hari; generate ke-4 → `429`.
4. Resep bisa disimpan, dibuka kembali, dan dimasak tanpa memanggil AI.
5. Resep AI **tidak muncul** di `/jelajah`, pencarian, atau beranda.
6. Pemilik bisa membuka resep AI-nya dari `/koleksi` dan Cooking Mode.
7. Tidak ada kebocoran resep privat lewat service worker.
8. p95 latency generate < 10 detik (Groq).
9. `npm run typecheck`, `npm run lint`, `npm run build` lulus.
10. Demo berjalan tanpa bergantung pada data mentah eksternal.

---

## 14. Rencana Eksekusi (5–7 Hari)

| Hari | Fokus |
| --- | --- |
| 1 | Migrasi `recipes` + `profiles` + `guest_generations` + RLS + update query `is_public`/`user_id` |
| 2 | `src/lib/ai/provider.ts` (Groq + fallback Gemini), JSON schema, prompt, mock fixture |
| 3 | `POST /api/generate-recipe` + kuota guest/login + validasi adherence |
| 4 | Simpan resep + `/koleksi` + Cooking Mode |
| 5 | Auth modal (Google/email), upgrade waitlist, error/loading states |
| 6 | Typecheck/build, uji 20 kombinasi bahan, seed demo, fallback katalog |
| 7 | Buffer + latihan demo |

---

## 15. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Resep AI bocor ke katalog | Privasi & kualitas katalog rusak | `is_published=false`, `is_public=false`, query publik filter keduanya |
| Kuota race condition | User bisa generate melebihi batas | Update atomik + `returning` |
| AI mengarang bahan | Janji "bahan yang ada" gagal | Validasi adherence + retry + refund |
| Timeout Vercel | Request mati, kuota terpotong | Timeout 20s, retry, refund, fallback |
| Groq kena rate limit | Generate gagal saat demo | Fallback Gemini + cache + cap global |
| Data free tier Gemini | Privasi | Disclaimer/consent atau paid tier |
| Service worker cache privat | Kebocoran data | Exclude `/koleksi`, `/profil`, `/api/*` |
| Drizzle bypass RLS | Akses lintas user | `where user_id` wajib di setiap query |
| `is_public` lupa di-backfill | Halaman publik kosong | Backfill dataset ke `true` sebelum deploy |
| `source_type` masih `'official'` | Query/RLS tidak konsisten | Migrasi ke `'dataset'` di DB + pipeline |

---

## 16. Default yang Dipakai (Bisa Diubah Nanti)

1. **Bahan/langkah relasional** + `ai_payload` untuk audit.
2. **Guest generation** disimpan di `guest_generations`.
3. **Kategori & kesulitan** diambil dari output AI.
4. **Google OAuth opsional**; email magic link tetap jadi fallback.
5. **Pro waitlist** tanpa pembayaran.
6. **Groq primary**, **Gemini fallback**.

---

## 17. Lampiran: Perubahan Kode yang Diperlukan

- `src/db/schema.ts`: tambah `isPublic`, `userId`, `aiPayload`, `promptHash`, `model`, `tokensIn`, `tokensOut`; ubah default `sourceType` → `'dataset'`.
- `src/lib/types.ts`: tambah `isPublic`, `userId`, `sourceType` di `RecipeSummary`.
- `src/lib/data/store.ts`:
  - query publik: `isPublished = true AND isPublic = true`;
  - `getRecipeBySlug(slug, viewerId?)`: izinkan pemilik;
  - `getFavorites`: izinkan resep milik user;
  - `getRecipesBySlugs`: izinkan resep milik user;
  - tambah `listUserRecipes(userId)`.
- `scripts/prepare-kaggle.py`: `"sourceType": "dataset"`.
- `scripts/import-kaggle.ts`: default `"dataset"`.
- `scripts/migrate.ts`: migrasi kolom baru.
- `public/sw.js`: exclude halaman privat + bump cache version.
- `src/app/api/generate-recipe/route.ts`: endpoint baru.
- `src/app/api/recipes/save/route.ts`: endpoint baru.
- `src/app/koleksi/page.tsx`, `src/app/koleksi/[slug]/masak/page.tsx`: halaman baru.
- `src/components/auth-modal.tsx`, `src/components/upgrade-modal.tsx`: komponen baru.
