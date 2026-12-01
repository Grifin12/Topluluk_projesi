import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isDemoAuthEnabled,
  signDemoRoleToken,
  verifyDemoRoleToken,
} from "@/lib/demo-auth";
import { formatLocalAuditTimestamp } from "@/lib/formatters";
import { buildR2PresignPayload } from "@/lib/image-upload";
import {
  adminCampaignCreateSchema,
  adminCampaignUpdateSchema,
  adminDonationSettingsSchema,
  donationIntentSchema,
  donationPreviewToggleSchema,
  kvkkDeletionRequestSchema,
  rehomingRequestSchema,
} from "@/lib/schemas/forms";
import {
  isValidTurkishIban,
  maskEmailAddress,
  maskPersonName,
  parseSafeHttpUrl,
  parseSafeImageSource,
} from "@/lib/security";
import { resolveSiteUrl } from "@/lib/site-url";
import {
  resolveSiteSettings,
  verifySameOrigin,
} from "@/services/supabase-repository";

describe("security helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("validates Turkish IBAN with ISO 7064 Mod-97 checksum", () => {
    expect(isValidTurkishIban("TR33 0006 1005 1978 6457 8413 26")).toBe(true);
    expect(isValidTurkishIban("TR330006100519786457841326")).toBe(true);
    // Placeholder / wrong check digits must fail Mod-97
    expect(isValidTurkishIban("TR00 0000 0000 0000 0000 0000 00")).toBe(false);
    expect(isValidTurkishIban("TR34 0006 1005 1978 6457 8413 26")).toBe(false);
    expect(isValidTurkishIban("DE89 3704 0044 0532 0130 00")).toBe(false);
  });

  it("masks short and multi-word person names safely", () => {
    expect(maskPersonName("Can")).toBe("C**");
    expect(maskPersonName("Al")).toBe("A*");
    expect(maskPersonName("A")).toBe("*");
    expect(maskPersonName("Can Demir")).toBe("C** Dem***");
    expect(maskPersonName("Zeynep Kaya")).toBe("Zey*** Kay***");
    expect(maskPersonName("   ")).toBe("Anonim");
  });

  it("masks both local part and domain in email addresses", () => {
    expect(maskEmailAddress("ozzy@ege.edu.tr")).toBe("oz***@e***.edu.tr");
    expect(maskEmailAddress("o@gmail.com")).toBe("o***@g***.com");
    expect(maskEmailAddress("can@ornek.org")).toBe("c***@o***.org");
    expect(maskEmailAddress("invalid")).toBe("***");
  });

  it("allows https URLs, restricts http to localhost/127.0.0.1 in dev/test, and blocks all http in production", () => {
    expect(parseSafeHttpUrl("https://www.mamakumbarasi.com/ege")).toBe(
      "https://www.mamakumbarasi.com/ege"
    );
    expect(parseSafeHttpUrl("http://localhost:3000/bagis")).toBe(
      "http://localhost:3000/bagis"
    );
    expect(parseSafeHttpUrl("http://127.0.0.1:8080/test")).toBe(
      "http://127.0.0.1:8080/test"
    );
    expect(parseSafeHttpUrl("http://example.com/bagis")).toBeNull();
    expect(parseSafeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(parseSafeHttpUrl("https://user:pass@example.com")).toBeNull();

    vi.stubEnv("NODE_ENV", "production");
    expect(parseSafeHttpUrl("http://localhost:3000/bagis")).toBeNull();
    expect(parseSafeHttpUrl("http://127.0.0.1:8080/test")).toBeNull();
    expect(parseSafeHttpUrl("https://www.mamakumbarasi.com/ege")).toBe(
      "https://www.mamakumbarasi.com/ege"
    );
  });

  it("supports NEXT_PUBLIC_R2_PUBLIC_BASE_URL origin and https in parseSafeImageSource", () => {
    vi.stubEnv("NEXT_PUBLIC_R2_PUBLIC_BASE_URL", "https://media.egehht.org");
    expect(
      parseSafeImageSource("https://media.egehht.org/animals/ozzy.webp")
    ).toBe("https://media.egehht.org/animals/ozzy.webp");
    expect(parseSafeImageSource("/images/pets/ozzy.svg")).toBe(
      "/images/pets/ozzy.svg"
    );
    expect(parseSafeImageSource("https://cdn.example.com/photo.jpg")).toBe(
      "https://cdn.example.com/photo.jpg"
    );
    expect(parseSafeImageSource("http://evil.example.com/photo.jpg")).toBeNull();
  });
});

describe("Zod form schemas", () => {
  it("requires kvkkConsent in donationIntentSchema", () => {
    const base = {
      frequency: "tek_sefer",
      fund: "mama",
      amountTry: 250,
      donorName: "Ayşe Yılmaz",
      donorEmail: "ayse@ege.edu.tr",
    };
    expect(donationIntentSchema.safeParse(base).success).toBe(false);
    expect(
      donationIntentSchema.safeParse({ ...base, kvkkConsent: false }).success
    ).toBe(false);
    expect(
      donationIntentSchema.safeParse({ ...base, kvkkConsent: true }).success
    ).toBe(true);
  });

  it("enforces collectedAmountTry <= targetAmountTry in campaign schemas", () => {
    const valid = {
      title: "Kış Mama Fonu",
      permitReference: "2026/01",
      targetAmountTry: 10000,
      collectedAmountTry: 8500,
    };
    expect(adminCampaignUpdateSchema.safeParse(valid).success).toBe(true);
    expect(
      adminCampaignUpdateSchema.safeParse({
        ...valid,
        collectedAmountTry: 10001,
      }).success
    ).toBe(false);

    expect(
      adminCampaignCreateSchema.safeParse({
        ...valid,
        description: "Kampüs besleme noktaları için kış dönemi mama desteği.",
        category: "mama",
      }).success
    ).toBe(true);
  });

  it("allows ageMonths = 0 and galleryUrls in rehomingRequestSchema", () => {
    const res = rehomingRequestSchema.safeParse({
      ownerName: "Ayşe Yılmaz",
      ownerEmail: "ayse@ege.edu.tr",
      ownerPhone: "555 222 33 44",
      animalName: "Badem",
      species: "kedi",
      ageMonths: 0,
      gender: "disi",
      sizeLabel: "Yavru",
      locationNote: "Bornova",
      sterilized: false,
      vaccinated: false,
      catFriendly: true,
      dogFriendly: true,
      apartmentFriendly: true,
      urgency: "acil",
      rehomingReason: "Bahçede annesiz bulunan yavruya acil yuva arıyoruz.",
      temperamentSummary: "Uysal ve süt içmeye alışık",
      story: "Kampüs bahçesinde bulundu, sağlık kontrolünden geçti.",
      galleryUrls: ["/images/pets/pamuk.svg"],
      kvkkConsent: true,
    });
    expect(res.success).toBe(true);
  });

  it("validates kvkkDeletionRequestSchema safely", () => {
    expect(kvkkDeletionRequestSchema.safeParse({}).success).toBe(true);
    expect(
      kvkkDeletionRequestSchema.safeParse({ reason: "Hesabımı kapatmak istiyorum." })
        .success
    ).toBe(true);
    expect(
      kvkkDeletionRequestSchema.safeParse({ reason: "<script>alert(1)</script>" })
        .success
    ).toBe(false);
  });

  it("validates donationPreviewToggleSchema and adminDonationSettingsSchema preview flag", () => {
    expect(
      donationPreviewToggleSchema.safeParse({
        onlineDonationPreviewEnabled: false,
      }).success
    ).toBe(true);
    expect(
      donationPreviewToggleSchema.safeParse({
        onlineDonationPreviewEnabled: "true",
      }).success
    ).toBe(false);

    const baseSettings = {
      donationPlatformUrl: "https://www.mamakumbarasi.com/ege",
      donationPlatformLabel: "MamaKumbarası EÜ HHT",
      ibanNumber: "TR33 0006 1005 1978 6457 8413 26",
      ibanAccountHolder: "Ege Hayvan Hakları Topluluğu",
      bankName: "Örnek Kamu Bankası",
      donationPermitNumber: "Valilik İzni 2026/01",
    };

    const defaulted = adminDonationSettingsSchema.safeParse(baseSettings);
    expect(defaulted.success).toBe(true);
    if (defaulted.success) {
      expect(defaulted.data.onlineDonationPreviewEnabled).toBe(false);
    }

    const explicitTrue = adminDonationSettingsSchema.safeParse({
      ...baseSettings,
      onlineDonationPreviewEnabled: true,
    });
    expect(explicitTrue.success).toBe(true);
    if (explicitTrue.success) {
      expect(explicitTrue.data.onlineDonationPreviewEnabled).toBe(true);
    }
  });
});

describe("demo-auth & formatters", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("disables demo auth unless ENABLE_DEMO_AUTH === 'true', non-production, and Supabase unconfigured", async () => {
    vi.stubEnv("ENABLE_DEMO_AUTH", "false");
    expect(isDemoAuthEnabled()).toBe(false);
    await expect(signDemoRoleToken("admin")).rejects.toThrow();
    expect(await verifyDemoRoleToken("admin.123.abc")).toBe("guest");

    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ENABLE_DEMO_AUTH", "true");
    expect(isDemoAuthEnabled()).toBe(false);

    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key-value");
    expect(isDemoAuthEnabled()).toBe(false);
  });

  it("rejects signing in production or with short (<32 chars) DEMO_SESSION_SECRET", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ENABLE_DEMO_AUTH", "true");
    vi.stubEnv("DEMO_SESSION_SECRET", "");
    await expect(signDemoRoleToken("admin")).rejects.toThrow();

    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEMO_AUTH", "true");
    vi.stubEnv("DEMO_SESSION_SECRET", "short-secret-under-32-chars");
    await expect(signDemoRoleToken("admin")).rejects.toThrow();
    expect(await verifyDemoRoleToken("admin.123.abc")).toBe("guest");
  });

  it("blocks future-dated tokens (issuedAt > Date.now())", async () => {
    vi.stubEnv("ENABLE_DEMO_AUTH", "true");
    vi.stubEnv(
      "DEMO_SESSION_SECRET",
      "test-secret-key-for-vitest-at-least-32-chars"
    );

    vi.useFakeTimers();
    const futureTime = new Date("2026-12-01T12:00:00Z");
    vi.setSystemTime(futureTime);
    const futureToken = await signDemoRoleToken("admin");

    // Move clock back so token's issuedAt is in the future relative to Date.now()
    vi.setSystemTime(new Date("2026-11-29T12:00:00Z"));
    expect(await verifyDemoRoleToken(futureToken)).toBe("guest");

    // When clock catches up, valid token verifies cleanly
    vi.setSystemTime(new Date("2026-12-01T12:05:00Z"));
    expect(await verifyDemoRoleToken(futureToken)).toBe("admin");
  });

  it("formats local audit timestamps consistently as YYYY-MM-DD HH:mm", () => {
    const sample = new Date(2026, 10, 29, 0, 15);
    expect(formatLocalAuditTimestamp(sample)).toBe("2026-11-29 00:15");
  });

  it("builds /api/media/presign payload matching backend Zod schema", () => {
    const payload = buildR2PresignPayload(
      { type: "image/webp", size: 245_000 },
      "animals"
    );
    expect(payload).toEqual({
      mimeType: "image/webp",
      sizeBytes: 245_000,
      folder: "animals",
    });
  });

  it("resolves site URL dynamically for local requests and rejects untrusted prod hosts", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(resolveSiteUrl(new Headers({ host: "localhost:3000" }))).toBe(
      "http://localhost:3000"
    );
    expect(resolveSiteUrl(new Headers({ host: "169.254.89.69:3000" }))).toBe(
      "http://169.254.89.69:3000"
    );

    vi.stubEnv("NODE_ENV", "production");
    expect(resolveSiteUrl(new Headers({ host: "evil.example.com" }))).toBe(
      "http://localhost:3000"
    );
    expect(resolveSiteUrl(new Headers({ host: "localhost:3000" }))).toBe(
      "http://localhost:3000"
    );

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://topluluk.ornek.org/");
    expect(resolveSiteUrl(new Headers({ host: "localhost:3000" }))).toBe(
      "https://topluluk.ornek.org"
    );
  });

  it("enforces same-origin and production protocol checks in verifySameOrigin", () => {
    vi.stubEnv("NODE_ENV", "production");

    // Reject cross-site and same-site Sec-Fetch-Site
    expect(
      verifySameOrigin(
        new Request("https://topluluk.ornek.org/api/test", {
          headers: {
            host: "topluluk.ornek.org",
            origin: "https://topluluk.ornek.org",
            "sec-fetch-site": "cross-site",
          },
        })
      )
    ).toBe(false);
    expect(
      verifySameOrigin(
        new Request("https://topluluk.ornek.org/api/test", {
          headers: {
            host: "topluluk.ornek.org",
            origin: "https://topluluk.ornek.org",
            "sec-fetch-site": "same-site",
          },
        })
      )
    ).toBe(false);

    // Allow http://127.0.0.1 in production (e.g., local next start / Playwright)
    expect(
      verifySameOrigin(
        new Request("http://127.0.0.1:3177/api/test", {
          headers: {
            host: "127.0.0.1:3177",
            origin: "http://127.0.0.1:3177",
            "sec-fetch-site": "same-origin",
          },
        })
      )
    ).toBe(true);

    // Reject http:// on non-localhost in production
    expect(
      verifySameOrigin(
        new Request("http://topluluk.ornek.org/api/test", {
          headers: {
            host: "topluluk.ornek.org",
            origin: "http://topluluk.ornek.org",
          },
        })
      )
    ).toBe(false);

    // Allow https:// on matching host in production
    expect(
      verifySameOrigin(
        new Request("https://topluluk.ornek.org/api/test", {
          headers: {
            host: "topluluk.ornek.org",
            origin: "https://topluluk.ornek.org",
            "x-forwarded-proto": "https",
          },
        })
      )
    ).toBe(true);
  });

  it("validates and allowlists site_settings JSONB in resolveSiteSettings", () => {
    const resolved = resolveSiteSettings({
      id: "default",
      site_content: {
        feedingPointsCount: 24,
        contactEmail: "not-an-email",
        extraEvilField: "<script>alert(1)</script>",
      } as never,
      donation_settings: {
        ibanNumber: "",
        donationPlatformUrl: "javascript:alert(1)",
        bankName: "Ziraat Bankası",
        onlineDonationPreviewEnabled: true,
        unexpectedKey: "should-be-stripped",
      } as never,
    });

    expect(resolved.siteContent.feedingPointsCount).toBe(24);
    expect(resolved.siteContent.contactEmail).toBe("euhayvanhaklari@gmail.com");
    expect("extraEvilField" in resolved.siteContent).toBe(false);

    expect(resolved.donationSettings.bankName).toBe("Ziraat Bankası");
    expect(resolved.donationSettings.onlineDonationPreviewEnabled).toBe(true);
    expect(resolved.donationSettings.donationPlatformUrl).toContain("https://");
    expect("unexpectedKey" in resolved.donationSettings).toBe(false);
  });
});
