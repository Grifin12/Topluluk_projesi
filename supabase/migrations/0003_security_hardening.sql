-- =============================================================================
-- Üniversite Hayvan Hakları Derneği — Faz 2 Güvenlik & RLS Sertleştirme
-- Hedef: 0002_phase2_schema_and_rls.sql üzerine idempotent güvenlik sıkılaştırması
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. adoption_applications: Gönüllü Yetki Sınırlandırması (High #2 & #3)
-- -----------------------------------------------------------------------------

-- Gönüllüler sonuçlanmış ('onaylandi' / 'reddedildi') başvuruları geri alamaz veya
-- görüntüleyemez; yalnızca 'inceleniyor' ve 'on_gorusme' aşamasındaki başvuruların
-- durumunu ve değerlendirme notunu güncelleyebilir.
create or replace function public.enforce_volunteer_application_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_user_role() = 'volunteer' then
    if old.status not in ('inceleniyor', 'on_gorusme')
       or new.status not in ('inceleniyor', 'on_gorusme') then
      raise exception 'Kesin onay/red kararı veya sonuçlanmış başvurular yalnızca Yönetim Kurulu (Admin) tarafından yönetilebilir.'
        using errcode = '42501';
    end if;

    if new.id is distinct from old.id
       or new.created_at is distinct from old.created_at
       or new.animal_id is distinct from old.animal_id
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

drop policy if exists "Staff basvurulari gorebilir" on public.adoption_applications;
drop policy if exists "Admin tum basvurulari gorebilir" on public.adoption_applications;
drop policy if exists "Gonullu aktif basvurulari gorebilir" on public.adoption_applications;
drop policy if exists "Gonullu on gorusme guncelleyebilir" on public.adoption_applications;

create policy "Admin tum basvurulari gorebilir"
  on public.adoption_applications for select
  using (public.current_user_role() = 'admin');

create policy "Gonullu aktif basvurulari gorebilir"
  on public.adoption_applications for select
  using (
    public.current_user_role() = 'volunteer'
    and status in ('inceleniyor', 'on_gorusme')
  );

create policy "Gonullu on gorusme guncelleyebilir"
  on public.adoption_applications for update
  using (
    public.current_user_role() = 'volunteer'
    and status in ('inceleniyor', 'on_gorusme')
  )
  with check (
    public.current_user_role() = 'volunteer'
    and status in ('inceleniyor', 'on_gorusme')
  );

-- -----------------------------------------------------------------------------
-- 2. rehoming_requests: Gönüllü Yetki Sınırlandırması (High #2 & #3)
-- -----------------------------------------------------------------------------

-- Gönüllüler yalnızca 'incelemede' durumundaki yuva arama taleplerini görebilir ve
-- yalnızca reviewer_note alanını güncelleyebilir; diğer tüm sütunlar ve status kilitlidir.
create or replace function public.enforce_volunteer_rehoming_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_user_role() = 'volunteer' then
    if old.status is distinct from 'incelemede'
       or new.status is distinct from 'incelemede' then
      raise exception 'Yalnızca incelemede olan yuva taleplerine gönüllü notu eklenebilir; durum değişikliği Admin yetkisindedir.'
        using errcode = '42501';
    end if;

    if new.id is distinct from old.id
       or new.created_at is distinct from old.created_at
       or new.requester_id is distinct from old.requester_id
       or new.owner_name is distinct from old.owner_name
       or new.owner_email is distinct from old.owner_email
       or new.owner_phone is distinct from old.owner_phone
       or new.animal_name is distinct from old.animal_name
       or new.species is distinct from old.species
       or new.age_months is distinct from old.age_months
       or new.gender is distinct from old.gender
       or new.size_label is distinct from old.size_label
       or new.location_note is distinct from old.location_note
       or new.sterilized is distinct from old.sterilized
       or new.vaccinated is distinct from old.vaccinated
       or new.vaccines is distinct from old.vaccines
       or new.has_microchip is distinct from old.has_microchip
       or new.has_passport is distinct from old.has_passport
       or new.energy_level is distinct from old.energy_level
       or new.special_care_note is distinct from old.special_care_note
       or new.cat_friendly is distinct from old.cat_friendly
       or new.dog_friendly is distinct from old.dog_friendly
       or new.apartment_friendly is distinct from old.apartment_friendly
       or new.urgency is distinct from old.urgency
       or new.rehoming_reason is distinct from old.rehoming_reason
       or new.temperament_summary is distinct from old.temperament_summary
       or new.story is distinct from old.story
       or new.gallery_urls is distinct from old.gallery_urls
       or new.r2_keys is distinct from old.r2_keys
       or new.kvkk_consent is distinct from old.kvkk_consent
       or new.published_animal_slug is distinct from old.published_animal_slug then
      raise exception 'Gönüllü yuva talebinde yalnızca değerlendirme notunu (reviewer_note) güncelleyebilir.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_volunteer_rehoming_update on public.rehoming_requests;
create trigger trg_enforce_volunteer_rehoming_update
  before update on public.rehoming_requests
  for each row execute function public.enforce_volunteer_rehoming_update();

drop policy if exists "Staff tum sahiplendirme taleplerini gorebilir" on public.rehoming_requests;
drop policy if exists "Admin tum sahiplendirme taleplerini gorebilir" on public.rehoming_requests;
drop policy if exists "Gonullu aktif sahiplendirme taleplerini gorebilir" on public.rehoming_requests;
drop policy if exists "Gonullu yuva talebi notu ekleyebilir" on public.rehoming_requests;

create policy "Admin tum sahiplendirme taleplerini gorebilir"
  on public.rehoming_requests for select
  using (public.current_user_role() = 'admin');

create policy "Gonullu aktif sahiplendirme taleplerini gorebilir"
  on public.rehoming_requests for select
  using (
    public.current_user_role() = 'volunteer'
    and status = 'incelemede'
  );

create policy "Gonullu yuva talebi notu ekleyebilir"
  on public.rehoming_requests for update
  using (
    public.current_user_role() = 'volunteer'
    and status = 'incelemede'
  )
  with check (
    public.current_user_role() = 'volunteer'
    and status = 'incelemede'
  );

-- -----------------------------------------------------------------------------
-- 3. contact_messages: Yalnızca Admin Okuma ve Güncelleme (High #3)
-- -----------------------------------------------------------------------------

drop policy if exists "Staff iletisim mesajlarini gorebilir" on public.contact_messages;
drop policy if exists "Staff iletisim mesajini guncelleyebilir" on public.contact_messages;
drop policy if exists "Admin iletisim mesajlarini gorebilir" on public.contact_messages;
drop policy if exists "Admin iletisim mesajini guncelleyebilir" on public.contact_messages;

create policy "Admin iletisim mesajlarini gorebilir"
  on public.contact_messages for select
  using (public.current_user_role() = 'admin');

create policy "Admin iletisim mesajini guncelleyebilir"
  on public.contact_messages for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- -----------------------------------------------------------------------------
-- 4. audit_logs: Sıkı Kimlik ve Rol Doğrulamalı INSERT Politikası (Medium #6)
-- -----------------------------------------------------------------------------

drop policy if exists "Staff denetim kaydi ekleyebilir" on public.audit_logs;
drop policy if exists "Staff kendi kimligiyle denetim kaydi ekleyebilir" on public.audit_logs;

create policy "Staff kendi kimligiyle denetim kaydi ekleyebilir"
  on public.audit_logs for insert
  with check (
    public.current_user_role() in ('volunteer', 'admin')
    and actor_id = auth.uid()
    and actor_role = public.current_user_role()
  );

-- -----------------------------------------------------------------------------
-- 5. set_updated_at(): search_path Sabitleme (Low #11)
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. INSERT RLS Politikalarının Sertleştirilmesi (Low #11)
-- -----------------------------------------------------------------------------

drop policy if exists "Uye kendi adina basvuru olusturabilir" on public.adoption_applications;
create policy "Uye kendi adina basvuru olusturabilir"
  on public.adoption_applications for insert
  with check (
    auth.uid() = applicant_id
    and status = 'inceleniyor'
    and reviewer_note is null
    and kvkk_consent = true
    and exists (
      select 1 from public.animals a
      where a.id = animal_id
        and a.status not in ('taslak', 'yuva_buldu')
    )
  );

drop policy if exists "Uye sahiplendirme talebi olusturabilir" on public.rehoming_requests;
create policy "Uye sahiplendirme talebi olusturabilir"
  on public.rehoming_requests for insert
  with check (
    auth.uid() = requester_id
    and status = 'incelemede'
    and reviewer_note is null
    and published_animal_slug is null
    and kvkk_consent = true
  );

drop policy if exists "Uye veya sistem iletisim mesaji olusturabilir" on public.contact_messages;
create policy "Uye veya sistem iletisim mesaji olusturabilir"
  on public.contact_messages for insert
  with check (
    kvkk_consent = true
    and status = 'yeni'
    and (
      (auth.uid() is not null and sender_id = auth.uid())
      or (auth.uid() is null and sender_id is null)
    )
  );

drop policy if exists "Uye kvkk silme talebi olusturabilir" on public.kvkk_deletion_requests;
create policy "Uye kvkk silme talebi olusturabilir"
  on public.kvkk_deletion_requests for insert
  with check (
    auth.uid() = user_id
    and status = 'beklemede'
    and processed_by is null
    and processed_at is null
  );
