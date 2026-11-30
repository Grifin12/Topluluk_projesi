"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Moon, ShieldCheck, Sun, User, X } from "lucide-react";
import { siteConfig } from "@/config/site";
import { useDemoStore } from "@/lib/demo-store";
import { getRoleLabel } from "@/lib/formatters";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    dataMode,
    isHydrated,
    resolvedTheme,
    demoAuthEnabled,
    logout,
    updateDisplayPreferences,
  } = useDemoStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);

  const isStaff =
    currentUser?.role === "volunteer" || currentUser?.role === "admin";
  const isDark = resolvedTheme === "dark";

  const handleToggleTheme = () => {
    updateDisplayPreferences({ theme: isDark ? "light" : "dark" });
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    router.push("/");
    router.refresh();
  };

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        mobileToggleRef.current?.focus();
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target;
      if (
        headerRef.current &&
        target instanceof Node &&
        !headerRef.current.contains(target)
      ) {
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [mobileOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-[#DDE3EE] bg-white/95 backdrop-blur"
    >
      {/* Üst Kurumsal Bilgi Şeridi */}
      <div className="bg-[#242464] text-[#F5F7FA] text-xs py-1.5 px-4 text-center">
        {dataMode === "supabase" ? (
          <span>
            Ege Üniversitesi Hayvan Hakları Topluluğu (2017) · Resmi
            Sahiplendirme ve Dayanışma Platformu
          </span>
        ) : (
          <span>
            <strong className="font-mono-label">ÖN TASLAK MODU (Faz 1):</strong>{" "}
            Ege Üniversitesi Hayvan Hakları Topluluğu (2017) kurumsal kimliği ile
            örnek veriler üzerinde çalışır.
          </span>
        )}
      </div>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="flex min-h-[4.5rem] items-center justify-between gap-3 py-2">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 text-[#141829] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464] rounded-lg pr-1"
          >
            <Image
              src={isDark ? "/brand/logo-white.svg" : "/brand/logo-full.svg"}
              alt="Ege Üniversitesi Hayvan Hakları Topluluğu 2017 Logosu"
              width={44}
              height={44}
              priority
              className="h-10 w-10 sm:h-11 sm:w-11 shrink-0"
            />
            <div className="leading-tight whitespace-nowrap">
              <span className="font-display block font-bold tracking-tight text-sm text-[#242464]">
                Hayvan Hakları Topluluğu
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-[#475569]">
                Ege Üniversitesi ·{" "}
                <span className="font-mono-label">2017</span>
              </span>
            </div>
          </Link>

          {/* Desktop Ana Menü */}
          <nav
            aria-label="Ana menü"
            className="hidden xl:flex items-center gap-0.5"
          >
            {siteConfig.navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center px-2.5 py-2 rounded-md text-[13px] font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464] ${
                    active
                      ? "bg-[#242464]/10 text-[#242464] font-semibold"
                      : "text-[#141829] hover:bg-[#F5F7FA] hover:text-[#242464]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Çift Katmanlı Üyelik / Admin Giriş Kısmı */}
          <div className="hidden md:flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isDark ? "Açık temaya geç" : "Koyu temaya geç"}
              title={isDark ? "Açık Tema" : "Koyu Tema"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DDE3EE] bg-white text-[#141829] hover:bg-[#F5F7FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[#242464]" aria-hidden="true" />
              )}
            </button>
            {!isHydrated ? (
              <div
                aria-hidden="true"
                className="h-11 w-40 rounded-lg border border-[#DDE3EE] bg-[#F5F7FA]/70 animate-pulse"
              />
            ) : currentUser ? (
              <>
                <Link
                  href="/hesabim"
                  aria-current={
                    pathname.startsWith("/hesabim") ? "page" : undefined
                  }
                  title={`${currentUser.name} (${getRoleLabel(currentUser.role)})`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#DDE3EE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141829] hover:bg-[#F5F7FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
                >
                  <User
                    className="h-3.5 w-3.5 text-[#242464] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="max-w-[130px] 2xl:max-w-[190px] truncate">
                    {currentUser.name}
                  </span>
                  <span className="font-mono-label rounded bg-[#F5F7FA] px-1.5 py-0.5 text-[10px] text-[#242464] shrink-0">
                    {getRoleLabel(currentUser.role)}
                  </span>
                </Link>
                {isStaff && (
                  <Link
                    href="/admin"
                    aria-current={
                      pathname.startsWith("/admin") ? "page" : undefined
                    }
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#242464] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1A1A4E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
                  >
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-amber-300 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Yönetim</span>
                  </Link>
                )}
                {demoAuthEnabled && (
                  <Link
                    href="/giris"
                    aria-current={
                      pathname.startsWith("/giris") ? "page" : undefined
                    }
                    className="inline-flex min-h-11 items-center text-xs font-semibold text-[#242464] hover:underline px-2 py-1"
                  >
                    Rol Değiştir
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#DDE3EE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#141829] hover:bg-[#F5F7FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
                >
                  <LogOut className="h-3.5 w-3.5 text-[#242464]" aria-hidden="true" />
                  <span>Çıkış Yap</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/bagis"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#C2590C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#9E4608] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C2590C]"
                >
                  <span>Destek Ol</span>
                </Link>
                <Link
                  href="/giris"
                  aria-current={
                    pathname.startsWith("/giris") ? "page" : undefined
                  }
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#242464] bg-white px-3.5 py-2 text-xs font-semibold text-[#242464] hover:bg-[#242464] hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Giriş</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            ref={mobileToggleRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? "Menüyü kapat" : "Menüyü aç"}
            className="xl:hidden inline-flex h-11 w-11 items-center justify-center rounded-md text-[#141829] hover:bg-[#F5F7FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileOpen && (
          <nav
            id="mobile-navigation-drawer"
            aria-label="Mobil menü"
            className="xl:hidden border-t border-[#DDE3EE] py-3 space-y-1"
          >
            {siteConfig.navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-11 items-center px-3 py-2 rounded-md text-sm font-medium ${
                    active
                      ? "bg-[#242464]/10 text-[#242464] font-semibold"
                      : "text-[#141829] hover:bg-[#F5F7FA]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-3 mt-2 border-t border-[#DDE3EE] flex flex-wrap gap-2 px-2">
              <Link
                href="/bagis"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-11 items-center rounded-md bg-[#C2590C] px-3.5 py-2 text-xs font-semibold text-white"
              >
                Destek Ol
              </Link>
              {!isHydrated ? (
              <div
                aria-hidden="true"
                className="h-11 w-40 rounded-lg border border-[#DDE3EE] bg-[#F5F7FA]/70 animate-pulse"
              />
            ) : currentUser ? (
                <>
                  <Link
                    href="/hesabim"
                    aria-current={
                      pathname.startsWith("/hesabim") ? "page" : undefined
                    }
                    onClick={() => setMobileOpen(false)}
                    title={currentUser.name}
                    className="inline-flex min-h-11 items-center max-w-full truncate rounded-md border border-[#DDE3EE] px-3.5 py-2 text-xs font-medium text-[#141829]"
                  >
                    Hesabım ({currentUser.name})
                  </Link>
                  {isStaff && (
                    <Link
                      href="/admin"
                      aria-current={
                        pathname.startsWith("/admin") ? "page" : undefined
                      }
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-11 items-center rounded-md bg-[#242464] px-3.5 py-2 text-xs font-medium text-white"
                    >
                      Yönetim Paneli
                    </Link>
                  )}
                  {demoAuthEnabled && (
                    <Link
                      href="/giris"
                      aria-current={
                        pathname.startsWith("/giris") ? "page" : undefined
                      }
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-11 items-center rounded-md border border-[#242464] px-3.5 py-2 text-xs font-semibold text-[#242464]"
                    >
                      Rol Değiştir
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[#DDE3EE] px-3.5 py-2 text-xs font-semibold text-[#141829] hover:bg-[#F5F7FA]"
                  >
                    <LogOut className="h-3.5 w-3.5 text-[#242464]" aria-hidden="true" />
                    <span>Çıkış Yap</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/giris"
                  aria-current={
                    pathname.startsWith("/giris") ? "page" : undefined
                  }
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[#242464] px-3.5 py-2 text-xs font-semibold text-[#242464]"
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Giriş</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleToggleTheme}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[#DDE3EE] px-3.5 py-2 text-xs font-medium text-[#141829]"
              >
                {isDark ? (
                  <>
                    <Sun
                      className="h-3.5 w-3.5 text-amber-300"
                      aria-hidden="true"
                    />
                    <span>Açık Tema</span>
                  </>
                ) : (
                  <>
                    <Moon
                      className="h-3.5 w-3.5 text-[#242464]"
                      aria-hidden="true"
                    />
                    <span>Koyu Tema</span>
                  </>
                )}
              </button>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
