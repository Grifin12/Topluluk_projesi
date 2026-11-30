import {
  isDemoAuthEnabled,
  isSupabaseConfigured,
} from "@/lib/supabase/env";
import {
  getServerActorContext,
  jsonNoStore,
  loadSupabaseBootstrapData,
} from "@/services/supabase-repository";

export async function GET() {
  if (!isSupabaseConfigured()) {
    const demoAuthEnabled = isDemoAuthEnabled();
    return jsonNoStore({
      ok: true,
      mode: "local",
      ...(demoAuthEnabled ? { demoAuthEnabled: true } : {}),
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
