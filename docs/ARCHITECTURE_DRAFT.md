# Next.js + Supabase + Cloudflare R2 Hibrit Mimari Rehberi (Faz 2 Hazır)

Bu doküman, seçilen **1B + 2B + 3A + 4B + 5B + 5C** kararlarına göre geliştirilen hibrit mimariyi özetler.

## 1. Hibrit Çalışma Modları: Yerel Taslak (`local`) vs. Canlı Sistem (`supabase`)

Uygulama açılışta `GET /api/bootstrap` üzerinden ortam değişkenlerini denetler:
- **`NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_ANON_KEY` tanımlı değilse (`mode: "local"`):**
  `src/data/mock-data.ts` + tarayıcı içi `localStorage` kalıcılığı ile tam işlevsel çalışır. Demo rol geçişi yalnızca `ENABLE_DEMO_AUTH=true` ise aktiftir.
- **Supabase yapılandırıldığında (`mode: "supabase"`):**
  Tüm okuma ve yazma işlemleri cookie tabanlı `@supabase/ssr` oturumu, RLS politikaları ve `src/app/api/**` rota işleyicileri üzerinden PostgreSQL'e yazılır.

| Katman | Yerel Taslak Modu (`local`) | Canlı Faz-2 Modu (`supabase`) |
| :--- | :--- | :--- |
| **Arayüz** | Next.js 15 App Router + TypeScript (`strict: true`, `ES2022`) + Tailwind CSS | Aynı kod tabanı korunur |
| **Veri Kaynağı** | `src/data/` mock verisi + `localStorage` | Supabase PostgreSQL (`0001_initial_schema.sql` + `0002_phase2_schema_and_rls.sql`) |
| **Kimlik Doğrulama & Yetki (`5C`)** | `ENABLE_DEMO_AUTH=true` iken HMAC imzalı demo çerez | Supabase Auth (`/api/auth/login`, `/register`, `/logout`) + `profiles.role` + `current_user_role()` RLS |
| **Başvuru & Moderasyon** | Gönüllü (ilan ekleme/düzenleme, ön görüşme notu) vs. Admin (kesin onay/red, silme, bağış/2860, haber, KVKK & rol) | Aynı yetki matrisi DB RLS + trigger + API katmanında zorunlu kılınır |
| **Fotoğraf Depolama** | Yerel SVG hayvan illüstrasyonları (`public/images/pets/`) + canvas sıkıştırma | Cloudflare R2 (`POST /api/media/presign` ile tek kullanımlık PUT URL) |
| **Bağış Akışı (`5B`)** | 2860 sayılı Kanun uyarılı IBAN + online ödeme yer tutucusu (`NEXT_PUBLIC_DONATION_PERMIT_NUMBER`) | Yönetim kurulu izni sonrası ödeme sağlayıcı entegrasyonu + `site_settings` & `donation_campaigns` |

## 2. Veritabanı Şeması ve RLS Güvenliği (`0002_phase2_schema_and_rls.sql`)
- `public.current_user_role()` (`SECURITY DEFINER SET search_path = public`) ile `42P17` özyineleme hatası olmadan RLS denetimi sağlanır.
- `handle_new_user()` tetikleyicisi `auth.users` kaydında otomatik olarak `member` rolüyle `public.profiles` satırı oluşturur.
- Tablolar: `profiles`, `animals`, `adoption_applications`, `donation_campaigns`, `news_posts`, `rehoming_requests`, `audit_logs`, `site_settings`, `contact_messages`, `kvkk_deletion_requests`.
- Tüm tablolarda `ENABLE ROW LEVEL SECURITY` aktiftir ve `set_updated_at()` tetikleyicisi çalışır.

## 3. Cloudflare R2 Medya Akışı
1. Gönüllü veya Admin görsel seçtiğinde `src/lib/image-upload.ts` önce `POST /api/media/presign` çağrısı yapar.
2. Sunucu rotası oturum rolünü (`volunteer` | `admin`), MIME türünü (`image/jpeg`, `image/png`, `image/webp`) ve dosya boyutunu (`<= 5 MB`) doğrular.
3. R2 yapılandırılmışsa kısa ömürlü (`120 sn`) tek kullanımlık PUT presigned URL, `r2Key` ve `publicUrl` döner; tarayıcı görseli doğrudan R2'ye yükler.
4. R2 yapılandırılmamışsa sunucu `503` döner ve istemci Faz-1 canvas sıkıştırma fallback'ine geçer.

## 4. Ajan Orkestrası Yapısı (`4B`)
`.agents/agents/` altında Ana Orkestratör + geliştirme ve denetim ajanları (salt okunur `mcp_config.example.json` referansıyla) birlikte çalışır.
