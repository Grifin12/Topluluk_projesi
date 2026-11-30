import { z } from "zod";
import {
  adminCampaignCreateSchema,
  adminCampaignUpdateSchema,
  adminDonationSettingsSchema,
  donationPreviewToggleSchema,
} from "@/lib/schemas/forms";
import { maskIban } from "@/lib/security";
import {
  CAMPAIGN_SELECT_COLUMNS,
  DbCampaignRow,
  DbSiteSettingsRow,
  getServerActorContext,
  jsonNoStore,
  mapCampaignRowToDomain,
  requireRole,
  requireSupabaseReady,
  resolveSiteSettings,
  slugifyTurkish,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

const campaignPatchSchema = adminCampaignUpdateSchema.and(
  z.object({
    kind: z.literal("campaign").optional(),
    campaignId: z.string().uuid("Geçersiz kampanya kimliği."),
  })
);

const settingsPatchSchema = adminDonationSettingsSchema.extend({
  kind: z.literal("settings"),
});

const previewTogglePatchSchema = donationPreviewToggleSchema.extend({
  kind: z.literal("preview_toggle"),
});

export async function GET() {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  try {
    const [campaignsRes, settingsRes] = await Promise.all([
      actor.supabase!
        .from("donation_campaigns")
        .select(CAMPAIGN_SELECT_COLUMNS)
        .order("created_at", { ascending: true }),
      actor.supabase!
        .from("site_settings")
        .select("id, site_content, donation_settings")
        .eq("id", "default")
        .maybeSingle<DbSiteSettingsRow>(),
    ]);

    if (campaignsRes.error) {
      return jsonNoStore(
        { ok: false, error: "Bağış kampanyaları yüklenemedi." },
        { status: 500 }
      );
    }

    const { donationSettings } = resolveSiteSettings(settingsRes.data ?? null);
    return jsonNoStore({
      ok: true,
      campaigns: (campaignsRes.data ?? []).map((row) =>
        mapCampaignRowToDomain(row as unknown as DbCampaignRow)
      ),
      donationSettings,
    });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Bağış verileri alınamadı." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["admin"]);
  if (denied) return denied;

  try {
    const rawBody: unknown = await request.json();
    const parsed = adminCampaignCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "Kampanya verileri geçersiz.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const baseSlug = slugifyTurkish(input.slug || input.title) || "kampanya";
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const { data, error } = await actor.supabase!
      .from("donation_campaigns")
      .insert({
        slug,
        title: input.title,
        description: input.description,
        permit_reference: input.permitReference,
        category: input.category,
        target_amount_try: input.targetAmountTry,
        collected_amount_try: input.collectedAmountTry,
        is_active: true,
      })
      .select(CAMPAIGN_SELECT_COLUMNS)
      .single<DbCampaignRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Bağış kampanyası oluşturulamadı." },
        { status: 400 }
      );
    }

    const campaign = mapCampaignRowToDomain(data);
    await writeSupabaseAuditLog(actor, {
      category: "bagis",
      action: "Yeni Bağış Kampanyası Oluşturuldu",
      targetSummary: `${campaign.title} (${campaign.permitReference})`,
      severity: "info",
    });

    return jsonNoStore({ ok: true, campaign }, { status: 201 });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Kampanya oluşturulurken hata oluştu." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["admin"]);
  if (denied) return denied;

  try {
    const rawBody: unknown = await request.json();

    if (
      typeof rawBody === "object" &&
      rawBody !== null &&
      "kind" in rawBody &&
      (rawBody as { kind?: unknown }).kind === "preview_toggle"
    ) {
      const parsedToggle = previewTogglePatchSchema.safeParse(rawBody);
      if (!parsedToggle.success) {
        return jsonNoStore(
          {
            ok: false,
            error:
              parsedToggle.error.issues[0]?.message ??
              "Bağış önizleme ayarı geçersiz.",
          },
          { status: 400 }
        );
      }

      const { data: existingSettings } = await actor.supabase!
        .from("site_settings")
        .select("id, site_content, donation_settings")
        .eq("id", "default")
        .maybeSingle<DbSiteSettingsRow>();

      const resolved = resolveSiteSettings(existingSettings ?? null);
      const nextPreviewEnabled = parsedToggle.data.onlineDonationPreviewEnabled;
      const mergedDonationSettings = {
        ...resolved.donationSettings,
        onlineDonationPreviewEnabled: nextPreviewEnabled,
      };

      const { error } = await actor.supabase!.from("site_settings").upsert(
        {
          id: "default",
          site_content: existingSettings?.site_content ?? {},
          donation_settings: mergedDonationSettings,
          updated_by: actor.user?.id ?? null,
        },
        { onConflict: "id" }
      );

      if (error) {
        return jsonNoStore(
          { ok: false, error: "Bağış önizleme ayarı kaydedilemedi." },
          { status: 500 }
        );
      }

      await writeSupabaseAuditLog(actor, {
        category: "bagis",
        action: "Online Bağış Önizleme Görünürlüğü Güncellendi",
        targetSummary: nextPreviewEnabled
          ? "Site içi önizleme: Açık"
          : "Site içi önizleme: Kapalı",
        severity: "warning",
      });

      return jsonNoStore({
        ok: true,
        onlineDonationPreviewEnabled: nextPreviewEnabled,
      });
    }

    if (
      typeof rawBody === "object" &&
      rawBody !== null &&
      "kind" in rawBody &&
      (rawBody as { kind?: unknown }).kind === "settings"
    ) {
      const parsedSettings = settingsPatchSchema.safeParse(rawBody);
      if (!parsedSettings.success) {
        return jsonNoStore(
          {
            ok: false,
            error:
              parsedSettings.error.issues[0]?.message ??
              "Bağış ayarları geçersiz.",
          },
          { status: 400 }
        );
      }

      const { kind: _kind, ...settingsPayload } = parsedSettings.data;
      void _kind;

      const { data: existingSettings } = await actor.supabase!
        .from("site_settings")
        .select("id, site_content, donation_settings")
        .eq("id", "default")
        .maybeSingle<DbSiteSettingsRow>();

      const resolved = resolveSiteSettings(existingSettings ?? null);
      const hasExplicitPreview =
        typeof rawBody === "object" &&
        rawBody !== null &&
        "onlineDonationPreviewEnabled" in rawBody;
      const mergedDonationSettings = {
        ...settingsPayload,
        onlineDonationPreviewEnabled: hasExplicitPreview
          ? settingsPayload.onlineDonationPreviewEnabled
          : resolved.donationSettings.onlineDonationPreviewEnabled,
      };

      const { error } = await actor.supabase!.from("site_settings").upsert(
        {
          id: "default",
          site_content: existingSettings?.site_content ?? {},
          donation_settings: mergedDonationSettings,
          updated_by: actor.user?.id ?? null,
        },
        { onConflict: "id" }
      );

      if (error) {
        return jsonNoStore(
          { ok: false, error: "Bağış ayarları kaydedilemedi." },
          { status: 500 }
        );
      }

      await writeSupabaseAuditLog(actor, {
        category: "bagis",
        action: "2860 & Bağış Hesap Ayarları Güncellendi",
        targetSummary: `IBAN: ${maskIban(mergedDonationSettings.ibanNumber)} · İzin: ${mergedDonationSettings.donationPermitNumber.slice(0, 40)}`,
        severity: "warning",
      });

      return jsonNoStore({
        ok: true,
        donationSettings: mergedDonationSettings,
      });
    }

    const parsedCampaign = campaignPatchSchema.safeParse(rawBody);
    if (!parsedCampaign.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsedCampaign.error.issues[0]?.message ??
            "Kampanya güncelleme verisi geçersiz.",
        },
        { status: 400 }
      );
    }

    const input = parsedCampaign.data;
    const { data, error } = await actor.supabase!
      .from("donation_campaigns")
      .update({
        title: input.title,
        permit_reference: input.permitReference,
        target_amount_try: input.targetAmountTry,
        collected_amount_try: input.collectedAmountTry,
      })
      .eq("id", input.campaignId)
      .select(CAMPAIGN_SELECT_COLUMNS)
      .maybeSingle<DbCampaignRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Kampanya güncellenemedi veya bulunamadı." },
        { status: 404 }
      );
    }

    const campaign = mapCampaignRowToDomain(data);
    await writeSupabaseAuditLog(actor, {
      category: "bagis",
      action: "Bağış Kampanyası Güncellendi",
      targetSummary: `${campaign.title} (${campaign.collectedAmountTry}/${campaign.targetAmountTry} TL)`,
      severity: "info",
    });

    return jsonNoStore({ ok: true, campaign });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Bağış güncellemesi işlenemedi." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["admin"]);
  if (denied) return denied;

  try {
    const url = new URL(request.url);
    let campaignId =
      url.searchParams.get("campaignId") ?? url.searchParams.get("id");
    if (!campaignId) {
      const rawBody: unknown = await request.json().catch(() => null);
      if (
        typeof rawBody === "object" &&
        rawBody !== null &&
        "campaignId" in rawBody
      ) {
        campaignId = String((rawBody as { campaignId?: unknown }).campaignId ?? "");
      }
    }

    if (!campaignId || !z.string().uuid().safeParse(campaignId).success) {
      return jsonNoStore(
        { ok: false, error: "Geçersiz kampanya kimliği." },
        { status: 400 }
      );
    }

    const { data, error } = await actor.supabase!
      .from("donation_campaigns")
      .delete()
      .eq("id", campaignId)
      .select("id, title")
      .maybeSingle<{ id: string; title: string }>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Kampanya silinemedi veya bulunamadı." },
        { status: 404 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "bagis",
      action: "Bağış Kampanyası Silindi",
      targetSummary: data.title,
      severity: "warning",
    });

    return jsonNoStore({ ok: true });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Kampanya silinirken hata oluştu." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["admin"]);
  if (denied) return denied;

  try {
    const rawBody: unknown = await request.json();
    const parsedSettings = adminDonationSettingsSchema.safeParse(rawBody);
    if (!parsedSettings.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsedSettings.error.issues[0]?.message ??
            "Bağış ayarları geçersiz.",
        },
        { status: 400 }
      );
    }

    const settingsPayload = parsedSettings.data;
    const { data: existingSettings } = await actor.supabase!
      .from("site_settings")
      .select("id, site_content, donation_settings")
      .eq("id", "default")
      .maybeSingle<DbSiteSettingsRow>();

    const resolved = resolveSiteSettings(existingSettings ?? null);
    const hasExplicitPreview =
      typeof rawBody === "object" &&
      rawBody !== null &&
      "onlineDonationPreviewEnabled" in rawBody;
    const mergedDonationSettings = {
      ...settingsPayload,
      onlineDonationPreviewEnabled: hasExplicitPreview
        ? settingsPayload.onlineDonationPreviewEnabled
        : resolved.donationSettings.onlineDonationPreviewEnabled,
    };

    const { error } = await actor.supabase!.from("site_settings").upsert(
      {
        id: "default",
        site_content: existingSettings?.site_content ?? {},
        donation_settings: mergedDonationSettings,
        updated_by: actor.user?.id ?? null,
      },
      { onConflict: "id" }
    );

    if (error) {
      return jsonNoStore(
        { ok: false, error: "Bağış ayarları kaydedilemedi." },
        { status: 500 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "bagis",
      action: "2860 & Bağış Hesap Ayarları Güncellendi",
      targetSummary: `IBAN: ${maskIban(mergedDonationSettings.ibanNumber)} · İzin: ${mergedDonationSettings.donationPermitNumber.slice(0, 40)}`,
      severity: "warning",
    });

    return jsonNoStore({ ok: true, donationSettings: mergedDonationSettings });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Bağış ayarları güncellenemedi." },
      { status: 400 }
    );
  }
}
