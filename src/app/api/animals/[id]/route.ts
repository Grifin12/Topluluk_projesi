import { z } from "zod";
import { adminAnimalSchema } from "@/lib/schemas/forms";
import {
  ANIMAL_SELECT_COLUMNS,
  DbAnimalRow,
  getServerActorContext,
  jsonNoStore,
  mapAnimalRowToDomain,
  requireRole,
  requireSupabaseReady,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

const uuidSchema = z.string().uuid("Geçersiz ilan kimliği.");
const statusOnlySchema = z.object({
  status: z.enum(["hazir", "acil", "tedavide", "yuva_buldu"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["volunteer", "admin"]);
  if (denied) return denied;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz ilan kimliği." },
      { status: 400 }
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const isStatusOnly =
      typeof rawBody === "object" &&
      rawBody !== null &&
      Object.keys(rawBody).length === 1 &&
      "status" in rawBody;

    let updatePayload: Record<string, unknown>;
    let auditAction = "Hayvan İlanı Güncellendi";

    if (isStatusOnly) {
      const parsedStatus = statusOnlySchema.safeParse(rawBody);
      if (!parsedStatus.success) {
        return jsonNoStore(
          { ok: false, error: "Geçersiz ilan durumu." },
          { status: 400 }
        );
      }
      updatePayload = { status: parsedStatus.data.status };
      auditAction = "Hayvan İlan Durumu Güncellendi";
    } else {
      const parsed = adminAnimalSchema.safeParse(rawBody);
      if (!parsed.success) {
        return jsonNoStore(
          {
            ok: false,
            error:
              parsed.error.issues[0]?.message ?? "Güncelleme verileri geçersiz.",
          },
          { status: 400 }
        );
      }
      const input = parsed.data;
      const gallery =
        input.galleryUrls && input.galleryUrls.length > 0
          ? input.galleryUrls
          : undefined;
      updatePayload = {
        name: input.name,
        species: input.species,
        age_months: input.ageMonths,
        gender: input.gender,
        size_label: input.sizeLabel,
        location_note: input.locationNote,
        sterilized: input.sterilized,
        vaccinated: input.vaccinated,
        vaccines: input.vaccines ?? [],
        has_microchip: input.hasMicrochip ?? false,
        has_passport: input.hasPassport ?? false,
        energy_level: input.energyLevel ?? "orta",
        special_care_note: input.specialCareNote ?? null,
        cat_friendly: input.catFriendly,
        dog_friendly: input.dogFriendly,
        apartment_friendly: input.apartmentFriendly,
        status: input.status,
        temperament_summary: input.temperamentSummary,
        story: input.story,
        ...(gallery
          ? { image_url: gallery[0], gallery_urls: gallery }
          : {}),
      };
    }

    const { data, error } = await actor.supabase!
      .from("animals")
      .update(updatePayload)
      .eq("id", id)
      .select(ANIMAL_SELECT_COLUMNS)
      .maybeSingle<DbAnimalRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "İlan güncellenemedi veya bulunamadı." },
        { status: 404 }
      );
    }

    const animal = mapAnimalRowToDomain(data);
    await writeSupabaseAuditLog(actor, {
      category: "sahiplendirme",
      action: auditAction,
      targetSummary: `${animal.name} (${animal.status})`,
      severity: "info",
    });

    return jsonNoStore({ ok: true, animal });
  } catch {
    return jsonNoStore(
      { ok: false, error: "İlan güncelleme isteği işlenemedi." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz ilan kimliği." },
      { status: 400 }
    );
  }

  try {
    const { data, error } = await actor.supabase!
      .from("animals")
      .delete()
      .eq("id", id)
      .select("id, name, slug")
      .maybeSingle<{ id: string; name: string; slug: string }>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "İlan silinemedi veya bulunamadı." },
        { status: 404 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "sahiplendirme",
      action: "Hayvan İlanı Silindi",
      targetSummary: `${data.name} (${data.slug})`,
      severity: "warning",
    });

    return jsonNoStore({ ok: true });
  } catch {
    return jsonNoStore(
      { ok: false, error: "İlan silme işlemi tamamlanamadı." },
      { status: 500 }
    );
  }
}
