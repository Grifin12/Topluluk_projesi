"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, LogIn } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";

export function AdminAccessGate() {
  const router = useRouter();
  const { demoAuthEnabled, isHydrated, loginAsRole } = useDemoStore();
  const [loadingRole, setLoadingRole] = useState<"volunteer" | "admin" | null>(
    null
  );

  const handleEnterAs = async (role: "volunteer" | "admin") => {
    if (!demoAuthEnabled) return;
    setLoadingRole(role);
    try {
      await loginAsRole(role);
      router.refresh();
    } finally {
      setLoadingRole(null);
    }
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-[#475569]">
        Oturum durumu doğrulanıyor...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-5">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF4EB] border border-[#C2590C]/30 mx-auto">
        <Lock className="h-7 w-7 text-[#C2590C]" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          Sunucu Tarafı Erişim Koruması Aktif
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141829]">
          Yönetim Paneli İçin Gönüllü / Admin Yetkisi Gerekir
        </h1>
        <p className="text-sm text-[#475569]">
          {demoAuthEnabled
            ? "Yetkisiz oturumlara yönetim paneli içeriği sunucudan gönderilmez. Tanıtım ve test ortamında aşağıdaki hızlı geçiş butonlarıyla imzalı demo oturumu başlatabilirsiniz."
            : "Yetkisiz oturumlara yönetim paneli içeriği sunucudan gönderilmez. Devam etmek için yetkili Gönüllü veya Yönetim Kurulu (Admin) hesabınızla giriş yapınız."}
        </p>
      </div>

      {demoAuthEnabled ? (
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={loadingRole !== null}
            onClick={() => handleEnterAs("volunteer")}
            className="rounded-lg bg-[#C2590C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2590C]"
          >
            {loadingRole === "volunteer"
              ? "Oturum Açılıyor..."
              : "Gönüllü Olarak Gir"}
          </button>
          <button
            type="button"
            disabled={loadingRole !== null}
            onClick={() => handleEnterAs("admin")}
            className="rounded-lg bg-[#242464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#242464]"
          >
            {loadingRole === "admin"
              ? "Oturum Açılıyor..."
              : "Admin Olarak Gir"}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/giris?next=/admin"
            className="inline-flex items-center gap-2 rounded-lg bg-[#242464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#242464]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Yetkili Hesap ile Giriş Yap</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center rounded-lg border border-[#DDE3EE] bg-white px-5 py-2.5 text-sm font-semibold text-[#141829] hover:bg-[#F5F7FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#242464]"
          >
            Anasayfaya Dön
          </Link>
        </div>
      )}
    </div>
  );
}
