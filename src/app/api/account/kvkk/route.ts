import { z } from "zod";
import { kvkkDeletionRequestSchema } from "@/lib/schemas/forms";
import { maskPersonName } from "@/lib/security";
import {
  DbApplicationRow,
  DbKvkkDeletionRequestRow,
  DbRehomingRequestRow,
  getServerActorContext,
  jsonNoStore,
  mapApplicationRowToDomain,
  mapKvkkRequestRowToDomain,
  mapRehomingRowToDomain,
  requireRole,
  requireSupabaseReady,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

const resolveKvkkSchema = z.object({
  requestId: z.string().uuid("Geçersiz KVKK talep kimliği."),
  status: z.enum(["beklemede", "tamamlandi"]),
});

export async function GET(request: Request) {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["member", "volunteer", "admin"]);
  if (denied) return denied;

  try {
    const url = new URL(request.url);
    const wantsExport = url.searchParams.get("export") === "true";

    const isAdmin = actor.role === "admin";
    const reqQuery = actor.supabase!
      .from("kvkk_deletion_requests")
      .select("*")
      .order("created_at", { ascending: false });

    const { data: reqRows, error } = isAdmin
      ? await reqQuery
      : await reqQuery.eq("user_id", actor.user!.id);

    if (error) {
      return jsonNoStore(
        { ok: false, error: "KVKK talepleri okunamadı." },
        { status: 500 }
      );
    }

    const kvkkRequests = (reqRows ?? []).map((row) =>
      mapKvkkRequestRowToDomain(row as DbKvkkDeletionRequestRow)
    );

    if (!wantsExport) {
      return jsonNoStore({ ok: true, kvkkRequests });
    }

    const [appsRes, rehomingRes] = await Promise.all([
      actor.supabase!
        .from("adoption_applications")
        .select("*, animals(name, slug)")
        .eq("applicant_id", actor.user!.id),
      actor.supabase!
        .from("rehoming_requests")
        .select("*")
        .eq("requester_id", actor.user!.id),
    ]);

    await writeSupabaseAuditLog(actor, {
      category: "sistem",
      action: "KVKK Md. 11 Veri Dışa Aktarımı",
      targetSummary: `Üye: ${maskPersonName(actor.user!.name)}`,
      severity: "info",
    });

    return jsonNoStore({
      ok: true,
      kvkkRequests,
      exportPackage: {
        exportedAt: new Date().toISOString(),
        profile: actor.user,
        applications: (appsRes.data ?? []).map((row) =>
          mapApplicationRowToDomain(row as DbApplicationRow)
        ),
        rehomingRequests: (rehomingRes.data ?? []).map((row) =>
          mapRehomingRowToDomain(row as DbRehomingRequestRow)
        ),
      },
    });
  } catch {
    return jsonNoStore(
      { ok: false, error: "KVKK verileri alınamadı." },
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

  const denied = requireRole(actor, ["member", "volunteer", "admin"]);
  if (denied) return denied;

  try {
    const rawBody: unknown = await request.json().catch(() => ({}));
    const parsed = kvkkDeletionRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "KVKK talep bilgisi geçersiz.",
        },
        { status: 400 }
      );
    }

    const maskedName = maskPersonName(actor.user!.name);
    const { data, error } = await actor.supabase!
      .from("kvkk_deletion_requests")
      .insert({
        user_id: actor.user!.id,
        user_name_masked: maskedName,
        reason: parsed.data.reason ?? null,
        status: "beklemede",
      })
      .select("*")
      .single<DbKvkkDeletionRequestRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "KVKK silme talebi oluşturulamadı." },
        { status: 400 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "sistem",
      action: "KVKK Md. 7 Silme / Anonimleştirme Talebi Oluşturuldu",
      targetSummary: `Üye: ${maskedName}`,
      severity: "warning",
    });

    return jsonNoStore(
      { ok: true, request: mapKvkkRequestRowToDomain(data) },
      { status: 201 }
    );
  } catch {
    return jsonNoStore(
      { ok: false, error: "KVKK talebi işlenemedi." },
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
    const parsed = resolveKvkkSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "KVKK güncellemesi geçersiz.",
        },
        { status: 400 }
      );
    }

    const { data, error } = await actor.supabase!
      .from("kvkk_deletion_requests")
      .update({
        status: parsed.data.status,
        processed_by: actor.user!.id,
        processed_at:
          parsed.data.status === "tamamlandi"
            ? new Date().toISOString()
            : null,
      })
      .eq("id", parsed.data.requestId)
      .select("*")
      .maybeSingle<DbKvkkDeletionRequestRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "KVKK talebi güncellenemedi veya bulunamadı." },
        { status: 404 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "sistem",
      action:
        parsed.data.status === "tamamlandi"
          ? "KVKK Silme Talebi Tamamlandı"
          : "KVKK Silme Talebi Beklemeye Alındı",
      targetSummary: `Talep Sahibi: ${data.user_name_masked}`,
      severity: "warning",
    });

    return jsonNoStore({ ok: true, request: mapKvkkRequestRowToDomain(data) });
  } catch {
    return jsonNoStore(
      { ok: false, error: "KVKK talebi güncellenirken hata oluştu." },
      { status: 400 }
    );
  }
}
