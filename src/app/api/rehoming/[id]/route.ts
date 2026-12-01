import { z } from "zod";
import {
  hasDangerousInjectionPattern,
  sanitizeSafeText,
} from "@/lib/security";
import {
  ANIMAL_SELECT_COLUMNS,
  DbAnimalRow,
  DbRehomingRequestRow,
  getServerActorContext,
  jsonNoStore,
  mapAnimalRowToDomain,
  mapRehomingRowToDomain,
  REHOMING_SELECT_COLUMNS,
  requireRole,
  requireSupabaseReady,
  slugifyTurkish,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

const uuidSchema = z.string().uuid("Geçersiz talep kimliği.");

const reviewRehomingSchema = z.object({
  status: z.enum(["incelemede", "yayinlandi", "reddedildi"]),
  reviewerNote: z
    .string()
    .transform(sanitizeSafeText)
    .refine((val) => !hasDangerousInjectionPattern(val), {
      message: "Değerlendirme notunda HTML/betik etiketlerine izin verilmez.",
    })
    .refine((val) => val.length <= 500, {
      message: "Değerlendirme notu en fazla 500 karakter olabilir.",
    })
    .optional(),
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
      { ok: false, error: "Geçersiz talep kimliği." },
      { status: 400 }
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = reviewRehomingSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "Değerlendirme verisi geçersiz.",
        },
        { status: 400 }
      );
    }

    const { status, reviewerNote } = parsed.data;
    if (actor.role === "volunteer" && status !== "incelemede") {
      return jsonNoStore(
        {
          ok: false,
          error:
            "Yuva arama talebini ilana dönüştürme veya reddetme yetkisi yalnızca Admin rolüne aittir.",
        },
        { status: 403 }
      );
    }

    const { data: existing } = await actor.supabase!
      .from("rehoming_requests")
      .select(REHOMING_SELECT_COLUMNS)
      .eq("id", id)
      .maybeSingle<DbRehomingRequestRow>();

    if (!existing) {
      return jsonNoStore(
        { ok: false, error: "Yuva arama talebi bulunamadı." },
        { status: 404 }
      );
    }

    if (actor.role === "volunteer" && existing.status !== "incelemede") {
      return jsonNoStore(
        {
          ok: false,
          error:
            "Sonuçlandırılmış yuva talepleri gönüllü tarafından değiştirilemez.",
        },
        { status: 403 }
      );
    }

    let publishedAnimal = undefined;
    let publishedSlug = existing.published_animal_slug ?? null;
    let createdAnimalId: string | null = null;

    if (status === "yayinlandi" && !publishedSlug) {
      const baseSlug = slugifyTurkish(existing.animal_name) || "yuva-dostu";
      const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
      const fallbackImg = "/brand/favicon-mark.svg";
      const gallery =
        existing.gallery_urls && existing.gallery_urls.length > 0
          ? existing.gallery_urls
          : [fallbackImg];

      const { data: insertedAnimal, error: animalErr } = await actor.supabase!
        .from("animals")
        .insert({
          slug,
          name: existing.animal_name,
          species: existing.species,
          age_months: existing.age_months,
          gender: existing.gender,
          size_label: existing.size_label,
          location_note: existing.location_note,
          sterilized: existing.sterilized,
          vaccinated: existing.vaccinated,
          vaccines: existing.vaccines ?? [],
          has_microchip: existing.has_microchip ?? false,
          has_passport: existing.has_passport ?? false,
          energy_level: existing.energy_level ?? "orta",
          special_care_note: existing.special_care_note ?? null,
          cat_friendly: existing.cat_friendly,
          dog_friendly: existing.dog_friendly,
          apartment_friendly: existing.apartment_friendly,
          temperament_summary: existing.temperament_summary,
          story: `${existing.story} (Topluluk üzerinden gelen sahiplendirme talebi)`,
          status: existing.urgency === "acil" ? "acil" : "hazir",
          image_url: gallery[0],
          gallery_urls: gallery,
          created_by: actor.user?.id ?? null,
        })
        .select(ANIMAL_SELECT_COLUMNS)
        .single<DbAnimalRow>();

      if (animalErr || !insertedAnimal) {
        return jsonNoStore(
          { ok: false, error: "Talep ilana dönüştürülürken hata oluştu." },
          { status: 500 }
        );
      }

      createdAnimalId = insertedAnimal.id;
      publishedSlug = insertedAnimal.slug;
      publishedAnimal = mapAnimalRowToDomain(insertedAnimal);
    }

    let updateQuery = actor.supabase!
      .from("rehoming_requests")
      .update({
        status,
        ...(reviewerNote !== undefined ? { reviewer_note: reviewerNote } : {}),
        ...(publishedSlug ? { published_animal_slug: publishedSlug } : {}),
      })
      .eq("id", id);

    if (actor.role === "volunteer") {
      updateQuery = updateQuery.eq("status", "incelemede");
    }

    const { data: updated, error: updateErr } = await updateQuery
      .select(REHOMING_SELECT_COLUMNS)
      .single<DbRehomingRequestRow>();

    if (updateErr || !updated) {
      if (createdAnimalId) {
        await actor.supabase!.from("animals").delete().eq("id", createdAnimalId);
      }
      return jsonNoStore(
        { ok: false, error: "Yuva arama talebi güncellenemedi." },
        { status: 400 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "sahiplendirme",
      action:
        status === "yayinlandi"
          ? "Yuva Arama Talebi İlanlaştırıldı"
          : status === "reddedildi"
          ? "Yuva Arama Talebi Reddedildi"
          : "Yuva Arama Talebi Notu Güncellendi",
      targetSummary: `${existing.animal_name}${publishedSlug ? ` -> ${publishedSlug}` : ""}`,
      severity: status === "incelemede" ? "info" : "warning",
    });

    return jsonNoStore({
      ok: true,
      rehomingRequest: mapRehomingRowToDomain(updated, {
        maskContactPii: actor.role === "volunteer",
        currentUserId: actor.user?.id,
      }),
      ...(publishedSlug ? { publishedSlug } : {}),
      ...(publishedAnimal ? { animal: publishedAnimal, publishedAnimal } : {}),
    });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Yuva arama talebi işlenemedi." },
      { status: 400 }
    );
  }
}
