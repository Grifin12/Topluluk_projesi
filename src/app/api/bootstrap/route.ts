import {
  isDemoAuthEnabled,
  isR2ServerConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/env";
import {
  getServerActorContext,
  jsonNoStore,
  loadSupabaseBootstrapData,
} from "@/services/supabase-repository";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return jsonNoStore({
      ok: true,
      mode: "local",
      demoAuthEnabled: isDemoAuthEnabled(),
      r2Enabled: isR2ServerConfigured(),
    });
  }

  try {
    const actor = await getServerActorContext();
    const payload = await loadSupabaseBootstrapData(actor);
    return jsonNoStore({
      ok: true,
      ...payload,
    });
  } catch {
    return jsonNoStore(
      {
        ok: false,
        error: "Sunucu verileri yüklenemedi.",
      },
      { status: 500 }
    );
  }
}
