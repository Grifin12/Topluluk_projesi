import { expect, test } from "@playwright/test";

test.describe("Ege HHT Faz-2 E2E & Erişilebilirlik Doğrulaması", () => {
  test("Anasayfa skip-link görünürlüğü ve sıfır konsol/sayfa hatası", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.goto("/");

    const skipLink = page.locator('a[href="#main-content"]');
    await expect(skipLink).toHaveText("İçeriğe atla");
    await skipLink.focus();
    await expect(skipLink).toBeVisible();

    await expect(page.locator("#main-content")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("Sahiplendirme filtreleme, detay sayfası geçişi ve ön başvuru formu doğrulaması", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.goto("/sahiplendirme");
    await page.waitForLoadState("networkidle");

    const speciesSelect = page.locator("#filter-species");
    const searchInput = page.locator("#search-animal");
    await expect(speciesSelect).toBeVisible();
    await expect(searchInput).toBeVisible();

    await speciesSelect.selectOption("kedi");
    await expect(speciesSelect).toHaveValue("kedi");
    await searchInput.fill("Fındık");
    await expect(searchInput).toHaveValue("Fındık");

    // Filtreyi temizleyip mevcut ilanları (varsa) kontrol et
    await speciesSelect.selectOption("all");
    await searchInput.fill("");

    const detailLinks = page.locator(
      'a[href^="/sahiplendirme/"]:not([href="/sahiplendirme-talebi"]):not([href="/sahiplendirme-basvurusu"])'
    );
    const linkCount = await detailLinks.count();

    if (linkCount > 0) {
      await detailLinks.first().click();
      await expect(page).toHaveURL(/\/sahiplendirme\/[^/]+$/);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      const appSection = page.locator("#on-basvuru-penceresi");
      await expect(appSection).toBeVisible();

      const submitBtn = appSection.getByRole("button", {
        name: "Ön Başvuruyu Gönder",
      });
      if ((await submitBtn.count()) > 0) {
        await submitBtn.click();
        await expect(appSection.getByRole("alert").first()).toBeVisible();
      } else {
        await expect(
          appSection.getByText(/Başvuru Takibi İçin Üye Girişi Gerekir/i)
        ).toBeVisible();
      }
    } else {
      await expect(
        page.getByText(/Seçtiğiniz kriterlere uygun dostumuz bulunamadı/i)
      ).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("Var olmayan hayvan slug'ı için güvenli bulunamadı ekranı", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/sahiplendirme/olmayan-hayvan-999");

    await expect(
      page.getByRole("heading", { name: /Aradığınız ilan bulunamadı/i })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Sahiplendirme Sayfasına Dön" })
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("Bağış sayfasında 2860 izin bandı ve Aktif Destek Fonları görünürlüğü", async ({
    page,
  }) => {
    await page.goto("/bagis");
    await page.waitForLoadState("networkidle");

    await expect(
      page.getByText("2860 Sayılı Yardım Toplama Kanunu Bilgilendirmesi")
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: /Resmi IBAN Bilgisi/i })
    ).toBeVisible();

    const simToggle = page.getByRole("button", {
      name: /Opsiyonel İleriki Aşama Önizlemesi|Site İçi Bağış/i,
    });
    if ((await simToggle.count()) > 0) {
      await simToggle.click();
      await expect(page.locator("#donation-kvkk")).toBeVisible();
      await expect(page.locator('form a[href="/kvkk"]')).toBeVisible();
    } else {
      await expect(page.locator("#donation-kvkk")).toHaveCount(0);
    }
  });

  test("Admin yetkisiz erişim yönlendirmesi ve demo-role 403 koruması", async ({
    page,
    request,
  }) => {
    await page.goto("/admin");

    await expect(page).toHaveURL(/\/giris\?next=(?:\/|%2F)admin$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Üye Girişi ve Kayıt/i,
      })
    ).toBeVisible();

    const demoRoleRes = await request.post("/api/demo-role", {
      data: { role: "admin" },
    });
    expect(demoRoleRes.status()).toBe(403);
  });

  test("Hızlı başvuru modalı Escape ile kapanır veya iletişim form doğrulaması çalışır", async ({
    page,
  }) => {
    await page.goto("/sahiplendirme");
    await page.waitForLoadState("networkidle");

    const adoptButtons = page.getByRole("button", { name: "Sahiplen" });
    if ((await adoptButtons.count()) > 0) {
      await adoptButtons.first().click();

      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    } else {
      await page.goto("/iletisim");
      await page.getByRole("button", { name: "Mesajı Gönder" }).click();
      await expect(page.getByRole("alert").first()).toBeVisible();
    }
  });
});
