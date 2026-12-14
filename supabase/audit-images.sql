-- Audit foto katalog ResepKan (jalankan di Supabase SQL Editor).
-- 1) Foto yang dipakai banyak resep berbeda (indikasi foto tidak sesuai isi).
select image_url, count(*) as jumlah_resep,
       string_agg(title, ' | ' order by title) as contoh_resep
from public.recipes
where image_url is not null and is_public = true and is_published = true
group by image_url
having count(*) > 1
order by jumlah_resep desc;

-- 2) Ringkasan kelengkapan foto & atribusi.
select
  count(*) as total_resep_publik,
  count(*) filter (where image_url is null) as tanpa_foto,
  count(*) filter (where image_url is not null and image_credit is null) as foto_tanpa_atribusi,
  count(*) filter (where image_kind = 'placeholder') as placeholder
from public.recipes
where is_public = true and is_published = true;
