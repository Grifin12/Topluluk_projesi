---
name: supabase-rls
description: >-
  Next.js App Router + Supabase PostgreSQL + Cloudflare R2 hibrit mimarisi için veritabanı şeması,
  RLS (Row-Level Security) politikaları ve imzalı medya yükleme kurallarını tanımlar.
  Veritabanı migration'ları, Auth akışları veya R2 dosya yükleme kodu yazılırken kullanılır.
---

# Supabase RLS ve Cloudflare R2 Hibrit Rehberi

## 1. Şema ve Sahiplik Kuralları
- Tüm tablolar `supabase/migrations/` altında sürümlenir.
- Kullanıcı rolleri `profiles.role` sütununda (`member` | `volunteer` | `admin`) tutulur ve `auth.users` tetikleyicisi ile oluşturulur.
- `animals` tablosunda filtreleme performansı için `(species, status, sterilized, gender)` alanları indekslenir.

## 2. Zorunlu RLS Politikaları
- **`profiles`**: Kullanıcı yalnızca kendi profilini okuyup güncelleyebilir (`auth.uid() = id`); admin tüm rolleri okuyabilir.
- **`animals`**: `status != 'draft'` olan ilanlar herkese okunabilir; ekleme/güncelleme yalnızca `volunteer` veya `admin` rolüne açıktır.
- **`adoption_applications`**: Kullanıcı yalnızca kendi başvurusunu (`applicant_id = auth.uid()`) okuyabilir ve oluşturabilir; durum güncellemesi yalnızca `volunteer` / `admin` tarafından yapılır.
- **`donations_campaigns` & `news_posts`**: Herkese okunabilir; yazma yalnızca `admin`.

## 3. Cloudflare R2 Medya Akışı (Faz 2)
- Fotoğraflar Supabase Storage'da değil (1 GB ücretsiz sınırını aşmamak için) **Cloudflare R2**'de saklanır.
- Yükleme öncesi sunucu rotasında oturum rolü (`volunteer` veya `admin`), MIME türü (`image/jpeg`, `image/png`, `image/webp`) ve dosya boyutu (`<= 5 MB`) doğrulanır; ardından kısa ömürlü presigned PUT URL üretilir.
- Veritabanında yalnızca R2 nesne anahtarı (`r2_key`) ve genel CDN URL'i saklanır.
