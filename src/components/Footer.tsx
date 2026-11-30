"use client";

import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { useDemoStore } from "@/lib/demo-store";

export function Footer() {
  const {
    donationPermitNumber,
    siteContent,
    dataMode,
    demoAuthEnabled,
    currentUser,
  } = useDemoStore();
  const isStaff =
    currentUser?.role === "volunteer" || currentUser?.role === "admin";
  const showAdminLink = demoAuthEnabled || isStaff;

  return (
    <footer className="border-t border-[#242464]/20 bg-[#141829] text-slate-200 mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3.5 text-white">
              <Image
                src="/brand/logo-white.svg"
                alt="Ege Üniversitesi Hayvan Hakları Topluluğu Beyaz Mühür Logosu"
                width={56}
                height={56}
                className="h-14 w-14 shrink-0"
              />
              <div>
                <span className="font-display block font-bold text-lg text-white">
                  {siteConfig.fullName}
                </span>
                <span className="font-mono-label text-xs text-slate-300">
                  Kuruluş: 2017 · {siteContent.cityLocation}
                </span>
              </div>
            </div>
            <p className="text-sm text-slate-300 max-w-md leading-relaxed">
              {siteConfig.shortTagline}
              {dataMode === "local"
                ? " Bu arayüz, Faz 1 ön taslak prototipidir."
                : ""}
            </p>
            <p className="text-xs text-slate-300">
              İletişim:{" "}
              <a
                href={`mailto:${siteContent.contactEmail}`}
                className="font-mono-label text-white underline hover:text-amber-200"
              >
                {siteContent.contactEmail}
              </a>
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              Yetkili Merciler: İzmir Büyükşehir Belediyesi Veteriner İşleri (
              <span className="font-mono-label">ALO 153</span> / Acil:{" "}
              <span className="font-mono-label">0232 293 39 80</span>) · Bornova
              Belediyesi Veteriner İşleri (
              <span className="font-mono-label">0232 999 19 19</span>) ·{" "}
              {siteConfig.authorities.civilSociety.name} (
              <span className="font-mono-label">0232 482 15 46</span>)
            </p>
            <p className="font-mono-label text-xs text-amber-200">
              {donationPermitNumber}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Sayfalar</h3>
            <ul className="space-y-2 text-sm">
              {siteConfig.navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">
              Yasal &amp; Hesap
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/kvkk"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  KVKK Aydınlatma Metni
                </Link>
              </li>
              <li>
                <Link
                  href="/giris"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Üye / Gönüllü Girişi
                </Link>
              </li>
              <li>
                <Link
                  href="/hesabim"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Başvuru Takibi (Hesabım)
                </Link>
              </li>
              {showAdminLink && (
                <li>
                  <Link
                    href="/admin"
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    {demoAuthEnabled
                      ? "Yönetim Paneli Önizlemesi"
                      : "Yönetim Paneli"}
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-3 text-xs text-slate-300">
          <p>
            © 2017–2026 {siteConfig.fullName}
            {dataMode === "local"
              ? " — Next.js + Supabase + Cloudflare R2 Hibrit Taslağı"
              : ""}
          </p>
          <p>
            {dataMode === "supabase"
              ? "6698 sayılı KVKK ve 2860 sayılı Yardım Toplama Kanunu uyumlu platform"
              : "6698 sayılı KVKK ve 2860 sayılı Yardım Toplama Kanunu uyumlu ön izleme"}
          </p>
        </div>
      </div>
    </footer>
  );
}
