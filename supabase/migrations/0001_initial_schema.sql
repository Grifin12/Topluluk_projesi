-- =============================================================================
-- Üniversite Hayvan Hakları Derneği — Faz 2 Hedef Supabase (PostgreSQL) Şeması
-- Seçenek 2B (Next.js + Supabase + Cloudflare R2 Hibrit) & 5B/5C Uyumlu Taslak
-- NOT: Ön taslak (Faz 1) mock veri ile çalışır; bu dosya Faz 2 geçiş taslağıdır.
-- =============================================================================

create extension if not exists "pgcrypto";

-- Roller: member (üye/başvurucu), volunteer (gönüllü), admin (yönetim kurulu)
create type public.user_role as enum ('member', 'volunteer', 'admin');
create type public.animal_species as enum ('kedi', 'kopek');
create type public.animal_gender as enum ('disi', 'erkek');
create type public.animal_status as enum ('hazir', 'acil', 'tedavide', 'yuva_buldu', 'taslak');
create type public.application_status as enum ('inceleniyor', 'on_gorusme', 'onaylandi', 'reddedildi');

-- 1. Profiller (auth.users ile 1-1 ilişkili, veri minimizasyonu uygulanmış)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text,
  university_department text,
  role public.user_role not null default 'member',
  kvkk_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Kullanicilar kendi profilini gorebilir"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Kullanicilar kendi profilini guncelleyebilir"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

create policy "Admin tum profilleri gorebilir"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- 2. Sahiplendirme İlanları (Islak Burunlar standart alanları + R2 medya anahtarı)
create table public.animals (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  species public.animal_species not null,
  age_months integer not null check (age_months >= 0 and age_months <= 300),
  gender public.animal_gender not null,
  shoulder_height_cm integer check (shoulder_height_cm > 0 and shoulder_height_cm < 150),
  size_label text not null,
  sterilized boolean not null default false,
  vaccinated boolean not null default false,
  cat_friendly boolean not null default false,
  dog_friendly boolean not null default false,
  apartment_friendly boolean not null default true,
  temperament_summary text not null,
  story text not null,
  location_note text not null default 'Kampüs Yaşam Alanı',
  status public.animal_status not null default 'hazir',
  r2_image_key text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_animals_filter on public.animals (status, species, sterilized, gender);

alter table public.animals enable row level security;

create policy "Taslak olmayan ilanlar herkese aciktir"
  on public.animals for select
  using (status <> 'taslak');

create policy "Gonullu ve admin ilan yonetebilir"
  on public.animals for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('volunteer', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('volunteer', 'admin')
    )
  );

-- 3. Sahiplendirme Başvuruları (Çift Katmanlı Sistem — 5C)
create table public.adoption_applications (
  id uuid primary key default gen_random_uuid(),
  animal_id uuid not null references public.animals(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  applicant_name text not null,
  applicant_email text not null,
  applicant_phone text not null,
  housing_type text not null,
  has_other_pets boolean not null default false,
  experience_note text not null,
  kvkk_consent boolean not null check (kvkk_consent = true),
  status public.application_status not null default 'inceleniyor',
  reviewer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_applications_applicant on public.adoption_applications (applicant_id, created_at desc);

alter table public.adoption_applications enable row level security;

create policy "Uye kendi basvurularini gorebilir"
  on public.adoption_applications for select
  using (auth.uid() = applicant_id);

create policy "Uye kendi adina basvuru olusturabilir"
  on public.adoption_applications for insert
  with check (auth.uid() = applicant_id);

create policy "Gonullu ve admin basvurulari yonetebilir"
  on public.adoption_applications for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('volunteer', 'admin')
    )
  );

-- 4. Bağış Kampanyaları & Duyurular (2860 Sayılı Kanun İzin Referanslı — 5B)
create table public.donation_campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  target_amount_try integer not null check (target_amount_try > 0),
  collected_amount_try integer not null default 0 check (collected_amount_try >= 0),
  permit_reference text not null, -- Valilik / Kaymakamlık veya ilgili makam izin numarası
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.donation_campaigns enable row level security;

create policy "Aktif bagis kampanyalari herkese aciktir"
  on public.donation_campaigns for select
  using (is_active = true);

create policy "Yalnizca admin kampanya duzenleyebilir"
  on public.donation_campaigns for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );
