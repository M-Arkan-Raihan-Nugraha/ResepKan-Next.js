# ResepKan

PWA resep masakan Indonesia yang **mobile-first** dan nyaman di desktop. ResepKan membantu pengguna memilih bahan yang sudah ada di dapur, lalu **menyusun resep baru dengan AI** lengkap dengan takaran porsi dan langkah memasak. Katalog resep Nusantara tetap bisa dijelajahi di `/explore`.

Menggunakan **Next.js (App Router) + TypeScript + Tailwind CSS + PostgreSQL (Drizzle ORM) + Supabase (Auth & Postgres)**, siap deploy ke **Vercel**.

**Demo langsung:** [resepkan.arkandev.my.id](https://resepkan.arkandev.my.id)

---

## Fitur utama

| Area | Detail |
| --- | --- |
| Generator resep AI | Pilih bahan yang tersedia + preferensi (tingkat pedas, waktu masak, serta Preferensi Tambahan: jumlah porsi, jenis hidangan, tingkat kesulitan, alat masak, dan cita rasa), lalu AI menyusun resep lengkap. Provider: Groq (`openai/gpt-oss-20b`), Gemini fallback (`gemini-flash-lite-latest`), atau `mock`. |
| Katalog resep | Katalog resep Nusantara terkurasi dari dataset Kaggle yang bisa dijelajahi di `/explore`. |
| Pencarian & filter | Berdasarkan kata kunci, kategori, daerah, tingkat kesulitan, waktu maksimal, peralatan, dan tingkat pedas. |
| Koleksi & Cooking Mode | Resep AI yang disimpan bisa dibuka di Cooking Mode: checklist bahan dengan skala porsi dinamis, langkah berurutan, timer per langkah/resep, dan wake lock. |
| Kuota | Tamu 1x generate per perangkat; user login 3x/hari; akun uji coba dapat diatur tanpa batas via `UNLIMITED_QUOTA_EMAILS`. |
| Auth | Supabase Auth: email/password, magic link, Google OAuth, dan lupa kata sandi. |
| PWA | `manifest.webmanifest`, service worker (`public/sw.js`) dengan cache halaman resep/koleksi yang pernah dibuka untuk mode offline, halaman offline, ikon PWA di `public/icons/`, dan tombol pasang aplikasi. |
| API | `/api/recipes`, `/api/recipes/[slug]`, `/api/ingredients`, `/api/generate-recipe`, `/api/recipes/save`, `/api/recipes/mine`, `/api/favorites`, `/api/health`. |
| Seed | Auto-seed idempotent saat aplikasi pertama kali membaca data + skrip SQL untuk Supabase. |

---

## Struktur folder

```text
.
├── scripts/
│   └── migrate.ts                     # migrasi skema idempotent
├── public/
│   ├── brand/logo.png                 # logo aplikasi
│   ├── icons/                         # ikon PWA (192, 512, maskable, apple-touch-icon)
│   └── sw.js                          # service worker (offline shell)
├── supabase/
│   ├── schema.sql                     # DDL tabel + RLS + index
│   └── seed.sql                       # seed contoh resep & bahan
├── src/
│   ├── app/
│   │   ├── actions/auth.ts            # server actions Supabase Auth
│   │   ├── api/...                    # route handlers (REST + AI)
│   │   ├── auth/callback/page.tsx     # callback magic link / auth code
│   │   ├── collections/page.tsx       # koleksi resep AI
│   │   ├── collections/[slug]/cook/page.tsx # Cooking Mode
│   │   ├── explore/page.tsx           # jelajah katalog resep
│   │   ├── favorites/page.tsx         # resep favorit
│   │   ├── generate/page.tsx          # generator resep AI
│   │   ├── home/page.tsx              # beranda aplikasi
│   │   ├── login/page.tsx             # halaman masuk / daftar
│   │   ├── reset-password/page.tsx    # atur ulang kata sandi
│   │   ├── offline/page.tsx           # halaman fallback offline
│   │   ├── profile/page.tsx           # profil & ringkasan dapur
│   │   ├── recipes/[slug]/page.tsx    # detail resep + JSON-LD schema.org/Recipe
│   │   ├── globals.css                # design token Tailwind v4
│   │   ├── layout.tsx                 # shell + metadata + PWA
│   │   ├── manifest.ts                # manifest PWA (MetadataRoute)
│   │   └── page.tsx                   # landing page
│   ├── components/                    # komponen UI (navbar, generator, cooking mode, dll.)
│   ├── db/
│   │   ├── index.ts                   # koneksi Drizzle (node-postgres Pool)
│   │   └── schema.ts                  # 7 tabel + index
│   ├── lib/
│   │   ├── ai/                        # prompt, provider (Groq/Gemini), skema validasi AI
│   │   ├── data/
│   │   │   ├── seed-data.ts           # data contoh lokal (bahan + resep)
│   │   │   └── store.ts               # query Drizzle + auto-seed
│   │   ├── supabase/                  # client, server, admin, config, middleware
│   │   ├── constants.ts               # kategori, daerah, bumbu, storage key
│   │   ├── format.ts                  # formatter id-ID, skala porsi, ekstrak durasi
│   │   ├── matching.ts                # pencocokan bahan
│   │   ├── pantry-client.ts           # dapur pengguna (localStorage)
│   │   ├── quota.ts                   # kuota harian & akun unlimited
│   │   ├── rate-limit.ts              # rate limiter API
│   │   ├── session.ts                 # identitas viewer (Supabase / device)
│   │   └── types.ts                   # tipe domain bersama
│   ├── tests/                         # unit tests (Vitest)
│   └── proxy.ts                       # cookie viewer + refresh sesi Supabase (Next 16)
├── docs/
│   └── prd-resepkan-v2.md             # dokumen PRD v2
├── .env.example
└── package.json
```

---

## Skema database

Tujuh tabel utama (lihat `src/db/schema.ts` dan `supabase/schema.sql`):

1. **`ingredients`** - kamus bahan (`slug`, `name`, `category`, `unit`, `is_staple`).
2. **`recipes`** - katalog + resep AI. Kolom pembeda: `source_type` (`dataset`/`ai_saved`), `user_id` (nullable), `is_public`, `is_published`, plus `ai_payload`, `prompt_hash`, `model`, token usage.
3. **`recipe_ingredients`** - relasi resep-bahan (`amount`, `unit`, `is_optional`, `note`), unik per (resep, bahan).
4. **`recipe_steps`** - langkah memasak berurutan, unik per (resep, `step_number`).
5. **`favorites`** - favorit pengguna, unik per (`user_id`, `recipe_id`).
6. **`profiles`** - plan, kuota AI harian (`daily_ai_count`, `last_ai_reset_at`), preferensi.
7. **`guest_generations`** - hasil generate tamu sebelum login, diklaim lewat `generationId`.

Resep AI disimpan dengan `is_published=false` dan `is_public=false`, sehingga tidak bocor ke `/explore` atau API publik.

---

## Menjalankan secara lokal

```bash
# 1. Install dependency
npm install

# 2. Siapkan environment
cp .env.example .env.local
#    Isi DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
#    SUPABASE_SERVICE_ROLE_KEY, serta GROQ_API_KEY / GEMINI_API_KEY.

# 3. Terapkan skema + migrasi (idempotent, aman diulang)
npm run db:migrate
#    Alternatif: jalankan supabase/schema.sql di SQL Editor Supabase

# 4. Jalankan development server
npm run dev
```

Bila tabel `recipes` masih kosong, `ensureSeeded()` mengisi data contoh dari `src/lib/data/seed-data.ts` secara otomatis.

---

## Environment variables

| Variable | Cakupan | Fungsi |
| --- | --- | --- |
| `DATABASE_URL` | server | Postgres (pakai connection pooler Supabase port `6543` untuk Vercel) |
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | Endpoint project Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client + server | Publishable / anon key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | Service role key untuk operasi server/admin |
| `NEXT_PUBLIC_SITE_URL` | client + server | URL publik aplikasi (mis. `https://resepkan.vercel.app`) |
| `UNLIMITED_QUOTA_EMAILS` | server | Daftar email tanpa batas kuota generate (opsional, dipisahkan koma) |
| `AI_PROVIDER` | server | `groq`, `gemini`, atau `mock` |
| `GROQ_API_KEY` | server only | API key Groq untuk generator resep |
| `GEMINI_API_KEY` | server only | API key Gemini fallback |
| `AI_MODEL` | server | Model Groq (default `openai/gpt-oss-20b`) |
| `AI_FALLBACK_MODEL` | server | Model Gemini fallback (default `gemini-flash-lite-latest`) |
| `AI_TIMEOUT_MS` | server | Timeout request AI dalam ms (default `20000`) |
| `AI_MAX_OUTPUT_TOKENS` | server | Batas token output AI (default `4096`) |
| `AI_GLOBAL_DAILY_CAP` | server | Batas total generate AI per hari semua pengguna (default `90`, `0` = nonaktif) |
| `GENERATION_SIGNING_SECRET` | server only | Rahasia penanda tangan token hasil generate (opsional; fallback ke service role key) |
| `ERROR_WEBHOOK_URL` | server | Webhook notifikasi error server, mis. Discord/Slack (opsional) |

---

## Deploy ke Vercel

1. Push repo ke GitHub, lalu **Import Project** di Vercel.
2. Tambahkan seluruh environment variables di atas (Production + Preview).
3. Build command: `npm run build` (otomatis terdeteksi).
4. Set `NEXT_PUBLIC_SITE_URL` ke domain Vercel, lalu tambahkan domain tersebut ke **Supabase -> Authentication -> URL Configuration** (Site URL + Redirect URLs).
5. Pastikan **Confirm email** di Supabase Auth diatur sesuai kebutuhan (nonaktifkan jika ingin user baru langsung masuk tanpa konfirmasi email).
6. Deploy. PWA langsung bisa dipasang dari browser (Android/desktop: tombol install; iOS: Bagikan -> Tambahkan ke Layar Utama).

---

## Skrip

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # jalankan hasil build
npm run lint       # ESLint
npm run typecheck  # TypeScript no-emit
npm test           # jalankan unit tests (Vitest)
npm run db:migrate # migrasi skema idempotent
```

---

## Lisensi dataset & atribusi

- **Dataset Resep:** Katalog resep Nusantara bersumber dari dataset Kaggle [`albertnathaniel12/food-recipes-dataset`](https://www.kaggle.com/datasets/albertnathaniel12/food-recipes-dataset) yang dirilis di bawah lisensi **[Database Contents License (DbCL) v1.0](https://opendatacommons.org/licenses/dbcl/1-0/)** (Open Data Commons). Berdasarkan DbCL v1.0, konten individual dalam basis data dapat digunakan, dimodifikasi, dan dibagikan kembali sesuai ketentuan lisensi tersebut.
- **Foto Hidangan:** Foto resep dan ilustrasi menggunakan aset berlisensi terbuka dari Wikimedia Commons, Pexels, dan Unsplash (atribusi dan tautan sumber ditampilkan pada detail resep bila tersedia).
