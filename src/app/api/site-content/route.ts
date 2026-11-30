import { DEFAULT_SITE_CONTENT } from "@/config/site";
import { adminSiteContentSchema } from "@/lib/schemas/forms";
import {
  DbSiteSettingsRow,
  getServerActorContext,
  jsonNoStore,
  requireRole,
  requireSupabaseReady,
  resolveSiteSettings,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

export async function GET() {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  try {
    const { data, error } = await actor.supabase!
      .from("site_settings")
      .select("id, site_content, donation_settings")
      .eq("id", "default")
      .maybeSingle<DbSiteSettingsRow>();

    if (error) {
      return jsonNoStore(
        { ok: false, error: "Site içerikleri okunamadı." },
        { status: 500 }
      );
    }

    const { siteContent } = resolveSiteSettings(data ?? null);
    return jsonNoStore({ ok: true, siteContent });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Site içerikleri yüklenemedi." },
      { status: 500 }
    );
  }
}

async function handleSaveSiteContent(request: Request) {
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
    const isReset =
      typeof rawBody === "object" &&
      rawBody !== null &&
      "reset" in rawBody &&
      (rawBody as { reset?: unknown }).reset === true;

    let nextContent = DEFAULT_SITE_CONTENT;
    if (!isReset) {
      const parsed = adminSiteContentSchema.safeParse(rawBody);
      if (!parsed.success) {
        return jsonNoStore(
          {
            ok: false,
            error:
              parsed.error.issues[0]?.message ?? "Site içerik verisi geçersiz.",
          },
          { status: 400 }
        );
      }
      nextContent = parsed.data;
    }

    const { data: existingSettings } = await actor.supabase!
      .from("site_settings")
      .select("id, donation_settings")
      .eq("id", "default")
      .maybeSingle<{ id: string; donation_settings: Record<string, unknown> }>();

    const { error } = await actor.supabase!.from("site_settings").upsert(
      {
        id: "default",
        site_content: nextContent,
        donation_settings: existingSettings?.donation_settings ?? {},
        updated_by: actor.user?.id ?? null,
      },
      { onConflict: "id" }
    );

    if (error) {
      return jsonNoStore(
        { ok: false, error: "Site içerikleri kaydedilemedi." },
        { status: 500 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "icerik",
      action: isReset
        ? "Site İçerikleri Varsayılana Döndürüldü"
        : "Site İçerikleri Güncellendi",
      targetSummary: `${nextContent.feedingPointsCount} besleme noktası · ${nextContent.cityLocation}`,
      severity: "info",
    });

    return jsonNoStore({ ok: true, siteContent: nextContent });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Site içerikleri güncellenemedi." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  return handleSaveSiteContent(request);
}

export async function PUT(request: Request) {
  return handleSaveSiteContent(request);
}
