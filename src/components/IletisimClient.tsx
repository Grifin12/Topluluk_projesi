"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, CheckCircle2, Mail, PhoneCall } from "lucide-react";
import { siteConfig } from "@/config/site";
import { useDemoStore } from "@/lib/demo-store";
import { contactFormSchema } from "@/lib/schemas/forms";
import { ContactTopic } from "@/types/domain";

const VALID_TOPICS: readonly ContactTopic[] = [
  "gonulluluk",
  "sahiplendirme",
  "yarali_hayvan",
  "isbirligi",
];

function isPlaceholderPhone(phoneText: string): boolean {
  const trimmed = phoneText.trim();
  if (!trimmed) return true;
  if (/örnek|taslak/i.test(trimmed)) return true;
  if (/000[\s-]*00[\s-]*00/.test(trimmed)) return true;
  return false;
}

function extractDialHref(phoneText: string): string | null {
  if (isPlaceholderPhone(phoneText)) return null;
  const match = phoneText.match(/(?:\+?90|0)?[\s()-]*\d{3}[\s()-]*\d{3}[\s()-]*\d{2}[\s()-]*\d{2}|\b153\b/);
  if (!match) return null;
  const digits = match[0].replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : null;
}

export function IletisimClient() {
  const searchParams = useSearchParams();
  const { siteContent, submitContactMessage } = useDemoStore();

  const topicParam = searchParams.get("topic");
  const initialTopic: ContactTopic = VALID_TOPICS.includes(
    topicParam as ContactTopic
  )
    ? (topicParam as ContactTopic)
    : "gonulluluk";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<ContactTopic>(initialTopic);
  const [message, setMessage] = useState("");
  const [kvkkConsent, setKvkkConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (topicParam && VALID_TOPICS.includes(topicParam as ContactTopic)) {
      setTopic(topicParam as ContactTopic);
    }
  }, [topicParam]);

  const emergencyTelHref = extractDialHref(siteContent.emergencyPhone);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = contactFormSchema.safeParse({
      fullName,
      email,
      topic,
      message,
      kvkkConsent,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0] ?? "form")] = issue.message;
      }
      setErrors(next);
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const res = await submitContactMessage(parsed.data);
      if (!res.ok) {
        setErrors({
          form: res.error ?? "Mesajınız gönderilirken bir hata oluştu.",
        });
        return;
      }
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <header className="space-y-2">
        <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          Bize Ulaşın
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829]">
          İletişim &amp; Gönüllü Başvurusu
        </h1>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-rose-900">
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>Yaralı Hayvan / Acil Durum</span>
            </div>
            <p className="text-xs text-rose-900/90 leading-relaxed">
              Kampüs içinde acil müdahale gerektiren bir durum gördüğünüzde
              konum ve fotoğraf bilgisiyle birlikte hattımıza ulaşın; paralel
              olarak belediye veteriner birimine bilgi verin.
            </p>
            {emergencyTelHref ? (
              <a
                href={emergencyTelHref}
                className="font-mono-label inline-flex min-h-10 items-center text-xs font-semibold text-rose-950 underline hover:text-rose-800"
              >
                {siteContent.emergencyPhone}
              </a>
            ) : (
              <p className="text-xs font-semibold text-rose-950">
                Acil durumlarda İzmir Büyükşehir Belediyesi{" "}
                <a href="tel:153" className="font-mono-label underline">
                  ALO 153
                </a>{" "}
                veya Bornova Belediyesi{" "}
                <a href="tel:02329991919" className="font-mono-label underline">
                  0232 999 19 19
                </a>{" "}
                hatlarını arayınız.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 space-y-2 text-sm">
            <div className="flex items-center gap-2 font-semibold text-[#141829]">
              <Mail className="h-4 w-4 text-[#242464]" aria-hidden="true" />
              <span>Resmi E-posta</span>
            </div>
            <a
              href={`mailto:${siteContent.contactEmail}`}
              className="font-mono-label inline-block text-xs font-medium text-[#242464] hover:underline"
            >
              {siteContent.contactEmail}
            </a>
            <p className="text-xs text-[#475569] pt-1">
              {siteContent.cityLocation}
            </p>
          </div>

          <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 space-y-3 text-xs text-[#334155]">
            <div className="flex items-center gap-2 font-semibold text-sm text-[#141829]">
              <Building2 className="h-4 w-4 text-[#242464]" aria-hidden="true" />
              <span>Yetkili Merciler (İzmir)</span>
            </div>

            <div className="space-y-1 border-t border-[#DDE3EE] pt-2.5">
              <p className="font-semibold text-[#141829]">
                {siteConfig.authorities.metropolitan.name}
              </p>
              <p>
                <strong>İhbar / HİM:</strong>{" "}
                <a
                  href="tel:153"
                  className="font-mono-label font-semibold text-[#242464] underline"
                >
                  {siteConfig.authorities.metropolitan.aloLine}
                </a>
              </p>
              <p>
                <strong>Acil Müdahale:</strong>{" "}
                <a
                  href="tel:02322933980"
                  className="font-mono-label font-semibold text-[#242464] underline"
                >
                  {siteConfig.authorities.metropolitan.afterHoursPhone}
                </a>
              </p>
            </div>

            <div className="space-y-1 border-t border-[#DDE3EE] pt-2.5">
              <p className="font-semibold text-[#141829]">
                {siteConfig.authorities.district.name}
              </p>
              <p>
                <strong>Çağrı / WhatsApp:</strong>{" "}
                <a
                  href="tel:02329991919"
                  className="font-mono-label font-semibold text-[#242464] underline"
                >
                  {siteConfig.authorities.district.phone}
                </a>{" "}
                (Santral:{" "}
                <a
                  href="tel:02329992929"
                  className="font-mono-label font-semibold text-[#242464] underline"
                >
                  {siteConfig.authorities.district.switchboard}
                </a>
                )
              </p>
              <p className="text-[#475569]">
                {siteConfig.authorities.district.address}
              </p>
            </div>

            <div className="space-y-1 border-t border-[#DDE3EE] pt-2.5">
              <p className="font-semibold text-[#141829]">
                {siteConfig.authorities.civilSociety.name}
              </p>
              <p className="text-[#475569]">
                2860 sayılı Yardım Toplama Kanunu ve dernek/topluluk
                bildirimleri yetkili mercii
              </p>
              <p>
                <strong>Telefon:</strong>{" "}
                <a
                  href="tel:02324821546"
                  className="font-mono-label font-semibold text-[#242464] underline"
                >
                  0232 482 15 46
                </a>{" "}
                ·{" "}
                <a
                  href="tel:02324832860"
                  className="font-mono-label font-semibold text-[#242464] underline"
                >
                  0232 483 28 60
                </a>
              </p>
              <p>
                <strong>E-posta:</strong>{" "}
                <a
                  href={`mailto:${siteConfig.authorities.civilSociety.email}`}
                  className="font-mono-label font-semibold text-[#242464] underline"
                >
                  {siteConfig.authorities.civilSociety.email}
                </a>
              </p>
              <p className="text-[#475569]">
                {siteConfig.authorities.civilSociety.address}
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-7">
          {sent ? (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-2"
            >
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span>Mesajınız Kaydedildi</span>
              </div>
              <p className="text-sm text-emerald-900/90">
                İletişim mesajınız başarıyla alındı ve gönüllü koordinasyon
                ekibimize iletildi.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setMessage("");
                }}
                className="mt-2 inline-flex min-h-10 items-center text-xs font-semibold text-[#242464] underline hover:text-[#C2590C]"
              >
                Yeni mesaj gönder
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
            >
              {errors.form && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
                >
                  {errors.form}
                </div>
              )}

              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Ad Soyad *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={
                    errors.fullName ? "contact-name-error" : undefined
                  }
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    errors.fullName ? "border-rose-500" : "border-slate-300"
                  }`}
                />
                {errors.fullName && (
                  <p
                    id="contact-name-error"
                    role="alert"
                    className="mt-1 text-xs text-rose-600"
                  >
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  E-posta *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "contact-email-error" : undefined
                  }
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    errors.email ? "border-rose-500" : "border-slate-300"
                  }`}
                />
                {errors.email && (
                  <p
                    id="contact-email-error"
                    role="alert"
                    className="mt-1 text-xs text-rose-600"
                  >
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-topic"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Konu *
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value as ContactTopic)}
                  aria-invalid={Boolean(errors.topic)}
                  aria-describedby={
                    errors.topic ? "contact-topic-error" : undefined
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="gonulluluk">Gönüllülük / Besleme Ekibi</option>
                  <option value="sahiplendirme">Sahiplendirme Sorusu</option>
                  <option value="yarali_hayvan">Yaralı Hayvan Bildirimi</option>
                  <option value="isbirligi">Kulüp / Klinik İş Birliği</option>
                </select>
                {errors.topic && (
                  <p
                    id="contact-topic-error"
                    role="alert"
                    className="mt-1 text-xs text-rose-600"
                  >
                    {errors.topic}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-msg"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Mesajınız *
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  maxLength={1500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={
                    errors.message ? "contact-msg-error" : undefined
                  }
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    errors.message ? "border-rose-500" : "border-slate-300"
                  }`}
                />
                {errors.message && (
                  <p
                    id="contact-msg-error"
                    role="alert"
                    className="mt-1 text-xs text-rose-600"
                  >
                    {errors.message}
                  </p>
                )}
              </div>

              <div>
                <label className="flex items-start gap-2 text-xs text-[#334155] cursor-pointer">
                  <input
                    id="contact-kvkk"
                    type="checkbox"
                    checked={kvkkConsent}
                    onChange={(e) => setKvkkConsent(e.target.checked)}
                    aria-invalid={Boolean(errors.kvkkConsent)}
                    aria-describedby={
                      errors.kvkkConsent ? "contact-kvkk-error" : undefined
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#242464]"
                  />
                  <span>
                    <Link
                      href="/kvkk"
                      className="text-[#242464] underline font-medium"
                    >
                      KVKK Aydınlatma Metni
                    </Link>{" "}
                    kapsamında iletişim bilgilerimin yanıt dönüşü için
                    işlenmesini onaylıyorum.
                  </span>
                </label>
                {errors.kvkkConsent && (
                  <p
                    id="contact-kvkk-error"
                    role="alert"
                    className="mt-1 text-xs text-rose-600"
                  >
                    {errors.kvkkConsent}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] rounded-lg bg-[#C2590C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors disabled:opacity-60"
              >
                {submitting ? "Gönderiliyor..." : "Mesajı Gönder"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
