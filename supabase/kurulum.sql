-- Cüzdanım: Supabase tablo kurulumu
-- Supabase > SQL Editor > New query içine yapıştır ve Run'a bas.

create table if not exists public.islemler (
  id bigint generated always as identity primary key,
  aciklama text not null check (char_length(aciklama) between 1 and 60),
  tutar numeric(12, 2) not null check (tutar > 0 and tutar <= 1000000),
  tur text not null check (tur in ('gelir', 'gider')),
  kategori text not null,
  tarih date not null default current_date,
  created_at timestamptz not null default now()
);

-- Satır düzeyinde güvenlik (RLS) açık olmalı
alter table public.islemler enable row level security;

-- DERS İÇİN AÇIK KURALLAR: Giriş yapmadan herkes okuyup yazabilir.
-- Gerçek bir uygulamada kullanıcı girişi ve auth.uid() ile sınırlandırılır.
create policy "islemler herkes okur" on public.islemler
  for select to anon using (true);
create policy "islemler herkes ekler" on public.islemler
  for insert to anon with check (true);
create policy "islemler herkes siler" on public.islemler
  for delete to anon using (true);

grant select, insert, delete on public.islemler to anon;

-- Deneme verisi: içinde bulunulan ayın ilk günlerine yazılır
insert into public.islemler (aciklama, tutar, tur, kategori, tarih) values
  ('KYK bursu',              3500.00, 'gelir', 'Burs',      date_trunc('month', current_date)::date),
  ('Kafede yarı zamanlı iş', 4200.00, 'gelir', 'Ek iş',     date_trunc('month', current_date)::date + 1),
  ('Yurt ödemesi',           2750.00, 'gider', 'Kira',      date_trunc('month', current_date)::date),
  ('Haftalık market',         845.60, 'gider', 'Market',    date_trunc('month', current_date)::date + 1),
  ('İstanbulkart dolum',      500.00, 'gider', 'Ulaşım',    date_trunc('month', current_date)::date + 2),
  ('Yemekhane kartı',         620.00, 'gider', 'Yemek',     date_trunc('month', current_date)::date + 2),
  ('Telefon faturası',        349.90, 'gider', 'Faturalar', date_trunc('month', current_date)::date + 3),
  ('Sinema',                  280.00, 'gider', 'Eğlence',   date_trunc('month', current_date)::date + 4),
  ('Ders kitabı',             415.00, 'gider', 'Eğitim',    date_trunc('month', current_date)::date + 5),
  ('Arkadaşlarla akşam yemeği', 390.00, 'gider', 'Yemek',   date_trunc('month', current_date)::date + 6);
