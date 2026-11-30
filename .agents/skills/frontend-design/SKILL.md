---
name: frontend-design
description: >-
  Üniversite Hayvan Hakları Derneği web arayüzü için tasarım sistemi, erişilebilirlik (WCAG 2.2 AA)
  ve Islak Burunlar / Ege Hayvan Hakları referanslı sahiplendirme kartı standartlarını uygular.
  UI bileşenleri, sayfalar veya stil düzenlemeleri yapılırken kullanılır.
---

# Ege Üniversitesi Hayvan Hakları Topluluğu (2017) — Frontend Tasarım Sistemi

> Bağlayıcı kurallar için ayrıca `.agents/rules/design-language.md` dosyasına uyulur.

## Görsel Kimlik (Resmi Logo Analizi Kaynaklı)
- **Zemin:** Açık kurumsal zemin (`#F5F7FA`) ve temiz beyaz kart yüzeyleri (`#FFFFFF`).
- **Ana Renk (Logo Lacivert):** `#242464` — çift halkalı 2017 akademik mühür rengi; başlık vurguları, aktif durumlar ve çerçeveler.
- **Destek / Sahiplen CTA:** Sıcak kehribar-terakota (`#C2590C`, hover `#9E4608`) — "Destek Ol", "Sahiplen", "Hızlı Başvur" eylem butonları.
- **Metin:** Derin gece laciverti (`#141829` ana metin, `#475569` ikincil metin).

## Logo Vektörleri & Tipografi
- **SVG Varlıklar:** `public/brand/logo-full.svg` (tam mühür), `public/brand/favicon-mark.svg` & `src/app/icon.svg` (yazısız hayvan silüeti favicon), `public/brand/logo-white.svg` (koyu zemin beyaz versiyon).
- **Fontlar:** Başlıklarda `Fraunces` / `Plus Jakarta Sans`, gövdede `Plus Jakarta Sans`, veri etiketlerinde `IBM Plex Mono`.

## Sahiplendirme Kartı (`AnimalCard`) Disiplini
Kartta yalnızca **en fazla 4 yapılandırılmış veri etiketi** gösterilir (kalabalık yapılmaz), görseller `4:3` (`aspect-[4/3]`) kırpılmış olarak sunulur (Faz 2 hedefi: Cloudflare R2 WebP):
1. **Yaş** (`ageMonths` -> okunabilir Türkçe biçim)
2. **Boyut** (`Küçük Irk`, `Orta Boy` vb.)
3. **Kısırlaştırma** (`Evet` / `Yaşı Küçük - Takip Edilecek` / `Hayır`)
4. **Uyum** (Kedi / köpek / apartman uyum özeti)

## Erişilebilirlik Kontrol Listesi (WCAG 2.2 AA / AAA ≥ 7:1)
- `#141829` on `#F5F7FA`/`#FFFFFF` ve `#242464` on `#FFFFFF` ile AAA kontrast korunur.
- Tüm interaktif öğelerde görünür `:focus-visible` odak halkası kullanın.
- Form alanlarında `<label htmlFor="...">` ve açıklayıcı hata mesajları (`aria-invalid`, `aria-describedby`) sağlayın.
- Yalnızca renkle bilgi vermeyin; durum rozetlerinde mutlaka açıklayıcı metin etiketi kullanın.
