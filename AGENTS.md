# AGENTS.md — Ege Üniversitesi Hayvan Hakları Topluluğu (2017) Proje Anayasası

Bu dosya, bu çalışma alanında çalışan tüm Antigravity ajanları ve geliştiriciler için bağlayıcı temel kuralları tanımlar.

## 1. Onaylanmış Mimari Kararlar (Faz 1 — Ön Taslak)
- **Kapsam:** Çalışan görsel arayüz prototipi (örnek/mock veri ile) + Antigravity çoklu ajan iskeleti (`1B`).
- **Frontend:** Next.js App Router + TypeScript (`strict: true`) + Tailwind CSS (`3A`).
- **Hedef Backend & Medya (Faz 2 Geçişi):** Next.js + Supabase (PostgreSQL, Supabase Auth, Row-Level Security) + Medya depolama için Cloudflare R2 hibrit yapısı (`2B`).
- **Ajan Orkestrası:** Kademeli 3 ajanlı yapı (`4B`):
  1. **Ana Orkestratör** (Görev planlama, kural denetimi, dal/worktree yönetimi)
  2. **`@fullstack-builder`** (UI, API, şema ve test üretimi)
  3. **`@security-qa-auditor`** (Salt okunur güvenlik, KVKK, 2860 sayılı Kanun ve E2E/erişilebilirlik denetimi)
  *(Proje büyüdüğünde 6 ajanlı yapıya — UI, Backend, DB, Güvenlik + 2 Denetçi — bölünecektir.)*
- **Ürün Sınırları:**
  - Çift katmanlı üyelik: Ziyaretçi/Üye (başvuru yapma & durum takibi) + Gönüllü/Admin (ilan ve başvuru yönetimi) (`5C`).
  - Bağış & Destek: Yönetim kurulu izinli kampanya varsayımıyla IBAN ve online bağış arayüzü yer tutucusu (`5B`), zorunlu 2860 sayılı Kanun uyarısı ile birlikte sunulur.

## 2. Mühendislik ve Kod Kalitesi Kuralları
- TypeScript `strict: true` zorunludur; `any` tipi kullanılamaz (zorunlu hallerde `unknown` + Zod doğrulaması kullanılır).
- Tüm form ve API girdileri **Zod** şemalarıyla hem istemci hem sunucu tarafında doğrulanır.
- Dinamik rotalarda (`/sahiplendirme/[slug]` vb.) bulunmayan kayıtlar mutlaka güvenli `notFound()` veya hata sınırı (`error.tsx`) ile yakalanır; edge/worker kaynaklı ham 5xx hatalarına izin verilmez.
- Bileşenler WCAG 2.2 AA/AAA erişilebilirlik standartlarına (klavye navigasyonu, kontrast, `aria-label`, odak halkası) ve `.agents/rules/design-language.md` kurallarına uygun olmalıdır.

## 3. Güvenlik, Supabase RLS ve Cloudflare R2 Kuralları
- Her Supabase tablosunda `ENABLE ROW LEVEL SECURITY` açık olmak zorundadır.
- `SUPABASE_SERVICE_ROLE_KEY` ve `R2_SECRET_ACCESS_KEY` asla istemci bileşenlerine (`"use client"`) veya `NEXT_PUBLIC_*` değişkenlerine geçirilemez.
- Hayvan fotoğrafları Faz 2'de yalnızca sunucu üzerinden üretilen imzalı URL (presigned URL) veya MIME/boyut doğrulamalı yükleme uç noktası ile Cloudflare R2'ye yazılır.
- `.env*` dosyaları ve gizli anahtarlar asla git'e eklenmez.

## 4. KVKK (6698 Sayılı Kanun) ve 2860 Sayılı Kanun Kuralları
- Formlarda yalnızca zorunlu veriler toplanır (T.C. kimlik no, tam açık ev adresi gibi gereksiz hassas veriler web formlarında istenmez).
- Tüm başvuru ve iletişim formlarında **KVKK Aydınlatma Metni** bağlantısı ve açık bilgilendirme yer alır.
- Loglarda veya hata mesajlarında PII (e-posta, telefon, IBAN, ad-soyad) maskelenir.
- Bağış ekranlarında yardım toplama izin numarası/valilik izin bilgisi yer tutucusu açıkça görünür tutulur; izinsiz gerçek ödeme tahsilatı başlatılmaz.
