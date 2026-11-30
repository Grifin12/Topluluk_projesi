import { contactFormSchema } from "@/lib/schemas/forms";
import { maskPersonName } from "@/lib/security";
import {
  getServerActorContext,
  jsonNoStore,
  requireSupabaseReady,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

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

  try {
    const rawBody: unknown = await request.json();
    const parsed = contactFormSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "İletişim formu geçersiz.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const writer = actor.user ? actor.supabase! : actor.adminClient;
    if (!writer) {
      return jsonNoStore(
        {
          ok: false,
          error: "İletişim formu sunucu yazma servisi hazır değil.",
        },
        { status: 503 }
      );
    }

    const { error } = await writer.from("contact_messages").insert({
      sender_id: actor.user?.id ?? null,
      full_name: input.fullName,
      email: input.email,
      topic: input.topic,
      message: input.message,
      kvkk_consent: input.kvkkConsent,
      status: "yeni",
    });

    if (error) {
      return jsonNoStore(
        { ok: false, error: "Mesajınız kaydedilemedi." },
        { status: 400 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "icerik",
      action: "Yeni İletişim Mesajı Alındı",
      targetSummary: `Konu: ${input.topic} · Gönderen: ${maskPersonName(input.fullName)}`,
      severity: input.topic === "yarali_hayvan" ? "warning" : "info",
    });

    return jsonNoStore({ ok: true }, { status: 201 });
  } catch {
    return jsonNoStore(
      { ok: false, error: "İletişim mesajı gönderilemedi." },
      { status: 400 }
    );
  }
}
