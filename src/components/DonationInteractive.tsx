"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  ExternalLink,
  Heart,
  Landmark,
  Package,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { useDemoStore } from "@/lib/demo-store";
import { donationIntentSchema } from "@/lib/schemas/forms";
import { isValidTurkishIban, parseSafeHttpUrl } from "@/lib/security";

const PRESET_AMOUNTS = [150, 300, 600, 1200];

function toSafeHttpUrl(raw: string): string {
  return (
    parseSafeHttpUrl(raw) ??
    "https://www.mamakumbarasi.com/ege-universitesi-hayvan-haklari-toplulugu"
  );
}

export function DonationInteractive() {
  const {
    campaigns,
    donationPermitNumber,
    donationPlatformUrl,
    donationPlatformLabel,
    ibanNumber,
    ibanAccountHolder,
    bankName,
    onlineDonationPreviewEnabled,
  } = useDemoStore();

  const [copyStatus, setCopyStatus] = useState<{
    state: "idle" | "copied" | "error";
    message: string;
  }>({ state: "idle", message: "" });
  const [showOptionalSim, setShowOptionalSim] = useState(false);

  // Opsiyonel Faz 2 kart simülasyonu state
  const [frequency, setFrequency] = useState<"tek_sefer" | "aylik">(
    "tek_sefer"
  );
  const [fund, setFund] = useState<"tedavi" | "mama" | "kisirlastirma">(
    "tedavi"
  );
  const [amountInput, setAmountInput] = useState<string>("300");
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [kvkkConsent, setKvkkConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [previewReceipt, setPreviewReceipt] = useState<string | null>(null);

  const safePlatformUrl = toSafeHttpUrl(donationPlatformUrl);
  const hasValidIban = isValidTurkishIban(ibanNumber);
  const parsedAmountPreview =
    amountInput.trim() === "" ? Number.NaN : Number(amountInput);

  const handleCopyIban = async () => {
    try {
      await navigator.clipboard.writeText(ibanNumber);
      setCopyStatus({
        state: "copied",
        message: "IBAN numarası panoya kopyalandı.",
      });
      setTimeout(() => {
        setCopyStatus((prev) =>
          prev.state === "copied" ? { state: "idle", message: "" } : prev
        );
      }, 2500);
    } catch {
      setCopyStatus({
        state: "error",
        message:
          "IBAN otomatik kopyalanamadı. Lütfen numarayı seçip manuel kopyalayınız.",
      });
    }
  };

  const handleSimulateDonation = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = donationIntentSchema.safeParse({
      frequency,
      fund,
      amountTry: parsedAmountPreview,
      donorName,
      donorEmail,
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
    setErrors({});
    setPreviewReceipt(
      `KAYIT-${Date.now().toString().slice(-6)} · ${parsed.data.amountTry} TL (${
        parsed.data.frequency === "aylik" ? "Aylık Düzenli" : "Tek Seferlik"
      })`
    );
  };

  return (
    <div className="space-y-10">
      {/* 2860 Sayılı Kanun Zorunlu Bilgilendirme Bandı */}
      <div
        role="note"
        className="rounded-xl border border-[#C2590C]/35 bg-[#FFF4EB] p-5 flex items-start gap-3"
      >
        <AlertTriangle
          className="h-5 w-5 text-[#C2590C] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-sm text-[#141829] space-y-1">
          <p className="font-bold">
            2860 Sayılı Yardım Toplama Kanunu Bilgilendirmesi
          </p>
          <p className="text-[#334155]">
            Topluluğumuza yapılacak mama ve destek katkıları öncelikli olarak
            aşağıdaki onaylı dış bağış platformu (MamaKumbarası) ve resmi IBAN
            bilgisi üzerinden yürütülür. İzin süreci tamamlanmadan site içi
            doğrudan kart tahsilatı yapılmaz.
          </p>
          <p className="font-mono-label text-xs font-semibold text-[#7C2D12] pt-1">
            {donationPermitNumber}
          </p>
          <p className="text-xs text-[#475569]">
            <strong>Yetkili Merci:</strong>{" "}
            {siteConfig.authorities.civilSociety.name} (
            {siteConfig.authorities.civilSociety.phones} ·{" "}
            {siteConfig.authorities.civilSociety.email})
          </p>
        </div>
      </div>

      {/* Ana Bağış Kanalları: 1) Dış Bağış Platformu Yönlendirmesi + 2) IBAN & Ayni Destek */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-6 rounded-2xl border-2 border-[#242464]/25 bg-white p-6 sm:p-8 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#242464]/10 px-3 py-1 text-xs font-semibold text-[#242464]">
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Birincil Çevrimiçi Destek Kanalı</span>
            </span>

            <h2 className="font-display text-2xl font-bold text-[#141829]">
              {donationPlatformLabel}
            </h2>

            <p className="text-sm text-[#334155] leading-relaxed">
              Kampüs dostlarımız için mama ve temel bakım desteğinizi doğrudan
              anlaşmalı dış bağış sayfamız üzerinden güvenle ulaştırabilirsiniz.
            </p>

            <div className="rounded-lg border border-[#DDE3EE] bg-[#F5F7FA] p-3.5 space-y-1">
              <span className="font-mono-label block text-[11px] uppercase tracking-wider text-[#475569]">
                Hedef Bağış Adresi
              </span>
              <p className="font-mono-label text-xs text-[#242464] break-all">
                {safePlatformUrl}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <a
              href={safePlatformUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#C2590C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors"
            >
              <span>Destek Ol — Bağış Sayfasına Git</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <p className="text-[11px] text-[#475569] text-center">
              Yeni sekmede güvenli dış bağış sayfasına yönlendirir.
            </p>
          </div>
        </section>

        {/* Sağ: Resmi IBAN + Ayni Destek */}
        <div className="lg:col-span-6 space-y-6">
          <section className="rounded-2xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Landmark
                className="h-5 w-5 text-[#242464]"
                aria-hidden="true"
              />
              <h2 className="font-display text-xl font-bold text-[#141829]">
                Resmi IBAN Bilgisi (Havale / EFT)
              </h2>
            </div>
            <p className="text-xs text-[#475569]">
              Açıklama kısmına <em>&ldquo;Mama Desteği&rdquo;</em> veya{" "}
              <em>&ldquo;Tedavi Fonu&rdquo;</em> yazılması şeffaf raporlamayı
              kolaylaştırır.
            </p>
            {hasValidIban ? (
              <div className="rounded-lg bg-[#F5F7FA] border border-[#DDE3EE] p-4 space-y-2.5 text-sm">
                {ibanAccountHolder && (
                  <div>
                    <span className="text-xs text-[#475569] block">Alıcı</span>
                    <span className="font-semibold text-[#141829]">
                      {ibanAccountHolder}
                    </span>
                  </div>
                )}
                {bankName && (
                  <div>
                    <span className="text-xs text-[#475569] block">Banka</span>
                    <span className="font-medium text-[#141829]">
                      {bankName}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-xs text-[#475569] block">IBAN</span>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <code className="font-mono-label text-xs sm:text-sm font-semibold text-[#242464] break-all">
                      {ibanNumber}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyIban}
                      className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded border border-[#DDE3EE] bg-white px-3 py-1.5 text-xs font-medium text-[#141829] hover:bg-[#F5F7FA]"
                    >
                      {copyStatus.state === "copied" ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-[#242464]"
                            aria-hidden="true"
                          />
                          <span>Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Kopyala</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div aria-live="polite" className="min-h-4 pt-1">
                    {copyStatus.message && (
                      <p
                        className={`text-xs font-medium ${
                          copyStatus.state === "error"
                            ? "text-rose-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {copyStatus.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-[#F5F7FA] border border-[#DDE3EE] p-4 text-xs text-[#475569]">
                Resmî banka ve IBAN bilgileri yönetim panelinden tanımlandığında
                burada görüntülenecektir.
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-[#C2590C]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#141829]">
                Mama &amp; Malzeme (Ayni Destek)
              </h3>
            </div>
            <p className="text-sm text-[#334155]">
              Nakdi bağış dışında kampüs topluluğumuza doğrudan kuru/yaş mama,
              battaniye, taşıma kutusu veya parazit damlası ulaştırabilirsiniz.
            </p>
            <ul className="text-xs text-[#475569] space-y-1.5 list-disc pl-4">
              <li>Hafta içi 12:00–17:00 arası Öğrenci Toplulukları Merkezi</li>
              <li>
                Anlaşmalı veteriner kliniği üzerinden doğrudan tedavi bakiyesi
              </li>
            </ul>
          </section>
        </div>
      </div>

      {/* Aktif Destek Fonları */}
      {campaigns.length > 0 && (
        <section aria-label="Şeffaf destek fonları">
          <h2 className="font-display text-2xl font-bold text-[#141829] mb-5">
            Aktif Destek Fonları
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {campaigns.map((camp) => {
              const pct = Math.min(
                100,
                Math.round(
                  (camp.collectedAmountTry / camp.targetAmountTry) * 100
                )
              );
              return (
                <div
                  key={camp.id}
                  className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block rounded bg-[#242464]/10 px-2 py-0.5 font-mono-label text-[11px] font-medium text-[#242464]">
                      {camp.permitReference}
                    </span>
                    <h3 className="font-display mt-3 text-lg font-bold text-[#141829]">
                      {camp.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569]">
                      {camp.description}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#DDE3EE]">
                    <div className="flex justify-between text-xs font-medium text-[#334155] mb-1.5">
                      <span>
                        Toplanan:{" "}
                        {camp.collectedAmountTry.toLocaleString("tr-TR")} TL
                      </span>
                      <span className="font-mono-label font-semibold text-[#242464]">
                        %{pct}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F5F7FA] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#242464]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1.5 font-mono-label text-[11px] text-[#475569]">
                      Hedef: {camp.targetAmountTry.toLocaleString("tr-TR")} TL
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Site İçi Bağış Bildirim Formu (Admin kontrolüyle açılıp kapatılabilir) */}
      {onlineDonationPreviewEnabled && (
        <section className="rounded-xl border border-dashed border-[#DDE3EE] bg-white/70 p-5">
          <button
            type="button"
            onClick={() => setShowOptionalSim((prev) => !prev)}
            aria-expanded={showOptionalSim}
            className="w-full min-h-11 flex items-center justify-between text-left gap-3"
          >
            <div className="flex items-center gap-2">
              <CreditCard
                className="h-4 w-4 text-[#475569]"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-[#141829]">
                Site İçi Bağış Bildirim Formu
              </span>
            </div>
            {showOptionalSim ? (
              <ChevronUp
                className="h-4 w-4 text-[#475569]"
                aria-hidden="true"
              />
            ) : (
              <ChevronDown
                className="h-4 w-4 text-[#475569]"
                aria-hidden="true"
              />
            )}
          </button>

          {showOptionalSim && (
            <form
              onSubmit={handleSimulateDonation}
              noValidate
              className="mt-5 pt-5 border-t border-[#DDE3EE] space-y-5 max-w-2xl"
            >
              <p className="text-xs text-[#475569]">
                Bu form üzerinden bağış niyetinizi ve bilgilendirme tercihinizi
                iletebilirsiniz; nakdi katkılar üstteki resmî bağış kanalı ve
                IBAN üzerinden alınmaktadır.
              </p>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#F5F7FA]">
              <button
                type="button"
                aria-pressed={frequency === "tek_sefer"}
                onClick={() => setFrequency("tek_sefer")}
                className={`min-h-10 rounded-md py-2 text-sm font-semibold transition-colors ${
                  frequency === "tek_sefer"
                    ? "bg-white text-[#141829] shadow-sm"
                    : "text-[#475569]"
                }`}
              >
                Tek Seferlik Destek
              </button>
              <button
                type="button"
                aria-pressed={frequency === "aylik"}
                onClick={() => setFrequency("aylik")}
                className={`min-h-10 rounded-md py-2 text-sm font-semibold transition-colors ${
                  frequency === "aylik"
                    ? "bg-white text-[#141829] shadow-sm"
                    : "text-[#475569]"
                }`}
              >
                Aylık Düzenli Destek
              </button>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#334155] mb-2">
                Destek Kalemi
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "tedavi", label: "Tedavi Fonu" },
                  { key: "mama", label: "Mama Desteği" },
                  { key: "kisirlastirma", label: "Kısırlaştırma" },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={fund === item.key}
                    onClick={() =>
                      setFund(item.key as "tedavi" | "mama" | "kisirlastirma")
                    }
                    className={`min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      fund === item.key
                        ? "border-[#242464] bg-[#242464]/10 text-[#242464]"
                        : "border-[#DDE3EE] text-[#334155] hover:bg-[#F5F7FA]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="donation-custom-amount"
                className="block text-xs font-medium text-[#334155] mb-2"
              >
                Tutar Seçimi (TL) *
              </label>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountInput(String(amt))}
                    className={`font-mono-label min-h-10 rounded-lg border py-2 text-sm font-semibold transition-colors ${
                      parsedAmountPreview === amt
                        ? "border-[#242464] bg-[#242464] text-white"
                        : "border-[#DDE3EE] text-[#141829] hover:bg-[#F5F7FA]"
                    }`}
                  >
                    {amt} TL
                  </button>
                ))}
              </div>
              <input
                id="donation-custom-amount"
                type="number"
                min={50}
                max={100000}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                aria-invalid={Boolean(errors.amountTry)}
                aria-describedby={
                  errors.amountTry ? "donation-amount-error" : undefined
                }
                placeholder="Örn. 250"
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  errors.amountTry ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {errors.amountTry && (
                <p
                  id="donation-amount-error"
                  role="alert"
                  className="mt-1 text-xs text-rose-600"
                >
                  {errors.amountTry}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="donor-name"
                  className="block text-xs font-medium text-[#334155] mb-1"
                >
                  Ad Soyad / Rumuz *
                </label>
                <input
                  id="donor-name"
                  type="text"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  aria-invalid={Boolean(errors.donorName)}
                  aria-describedby={
                    errors.donorName ? "donor-name-error" : undefined
                  }
                  placeholder="Örn. Deniz K."
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    errors.donorName ? "border-rose-500" : "border-slate-300"
                  }`}
                />
                {errors.donorName && (
                  <p
                    id="donor-name-error"
                    role="alert"
                    className="mt-1 text-xs text-rose-600"
                  >
                    {errors.donorName}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="donor-email"
                  className="block text-xs font-medium text-[#334155] mb-1"
                >
                  Bilgilendirme E-postası *
                </label>
                <input
                  id="donor-email"
                  type="email"
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                  aria-invalid={Boolean(errors.donorEmail)}
                  aria-describedby={
                    errors.donorEmail ? "donor-email-error" : undefined
                  }
                  placeholder="ornek@ogrenci.ege.edu.tr"
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    errors.donorEmail ? "border-rose-500" : "border-slate-300"
                  }`}
                />
                {errors.donorEmail && (
                  <p
                    id="donor-email-error"
                    role="alert"
                    className="mt-1 text-xs text-rose-600"
                  >
                    {errors.donorEmail}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-lg bg-[#F5F7FA] p-3 border border-[#DDE3EE]">
              <label className="flex items-start gap-2.5 text-xs text-[#141829] cursor-pointer">
                <input
                  id="donation-kvkk"
                  type="checkbox"
                  checked={kvkkConsent}
                  onChange={(e) => setKvkkConsent(e.target.checked)}
                  aria-invalid={Boolean(errors.kvkkConsent)}
                  aria-describedby={
                    errors.kvkkConsent ? "donation-kvkk-error" : undefined
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#242464]"
                />
                <span>
                  <Link
                    href="/kvkk"
                    className="font-semibold text-[#242464] underline"
                  >
                    6698 Sayılı KVKK Aydınlatma Metni
                  </Link>
                  &apos;ni okudum; bağış bildirimi amacıyla ad/rumuz ve e-posta
                  bilgilerimin işlenmesini onaylıyorum.
                </span>
              </label>
              {errors.kvkkConsent && (
                <p
                  id="donation-kvkk-error"
                  role="alert"
                  className="mt-1.5 text-xs text-rose-600"
                >
                  {errors.kvkkConsent}
                </p>
              )}
            </div>

            {previewReceipt && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
              >
                <strong>Ön Kayıt Oluşturuldu:</strong> {previewReceipt}.
                Kart tahsilatı yapılmamıştır.
              </div>
            )}

            <button
              type="submit"
              className="min-h-11 rounded-lg bg-[#242464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E]"
            >
              Bağış Bildirimini Kaydet
            </button>
          </form>
        )}
        </section>
      )}
    </div>
  );
}
