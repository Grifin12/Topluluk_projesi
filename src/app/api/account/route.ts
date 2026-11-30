import { z } from "zod";
import {
  userPreferencesSchema,
  userProfileSettingsSchema,
} from "@/lib/schemas/forms";
import { maskPersonName } from "@/lib/security";
import {
  DbProfileRow,
  getServerActorContext,
  jsonNoStore,
  mapProfileRowToUser,
  requireRole,
  requireSupabaseReady,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

const partialPreferencesSchema = z.object({
  preferences: userPreferencesSchema,
});

export async function GET() {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["member", "volunteer", "admin"]);
  if (denied) return denied;

  return jsonNoStore({ ok: true, user: actor.user });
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

  const denied = requireRole(actor, ["member", "volunteer", "admin"]);
  if (denied) return denied;

  try {
    const rawBody: unknown = await request.json();
    const isPrefsOnly =
      typeof rawBody === "object" &&
      rawBody !== null &&
      "preferences" in rawBody &&
      !("fullName" in rawBody);

    let updateData: Record<string, unknown>;
    if (isPrefsOnly) {
      const parsedPrefs = partialPreferencesSchema.safeParse(rawBody);
      if (!parsedPrefs.success) {
        return jsonNoStore(
          {
            ok: false,
            error:
              parsedPrefs.error.issues[0]?.message ??
              "Görünüm tercihleri geçersiz.",
          },
          { status: 400 }
        );
      }
      updateData = { preferences: parsedPrefs.data.preferences };
    } else {
      const parsed = userProfileSettingsSchema.safeParse(rawBody);
      if (!parsed.success) {
        return jsonNoStore(
          {
            ok: false,
            error:
              parsed.error.issues[0]?.message ?? "Profil ayarları geçersiz.",
          },
          { status: 400 }
        );
      }
      const input = parsed.data;
      updateData = {
        full_name: input.fullName,
        phone: input.phone ?? null,
        university_department: input.department ?? null,
        preferences: input.preferences,
      };
    }

    const { data, error } = await actor.supabase!
      .from("profiles")
      .update(updateData)
      .eq("id", actor.user!.id)
      .select(
        "id, email, full_name, phone, university_department, role, preferences, created_at, updated_at"
      )
      .single<DbProfileRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Profil bilgileri güncellenemedi." },
        { status: 400 }
      );
    }

    const user = mapProfileRowToUser({
      ...data,
      email: data.email ?? actor.user!.email,
    });

    await writeSupabaseAuditLog(actor, {
      category: "sistem",
      action: "Üye Profil ve Tercihleri Güncellendi",
      targetSummary: `Üye: ${maskPersonName(user.name)}`,
      severity: "info",
    });

    return jsonNoStore({ ok: true, user });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Profil güncelleme isteği işlenemedi." },
      { status: 400 }
    );
  }
}
