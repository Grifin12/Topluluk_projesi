-- =============================================================================
-- Üniversite Hayvan Hakları Derneği — Faz 2 Şema Tamamlama & RLS Düzeltmeleri
-- Hedef: 0001_initial_schema.sql üzerine güvenli ve idempotent Faz 2 geçişi
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Helper Fonksiyonlar: Sonsuz Özyineleme (42P17) Önleme & Otomatik Zaman Damgası
-- -----------------------------------------------------------------------------

-- SECURITY DEFINER + SET search_path = public sayesinde RLS politikaları
-- public.profiles tablosunu kendi politikası üzerinden tekrar tetiklemez.
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to anon, authenticated, service_role;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_name text;
  meta_dept text;
begin
  meta_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Topluluk Üyesi'
  );
  if char_length(meta_name) < 2 then
    meta_name := 'Topluluk Üyesi';
  end if;
  meta_name := left(meta_name, 120);

  meta_dept := nullif(
    left(trim(coalesce(new.raw_user_meta_data ->> 'department', '')), 100),
    ''
  );

  insert into public.profiles (
    id,
    email,
    full_name,
    university_department,
    role,
    kvkk_accepted_at
  )
  values (
    new.id,
    new.email,
    meta_name,
    meta_dept,
    'member',
    now()
  )
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. Mevcut Tablolara Eksik Kolonlar & İndeksler
-- -----------------------------------------------------------------------------

alter table public.profiles
  add column if not exists email text,
  add column if not exists preferences jsonb not null default '{}'::jsonb;

alter table public.animals
  add column if not exists vaccines text[] not null default '{}',
  add column if not exists has_microchip boolean not null default false,
  add column if not exists has_passport boolean not null default false,
  add column if not exists energy_level text,
  add column if not exists special_care_note text,
  add column if not exists image_url text,
  add column if not exists gallery_urls text[] not null default '{}',
  add column if not exists r2_keys text[] not null default '{}';

alter table public.animals
  drop constraint if exists animals_energy_level_check,
  add constraint animals_energy_level_check
    check (energy_level is null or energy_level in ('sakin', 'orta', 'hareketli'));

alter table public.adoption_applications
  alter column applicant_id drop not null;

alter table public.adoption_applications
  drop constraint if exists adoption_applications_applicant_id_fkey,
  add constraint adoption_applications_applicant_id_fkey
    foreign key (applicant_id) references public.profiles(id) on delete set null;

create index if not exists idx_applications_animal
  on public.adoption_applications (animal_id, created_at desc);

alter table public.donation_campaigns
  add column if not exists category text not null default 'tedavi',
  add column if not exists updated_at timestamptz not null default now();

alter table public.donation_campaigns
  drop constraint if exists donation_campaigns_category_check,
  add constraint donation_campaigns_category_check
    check (category in ('tedavi', 'mama', 'kisirlastirma'));

alter table public.donation_campaigns
  drop constraint if exists donation_campaigns_collected_lte_target_check,
  add constraint donation_campaigns_collected_lte_target_check
    check (collected_amount_try <= target_amount_try);

-- -----------------------------------------------------------------------------
-- 3. Mevcut Tablolarda RLS Politikalarının Düzeltilmesi (Gönüllü vs. Admin)
-- -----------------------------------------------------------------------------

-- 3a. profiles (42P17 özyineleme hatası giderildi)
drop policy if exists "Kullanicilar kendi profilini gorebilir" on public.profiles;
drop policy if exists "Kullanicilar kendi profilini guncelleyebilir" on public.profiles;
drop policy if exists "Admin tum profilleri gorebilir" on public.profiles;
drop policy if exists "Admin tum profilleri guncelleyebilir" on public.profiles;

create policy "Kullanicilar kendi profilini gorebilir"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Admin tum profilleri gorebilir"
  on public.profiles for select
  using (public.current_user_role() = 'admin');

create policy "Kullanicilar kendi profilini guncelleyebilir"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = public.current_user_role()
  );

create policy "Admin tum profilleri guncelleyebilir"
  on public.profiles for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- 3b. animals (SELECT taslak dışı herkese / staff tümüne; INSERT/UPDATE volunteer+admin; DELETE yalnızca admin)
drop policy if exists "Taslak olmayan ilanlar herkese aciktir" on public.animals;
drop policy if exists "Gonullu ve admin ilan yonetebilir" on public.animals;
drop policy if exists "Ilanlari herkes veya staff gorebilir" on public.animals;
drop policy if exists "Gonullu ve admin ilan ekleyebilir" on public.animals;
drop policy if exists "Gonullu ve admin ilan guncelleyebilir" on public.animals;
drop policy if exists "Yalnizca admin ilan silebilir" on public.animals;

create policy "Ilanlari herkes veya staff gorebilir"
  on public.animals for select
  using (
    status <> 'taslak'
    or public.current_user_role() in ('volunteer', 'admin')
  );

create policy "Gonullu ve admin ilan ekleyebilir"
  on public.animals for insert
  with check (public.current_user_role() in ('volunteer', 'admin'));

create policy "Gonullu ve admin ilan guncelleyebilir"
  on public.animals for update
  using (public.current_user_role() in ('volunteer', 'admin'))
  with check (public.current_user_role() in ('volunteer', 'admin'));

create policy "Yalnizca admin ilan silebilir"
  on public.animals for delete
  using (public.current_user_role() = 'admin');

-- 3c. adoption_applications
-- Üye kendi başvurusunu SELECT/INSERT edebilir ve 'inceleniyor' iken DELETE ile geri çekebilir.
-- Gönüllü yalnızca status ('inceleniyor'/'on_gorusme') ve reviewer_note güncelleyebilir.
-- Kesin onay/red ('onaylandi'/'reddedildi') ve admin DELETE yalnızca admin'e aittir.
drop policy if exists "Uye kendi basvurularini gorebilir" on public.adoption_applications;
drop policy if exists "Uye kendi adina basvuru olusturabilir" on public.adoption_applications;
drop policy if exists "Gonullu ve admin basvurulari yonetebilir" on public.adoption_applications;
drop policy if exists "Staff basvurulari gorebilir" on public.adoption_applications;
drop policy if exists "Uye incelemedeki basvurusunu geri cekebilir" on public.adoption_applications;
drop policy if exists "Gonullu on gorusme guncelleyebilir" on public.adoption_applications;
drop policy if exists "Admin basvurulari guncelleyebilir" on public.adoption_applications;
drop policy if exists "Admin basvurulari silebilir" on public.adoption_applications;

create policy "Uye kendi basvurularini gorebilir"
  on public.adoption_applications for select
  using (auth.uid() = applicant_id);

create policy "Staff basvurulari gorebilir"
  on public.adoption_applications for select
  using (public.current_user_role() in ('volunteer', 'admin'));

create policy "Uye kendi adina basvuru olusturabilir"
  on public.adoption_applications for insert
  with check (
    auth.uid() = applicant_id
    and status = 'inceleniyor'
  );

create policy "Uye incelemedeki basvurusunu geri cekebilir"
  on public.adoption_applications for delete
  using (
    auth.uid() = applicant_id
    and status = 'inceleniyor'
  );

create policy "Gonullu on gorusme guncelleyebilir"
  on public.adoption_applications for update
  using (public.current_user_role() = 'volunteer')
  with check (
    public.current_user_role() = 'volunteer'
    and status in ('inceleniyor', 'on_gorusme')
  );

create policy "Admin basvurulari guncelleyebilir"
  on public.adoption_applications for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "Admin basvurulari silebilir"
  on public.adoption_applications for delete
  using (public.current_user_role() = 'admin');

-- Gönüllünün başvuru alanlarını (kimlik, hayvan vb.) değiştirmesini DB düzeyinde engelle
create or replace function public.enforce_volunteer_application_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_user_role() = 'volunteer' then
    if new.status not in ('inceleniyor', 'on_gorusme') then
      raise exception 'Kesin onay veya red kararı yalnızca Yönetim Kurulu (Admin) tarafından verilebilir.'
        using errcode = '42501';
    end if;
    if new.animal_id is distinct from old.animal_id
       or new.applicant_id is distinct from old.applicant_id
       or new.applicant_name is distinct from old.applicant_name
       or new.applicant_email is distinct from old.applicant_email
       or new.applicant_phone is distinct from old.applicant_phone
       or new.housing_type is distinct from old.housing_type
       or new.has_other_pets is distinct from old.has_other_pets
       or new.experience_note is distinct from old.experience_note
       or new.kvkk_consent is distinct from old.kvkk_consent then
      raise exception 'Gönüllü yalnızca başvuru durumunu (inceleniyor/on_gorusme) ve değerlendirme notunu güncelleyebilir.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_volunteer_application_update on public.adoption_applications;
create trigger trg_enforce_volunteer_application_update
  before update on public.adoption_applications
  for each row execute function public.enforce_volunteer_application_update();

-- 3d. donation_campaigns (özyinelemeyi ve eksik with check'i kaldır)
drop policy if exists "Aktif bagis kampanyalari herkese aciktir" on public.donation_campaigns;
drop policy if exists "Yalnizca admin kampanya duzenleyebilir" on public.donation_campaigns;
drop policy if exists "Admin tum kampanyalari gorebilir" on public.donation_campaigns;
drop policy if exists "Yalnizca admin kampanya ekleyebilir" on public.donation_campaigns;
drop policy if exists "Yalnizca admin kampanya guncelleyebilir" on public.donation_campaigns;
drop policy if exists "Yalnizca admin kampanya silebilir" on public.donation_campaigns;

create policy "Aktif bagis kampanyalari herkese aciktir"
  on public.donation_campaigns for select
  using (is_active = true or public.current_user_role() = 'admin');

create policy "Yalnizca admin kampanya ekleyebilir"
  on public.donation_campaigns for insert
  with check (public.current_user_role() = 'admin');

create policy "Yalnizca admin kampanya guncelleyebilir"
  on public.donation_campaigns for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "Yalnizca admin kampanya silebilir"
  on public.donation_campaigns for delete
  using (public.current_user_role() = 'admin');

-- -----------------------------------------------------------------------------
-- 4. Faz 2 Eksik Tabloları & RLS Politikaları
-- -----------------------------------------------------------------------------

-- 4a. news_posts
create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null,
  content text,
  category text not null check (category in ('Duyuru', 'Etkinlik', 'Saha', 'Kayıp İlanı', 'Mutlu Son')),
  published_at timestamptz not null default now(),
  read_time text not null default '2 dk okuma',
  photos text[] not null default '{}',
  r2_keys text[] not null default '{}',
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_news_posts_published
  on public.news_posts (is_published, published_at desc);

alter table public.news_posts enable row level security;

drop policy if exists "Yayinlanmis haberler herkese aciktir" on public.news_posts;
drop policy if exists "Yalnizca admin haber ekleyebilir" on public.news_posts;
drop policy if exists "Yalnizca admin haber guncelleyebilir" on public.news_posts;
drop policy if exists "Yalnizca admin haber silebilir" on public.news_posts;

create policy "Yayinlanmis haberler herkese aciktir"
  on public.news_posts for select
  using (is_published = true or public.current_user_role() = 'admin');

create policy "Yalnizca admin haber ekleyebilir"
  on public.news_posts for insert
  with check (public.current_user_role() = 'admin');

create policy "Yalnizca admin haber guncelleyebilir"
  on public.news_posts for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "Yalnizca admin haber silebilir"
  on public.news_posts for delete
  using (public.current_user_role() = 'admin');

-- 4b. rehoming_requests (Yuva Arama / İlan Talepleri + Fotoğraf Desteği)
create table if not exists public.rehoming_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid references public.profiles(id) on delete set null,
  owner_name text not null,
  owner_email text not null,
  owner_phone text not null,
  animal_name text not null,
  species public.animal_species not null,
  age_months integer not null check (age_months >= 0 and age_months <= 300),
  gender public.animal_gender not null,
  size_label text not null,
  location_note text not null,
  sterilized boolean not null default false,
  vaccinated boolean not null default false,
  vaccines text[] not null default '{}',
  has_microchip boolean not null default false,
  has_passport boolean not null default false,
  energy_level text check (energy_level is null or energy_level in ('sakin', 'orta', 'hareketli')),
  special_care_note text,
  cat_friendly boolean not null default false,
  dog_friendly boolean not null default false,
  apartment_friendly boolean not null default true,
  urgency text not null default 'normal' check (urgency in ('normal', 'acil')),
  rehoming_reason text not null,
  temperament_summary text not null,
  story text not null,
  gallery_urls text[] not null default '{}',
  r2_keys text[] not null default '{}',
  kvkk_consent boolean not null check (kvkk_consent = true),
  status text not null default 'incelemede' check (status in ('incelemede', 'yayinlandi', 'reddedildi')),
  published_animal_slug text,
  reviewer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_rehoming_requests_requester
  on public.rehoming_requests (requester_id, created_at desc);

create index if not exists idx_rehoming_requests_status
  on public.rehoming_requests (status, created_at desc);

alter table public.rehoming_requests enable row level security;

drop policy if exists "Uye kendi sahiplendirme taleplerini gorebilir" on public.rehoming_requests;
drop policy if exists "Staff tum sahiplendirme taleplerini gorebilir" on public.rehoming_requests;
drop policy if exists "Uye sahiplendirme talebi olusturabilir" on public.rehoming_requests;
drop policy if exists "Gonullu yuva talebi notu ekleyebilir" on public.rehoming_requests;
drop policy if exists "Admin yuva taleplerini yonetebilir" on public.rehoming_requests;
drop policy if exists "Admin yuva taleplerini silebilir" on public.rehoming_requests;

create policy "Uye kendi sahiplendirme taleplerini gorebilir"
  on public.rehoming_requests for select
  using (auth.uid() = requester_id);

create policy "Staff tum sahiplendirme taleplerini gorebilir"
  on public.rehoming_requests for select
  using (public.current_user_role() in ('volunteer', 'admin'));

create policy "Uye sahiplendirme talebi olusturabilir"
  on public.rehoming_requests for insert
  with check (
    auth.uid() = requester_id
    and status = 'incelemede'
  );

create policy "Gonullu yuva talebi notu ekleyebilir"
  on public.rehoming_requests for update
  using (public.current_user_role() = 'volunteer')
  with check (
    public.current_user_role() = 'volunteer'
    and status = 'incelemede'
  );

create policy "Admin yuva taleplerini yonetebilir"
  on public.rehoming_requests for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "Admin yuva taleplerini silebilir"
  on public.rehoming_requests for delete
  using (public.current_user_role() = 'admin');

-- 4c. audit_logs (Değiştirilemez denetim günlüğü)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_masked text not null,
  actor_role public.user_role not null,
  category text not null check (category in ('yetki', 'sahiplendirme', 'bagis', 'icerik', 'sistem')),
  action text not null,
  target_summary text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at
  on public.audit_logs (created_at desc);

create index if not exists idx_audit_logs_category
  on public.audit_logs (category, created_at desc);

alter table public.audit_logs enable row level security;

drop policy if exists "Yalnizca admin denetim kayitlarini gorebilir" on public.audit_logs;
drop policy if exists "Staff denetim kaydi ekleyebilir" on public.audit_logs;

create policy "Yalnizca admin denetim kayitlarini gorebilir"
  on public.audit_logs for select
  using (public.current_user_role() = 'admin');

create policy "Staff denetim kaydi ekleyebilir"
  on public.audit_logs for insert
  with check (
    public.current_user_role() in ('volunteer', 'admin')
    and (actor_id is null or actor_id = auth.uid())
  );

-- 4d. site_settings (Site içerikleri + 2860 Bağış / IBAN ayarları)
create table if not exists public.site_settings (
  id text primary key default 'default' check (id = 'default'),
  site_content jsonb not null default '{}'::jsonb,
  donation_settings jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Site ayarlari herkese okunabilir" on public.site_settings;
drop policy if exists "Yalnizca admin site ayarlarini ekleyebilir" on public.site_settings;
drop policy if exists "Yalnizca admin site ayarlarini guncelleyebilir" on public.site_settings;

create policy "Site ayarlari herkese okunabilir"
  on public.site_settings for select
  using (true);

create policy "Yalnizca admin site ayarlarini ekleyebilir"
  on public.site_settings for insert
  with check (public.current_user_role() = 'admin');

create policy "Yalnizca admin site ayarlarini guncelleyebilir"
  on public.site_settings for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- 4e. contact_messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  email text not null,
  topic text not null check (topic in ('gonulluluk', 'sahiplendirme', 'yarali_hayvan', 'isbirligi')),
  message text not null,
  kvkk_consent boolean not null check (kvkk_consent = true),
  status text not null default 'yeni' check (status in ('yeni', 'incelendi', 'yanitlandi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_created_at
  on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists "Staff iletisim mesajlarini gorebilir" on public.contact_messages;
drop policy if exists "Uye veya sistem iletisim mesaji olusturabilir" on public.contact_messages;
drop policy if exists "Staff iletisim mesajini guncelleyebilir" on public.contact_messages;
drop policy if exists "Admin iletisim mesajini silebilir" on public.contact_messages;

create policy "Staff iletisim mesajlarini gorebilir"
  on public.contact_messages for select
  using (public.current_user_role() in ('volunteer', 'admin'));

create policy "Uye veya sistem iletisim mesaji olusturabilir"
  on public.contact_messages for insert
  with check (
    kvkk_consent = true
    and (
      (auth.uid() is not null and sender_id = auth.uid())
      or (auth.uid() is null and sender_id is null)
    )
  );

create policy "Staff iletisim mesajini guncelleyebilir"
  on public.contact_messages for update
  using (public.current_user_role() in ('volunteer', 'admin'))
  with check (public.current_user_role() in ('volunteer', 'admin'));

create policy "Admin iletisim mesajini silebilir"
  on public.contact_messages for delete
  using (public.current_user_role() = 'admin');

-- 4f. kvkk_deletion_requests (KVKK Md. 7 & 11 silme / anonimleştirme talepleri)
create table if not exists public.kvkk_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  user_name_masked text not null,
  reason text,
  status text not null default 'beklemede' check (status in ('beklemede', 'tamamlandi')),
  processed_by uuid references public.profiles(id) on delete set null,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_kvkk_deletion_requests_user
  on public.kvkk_deletion_requests (user_id, created_at desc);

alter table public.kvkk_deletion_requests enable row level security;

drop policy if exists "Uye kendi kvkk talebini gorebilir" on public.kvkk_deletion_requests;
drop policy if exists "Admin tum kvkk taleplerini gorebilir" on public.kvkk_deletion_requests;
drop policy if exists "Uye kvkk silme talebi olusturabilir" on public.kvkk_deletion_requests;
drop policy if exists "Admin kvkk silme talebini guncelleyebilir" on public.kvkk_deletion_requests;

create policy "Uye kendi kvkk talebini gorebilir"
  on public.kvkk_deletion_requests for select
  using (auth.uid() = user_id);

create policy "Admin tum kvkk taleplerini gorebilir"
  on public.kvkk_deletion_requests for select
  using (public.current_user_role() = 'admin');

create policy "Uye kvkk silme talebi olusturabilir"
  on public.kvkk_deletion_requests for insert
  with check (
    auth.uid() = user_id
    and status = 'beklemede'
  );

create policy "Admin kvkk silme talebini guncelleyebilir"
  on public.kvkk_deletion_requests for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- -----------------------------------------------------------------------------
-- 5. Tüm Tablolara updated_at Tetikleyicilerinin Bağlanması
-- -----------------------------------------------------------------------------

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_animals_updated_at on public.animals;
create trigger set_animals_updated_at
  before update on public.animals
  for each row execute function public.set_updated_at();

drop trigger if exists set_adoption_applications_updated_at on public.adoption_applications;
create trigger set_adoption_applications_updated_at
  before update on public.adoption_applications
  for each row execute function public.set_updated_at();

drop trigger if exists set_donation_campaigns_updated_at on public.donation_campaigns;
create trigger set_donation_campaigns_updated_at
  before update on public.donation_campaigns
  for each row execute function public.set_updated_at();

drop trigger if exists set_news_posts_updated_at on public.news_posts;
create trigger set_news_posts_updated_at
  before update on public.news_posts
  for each row execute function public.set_updated_at();

drop trigger if exists set_rehoming_requests_updated_at on public.rehoming_requests;
create trigger set_rehoming_requests_updated_at
  before update on public.rehoming_requests
  for each row execute function public.set_updated_at();

drop trigger if exists set_site_settings_updated_at on public.site_settings;
create trigger set_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

drop trigger if exists set_contact_messages_updated_at on public.contact_messages;
create trigger set_contact_messages_updated_at
  before update on public.contact_messages
  for each row execute function public.set_updated_at();

drop trigger if exists set_kvkk_deletion_requests_updated_at on public.kvkk_deletion_requests;
create trigger set_kvkk_deletion_requests_updated_at
  before update on public.kvkk_deletion_requests
  for each row execute function public.set_updated_at();
