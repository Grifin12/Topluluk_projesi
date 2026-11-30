import { adminAnimalSchema } from "@/lib/schemas/forms";
import {
  ANIMAL_SELECT_COLUMNS,
  DbAnimalRow,
  getServerActorContext,
  jsonNoStore,
  mapAnimalRowToDomain,
  requireRole,
  requireSupabaseReady,
  slugifyTurkish,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

export async function GET() {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  try {
    const { data, error } = await actor.supabase!
      .from("animals")
      .select(ANIMAL_SELECT_COLUMNS)
      .order("created_at", { ascending: false });

    if (error) {
      return jsonNoStore(
        { ok: false, error: "İlan listesi alınamadı." },
        { status: 500 }
      );
    }

    return jsonNoStore({
      ok: true,
      animals: (data ?? []).map((row) =>
        mapAnimalRowToDomain(row as unknown as DbAnimalRow)
      ),
    });
  } catch {
    return jsonNoStore(
      { ok: false, error: "İlanlar yüklenirken bir hata oluştu." },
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

  const denied = requireRole(actor, ["volunteer", "admin"]);
  if (denied) return denied;

  try {
    const rawBody: unknown = await request.json();
    const parsed = adminAnimalSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "İlan verileri geçersiz.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const baseSlug = slugifyTurkish(input.name) || "dost";
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const gallery =
      input.galleryUrls && input.galleryUrls.length > 0
        ? input.galleryUrls
        : ["/brand/favicon-mark.svg"];

    const { data, error } = await actor.supabase!
      .from("animals")
      .insert({
        slug: uniqueSlug,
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
        temperament_summary: input.temperamentSummary,
        story: input.story,
        status: input.status,
        image_url: gallery[0],
        gallery_urls: gallery,
        created_by: actor.user?.id ?? null,
      })
      .select(ANIMAL_SELECT_COLUMNS)
      .single<DbAnimalRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "İlan veritabanına kaydedilemedi." },
        { status: 400 }
      );
    }

    const animal = mapAnimalRowToDomain(data);
    await writeSupabaseAuditLog(actor, {
      category: "sahiplendirme",
      action: "Yeni Hayvan İlanı Oluşturuldu",
      targetSummary: `${animal.name} (${animal.slug})`,
      severity: "info",
    });

    return jsonNoStore({ ok: true, animal }, { status: 201 });
  } catch {
    return jsonNoStore(
      { ok: false, error: "İlan oluşturulurken bir hata oluştu." },
      { status: 400 }
    );
  }
}
