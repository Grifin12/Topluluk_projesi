import {
  AUDIT_LOG_SELECT_COLUMNS,
  DbAuditLogRow,
  getServerActorContext,
  jsonNoStore,
  mapAuditLogRowToDomain,
  requireRole,
  requireSupabaseReady,
} from "@/services/supabase-repository";

export async function GET() {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["admin"]);
  if (denied) return denied;

  try {
    const { data, error } = await actor.supabase!
      .from("audit_logs")
      .select(AUDIT_LOG_SELECT_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return jsonNoStore(
        { ok: false, error: "Denetim logları yüklenemedi." },
        { status: 500 }
      );
    }

    return jsonNoStore({
      ok: true,
      auditLogs: (data ?? []).map((row) =>
        mapAuditLogRowToDomain(row as unknown as DbAuditLogRow)
      ),
    });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Denetim logları alınırken bir hata oluştu." },
      { status: 500 }
    );
  }
}
