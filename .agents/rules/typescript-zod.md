# TypeScript, Next.js App Router ve Zod Kuralları

Bu kural dosyası `src/**/*.ts` ve `src/**/*.tsx` dosyaları üzerinde çalışırken geçerlidir.

1. **Strict TypeScript:** `any`, `@ts-ignore` ve güvensiz tip zorlamaları (`as Foo` yerine tip koruyucu veya Zod `safeParse`) kullanmayın.
2. **Sunucu / İstemci Ayrımı:** Varsayılan olarak Next.js Server Components kullanın. Yalnızca tarayıcı etkileşimi, `useState`/`useEffect` veya `localStorage` gerektiren yaprak bileşenlere `"use client"` ekleyin.
3. **Veri Doğrulama:** Her kullanıcı formu (sahiplendirme başvurusu, iletişim, bağış niyeti, admin ilan formu) `src/lib/schemas/` altında tanımlı ortak Zod şemalarını kullanmalıdır.
4. **Hata Yönetimi:** Dinamik rotalarda kayıt bulunamadığında `notFound()` çağrılmalı ve kullanıcı dostu Türkçe geri dönüş ekranı gösterilmelidir.
5. **Sabit Veri İzolasyonu:** Ön taslak aşamasında örnek veriler `src/data/` altında tutulur; UI bileşenleri veri kaynağına doğrudan bağımlı olmamalıdır ki Faz 2'de Supabase servis katmanına geçiş kolay olsun.
