# Tasarım Dili ve `@ui-designer` Kuralları — Ege Üniversitesi Hayvan Hakları Topluluğu (2017)

Bu kural dosyası, **Ege Üniversitesi Hayvan Hakları Topluluğu** web arayüzünün resmi dairesel mühür logosundan (2017) türetilen renk, vektör logo, tipografi ve bileşen disiplinini tanımlar.

## 1. Logo Kaynaklı Renk Sistemi
| Rol | Hex Kodu | Kullanım Alanı |
| --- | --- | --- |
| **Logo Lacivert** | `#242464` | Ana kurumsal kimlik, başlık vurguları, aktif durumlar, birincil bağlantılar, ikincil çerçeveler |
| **Zemin** | `#F5F7FA` | Ana sayfa arka planı ve ikincil bölümler (yüzey kartları `#FFFFFF` ile ayrışır) |
| **Destek CTA** | `#C2590C` | "Destek Ol", "Sahiplen", "Hızlı Başvur" ana eylem butonları (hover: `#9E4608`) |
| **Metin** | `#141829` | Birincil gövde ve başlık metinleri (`#475569` ikincil, `#FFFFFF` koyu zemin üstü) |

> **Kontrast Notu (WCAG 2.2 AA / AAA ≥ 7:1):**
> - `#141829` metin `#F5F7FA` ve `#FFFFFF` üzerinde **> 14:1** (WCAG AAA) kontrast sağlar.
> - `#242464` logo laciverdi `#FFFFFF` üzerinde **> 12:1** (WCAG AAA) kontrast sağlar.
> - `#C2590C` turuncu/terakota zemin üzerinde beyaz (`#FFFFFF`) metin kullanıldığında kalın/büyük etiket veya `#9E4608` hover tonu ile AA/AAA okunurluk korunur; açık amber rozetlerde (`#FFF4EB`) mutlaka koyu `#7C2D12` / `#141829` metin kullanılır.

## 2. Logo Teknik Gereksinimleri (SVG & Favicon)
Mevcut kaynak 150×150 px düşük çözünürlüklü JPEG olduğu için retina ekranlarda bulanıklaşır. Tüm arayüzlerde yalnızca vektör varlıklar kullanılır:
1. **Tam Dairesel Mühür (SVG):** `public/brand/logo-full.svg` (`#242464` çift halkalı akademik mühür + "Hayvan Hakları Topluluğu / Ege Üniversitesi / 2017").
2. **Yazısız Favicon İşareti (16px/32px):** `public/brand/favicon-mark.svg` ve `src/app/icon.svg` — küçük boyutlarda okunaklı kalması için dairesel yazı ve "2017" çıkarılmış, yalnızca iç hayvan silüetlerini (köpek, kedi, kuşlar ve negatif alan tavşan/küçük canlılar) içeren varyant.
3. **Koyu Zemin Tek Renkli Beyaz Versiyon:** `public/brand/logo-white.svg` (`#FFFFFF`) — koyu lacivert (`#141829` / `#242464`) footer ve koyu panellerde kullanılır.

## 3. Tipografi Kuralları
- **Başlıklar (`--font-display`):** `Fraunces` (akademik mühür mirası) ve/veya `Plus Jakarta Sans`.
- **Gövde Metinleri (`--font-sans`):** `Plus Jakarta Sans`.
- **Veri Etiketleri, Tarih, IBAN, İzin No (`--font-mono`):** `IBM Plex Mono`.

## 4. Sahiplendirme Kartı (`AnimalCard`) Bileşen Disiplini
- **Görsel Oranı:** `4:3` kırpılmış (`aspect-[4/3]`) görseller; Faz 2'de Cloudflare R2 üzerinden **WebP** formatında sunulur.
- **Maksimum 4 Yapılandırılmış Etiket:** Kart üzerinde kalabalığı önlemek için en fazla 4 yapılandırılmış veri etiketi yer alır:
  1. **Yaş**
  2. **Boyut**
  3. **Kısırlaştırma**
  4. **Uyum** (ör. kedi/köpek/apartman uyumu özeti)
- **Erişilebilirlik:** Klavye ile tam gezilebilirlik, görünür `2px` `#242464` veya `#C2590C` odak halkası (`focus-visible`), `>= 44x44px` dokunma hedefleri ve yüksek kontrast.
