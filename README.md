# Ege Hayvan Hakları Topluluğu — Web Platformu

Ege Üniversitesi Hayvan Hakları Topluluğu (EÜ HHT · 2017) için **Next.js App Router + Supabase (PostgreSQL/Auth/RLS) + Cloudflare R2** hibrit mimarisiyle geliştirilen resmi sahiplendirme, gönüllü koordinasyonu, bağış bilgilendirme ve haber platformu.

## Mimari ve Teknoloji Yığını
- **Frontend:** Next.js 15 App Router + React 19 + TypeScript (`strict: true`) + Tailwind CSS v4 + Zod.
- **Backend & Veritabanı:** Supabase (PostgreSQL + Cookie Tabanlı SSR Auth + Row-Level Security).
- **Medya Depolama:** Cloudflare R2 (tek kullanımlık presigned PUT URL ile doğrudan tarayıcı yüklemesi; R2 yapılandırılmadığında istemci sıkıştırma fallback'i).
- **Veritabanı Migrasyonları & Örnek Veri:**
  - [`supabase/migrations/0001_initial_schema.sql`](./supabase/migrations/0001_initial_schema.sql) — Temel tablolar ve enum tipleri
  - [`supabase/migrations/0002_phase2_schema_and_rls.sql`](./supabase/migrations/0002_phase2_schema_and_rls.sql) — Tam RLS politikaları, trigger'lar, KVKK/iletişim/haber/yuva-arama tabloları
  - [`supabase/seed.sql`](./supabase/seed.sql) — İsteğe bağlı başlangıç verisi (idempotent `ON CONFLICT DO NOTHING`)
- **Hukuki & Erişilebilirlik Standartları:**
  - 6698 sayılı KVKK veri minimizasyonu, açık aydınlatma metni (`/kvkk`), hesap/veri dışa aktarma ve silme talebi (`/hesabim`)
  - 2860 sayılı Yardım Toplama Kanunu uyumlu şeffaf bağış ve izin referansı (`/bagis`)
  - WCAG 2.2 AA erişilebilirlik (odak tuzağı, klavye navigasyonu, kontrast, `aria-live`)

## Kurulum ve Çalıştırma

1. [`.env.example`](./.env.example) şablonunu `.env.local` olarak kopyalayıp Supabase, Cloudflare R2 ve `NEXT_PUBLIC_SITE_URL` değişkenlerini doldurun.
2. Bağımlılıkları yükleyin ve geliştirme sunucusunu başlatın:

```bash
npm install
npm run dev
```

3. Doğrulama komutları:

```bash
npm run typecheck   # TypeScript kontrolü
npm run lint        # ESLint kontrolü
npm test            # Vitest birim testleri
npm run test:e2e    # Playwright E2E testleri
npm run build       # Production derleme
```

## Antigravity Yapısı
- [`AGENTS.md`](./AGENTS.md) — Kalıcı proje anayasası
- [`.agents/rules/`](./.agents/rules/) — TypeScript/Zod ve KVKK/2860 kuralları
- [`.agents/skills/`](./.agents/skills/) — Tasarım, Supabase RLS ve Güvenlik/QA kapısı becerileri
- [`.agents/agents/`](./.agents/agents/) — Alt ajan tanımları
- [`mcp_config.example.json`](./mcp_config.example.json) — Salt okunur MCP yapılandırma şablonu
