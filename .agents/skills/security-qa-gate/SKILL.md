---
name: security-qa-gate
description: >-
  Birleştirme veya faz geçişi öncesinde OWASP Top 10, KVKK, 2860 sayılı Kanun uyumu,
  TypeScript tip güvenliği ve Playwright E2E/erişilebilirlik doğrulamalarını yürütür.
  Denetleyici ajan veya doğrulama adımı çalıştırıldığında kullanılır.
---

# Güvenlik ve Kalite Kapısı (Salt Okunur Denetim)

## Denetim Adımları
1. **Statik Kontroller:** `npm run typecheck` ve `npm run lint` komutlarının sıfır hata ile geçmesini doğrula.
2. **Gizli Anahtar & Sızdırma Taraması:** Kod içinde hardcoded API key, IBAN gerçek sırrı, `SERVICE_ROLE_KEY` veya istemciye sızan env değişkeni olmadığından emin ol.
3. **Yetki & IDOR Kontrolü:** Üye ve Admin ekranlarında rol kontrollerinin yalnızca UI gizlemesiyle kalmayıp API/RLS katmanında da zorunlu kılındığını kontrol et.
4. **Mevzuat Kontrolü:**
   - Formlarda `/kvkk` aydınlatma metni onayı var mı?
   - Bağış ekranında 2860 sayılı Kanun uyarı ve izin bilgisi görünür mü?
5. **Tarayıcı Akışı (Playwright):**
   - `/sahiplendirme` filtrelerinin ve `/sahiplendirme/[slug]` detay + başvuru formunun çalıştığını doğrula.
   - Var olmayan slug için güvenli 404 ekranının döndüğünü doğrula.
   - `/giris` -> `/hesabim` ve `/admin` rol akışlarını test et.

## Çıktı Biçimi
- Durum: `PASS` veya `FAIL`
- Kritik Bulgular (dosya yolu + satır + düzeltme önerisi)
