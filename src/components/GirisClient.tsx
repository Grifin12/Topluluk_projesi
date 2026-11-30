"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  LogIn,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { getRoleLabel } from "@/lib/formatters";
import { demoLoginSchema, demoRegisterSchema } from "@/lib/schemas/forms";

function inferDisplayNameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "Üye";
  const words = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1));
  return words.length > 0 ? words.join(" ") : "Topluluk Üyesi";
}

export function GirisClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const safeNextPath =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/hesabim";
  const {
    currentUser,
    managedUsers,
    isHydrated,
    dataMode,
    demoAuthEnabled,
    loginAsRole,
    loginAsCustomMember,
    loginWithPassword,
    registerWithPassword,
  } = useDemoStore();

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loginTabRef = useRef<HTMLButtonElement | null>(null);
  const registerTabRef = useRef<HTMLButtonElement | null>(null);

  // Giriş formu state (şifre kesinlikle depolanmaz)
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});

  // Kayıt formu state (şifre kesinlikle depolanmaz)
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regDept, setRegDept] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regKvkk, setRegKvkk] = useState(false);
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  const isStaff =
    currentUser?.role === "volunteer" || currentUser?.role === "admin";

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    current: "login" | "register"
  ) => {
    if (
      e.key !== "ArrowLeft" &&
      e.key !== "ArrowRight" &&
      e.key !== "Home" &&
      e.key !== "End"
    ) {
      return;
    }
    e.preventDefault();
    const next: "login" | "register" =
      e.key === "Home"
        ? "login"
        : e.key === "End"
        ? "register"
        : current === "login"
        ? "register"
        : "login";
    setAuthTab(next);
    if (next === "login") {
      loginTabRef.current?.focus();
    } else {
      registerTabRef.current?.focus();
    }
  };

  const handleRoleSwitch = async (role: "member" | "volunteer" | "admin") => {
    if (!demoAuthEnabled) return;
    await loginAsRole(role);
    if (role === "member") {
      router.push("/hesabim");
    } else {
      router.push("/admin");
    }
    router.refresh();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = demoLoginSchema.safeParse({
      email: loginEmail,
      password: loginPassword,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0] ?? "form")] = issue.message;
      }
      setLoginErrors(next);
      return;
    }

    setSubmitting(true);
    setLoginErrors({});
    try {
      if (dataMode === "supabase") {
        const res = await loginWithPassword(
          parsed.data.email,
          parsed.data.password
        );
        if (!res.ok) {
          setLoginErrors({
            form: res.error ?? "Giriş yapılamadı. Bilgilerinizi kontrol ediniz.",
          });
          return;
        }
        setLoginPassword("");
        router.push(safeNextPath);
        router.refresh();
        return;
      }

      // Yerel taslak modunda yetkili roller e-posta ile otomatik açılmaz
      const staffMatch = managedUsers.find(
        (u) =>
          u.email.toLowerCase() === parsed.data.email.toLowerCase() &&
          (u.role === "admin" || u.role === "volunteer")
      );
      if (staffMatch) {
        setLoginErrors({
          email: demoAuthEnabled
            ? "Gönüllü/Admin hesapları için aşağıdaki Hızlı Demo Rol Geçişi kartlarını kullanınız."
            : "Gönüllü/Admin hesapları için kurumsal Supabase Auth girişi gereklidir.",
        });
        return;
      }

      const matchedMember = managedUsers.find(
        (u) => u.email.toLowerCase() === parsed.data.email.toLowerCase()
      );
      await loginAsCustomMember({
        name:
          matchedMember?.name ?? inferDisplayNameFromEmail(parsed.data.email),
        email: parsed.data.email,
        department: matchedMember?.department,
      });
      setLoginPassword("");
      router.push(safeNextPath);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = demoRegisterSchema.safeParse({
      fullName: regName,
      email: regEmail,
      department: regDept.trim() ? regDept : undefined,
      password: regPassword,
      kvkkConsent: regKvkk,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0] ?? "form")] = issue.message;
      }
      setRegErrors(next);
      return;
    }

    setSubmitting(true);
    setRegErrors({});
    try {
      if (dataMode === "supabase") {
        const res = await registerWithPassword({
          fullName: parsed.data.fullName,
          email: parsed.data.email,
          password: parsed.data.password,
          department: parsed.data.department,
        });
        if (!res.ok) {
          setRegErrors({
            form: res.error ?? "Kayıt işlemi tamamlanamadı.",
          });
          return;
        }
        setRegPassword("");
        router.push("/hesabim");
        router.refresh();
        return;
      }

      await loginAsCustomMember({
        name: parsed.data.fullName,
        email: parsed.data.email,
        department: parsed.data.department,
      });
      setRegPassword("");
      router.push("/hesabim");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <header className="space-y-2">
        <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          Topluluk Üyelik Erişimi
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829]">
          Üye Girişi ve Kayıt
        </h1>
        <p className="text-sm text-[#475569] max-w-2xl">
          Sahiplendirme başvurularınızı takip etmek ve yuva ilan talebi
          oluşturmak için hesabınıza giriş yapın.
        </p>
      </header>

      {isHydrated && currentUser ? (
        <section
          aria-labelledby="active-session-heading"
          className="rounded-2xl border border-[#242464]/25 bg-white p-6 sm:p-8 shadow-sm space-y-5 max-w-2xl"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1 min-w-0">
              <h2
                id="active-session-heading"
                className="font-display text-xl font-bold text-[#141829]"
              >
                Oturumunuz Açık
              </h2>
              <p className="text-sm text-[#334155] break-words">
                <strong>{currentUser.name}</strong>{" "}
                <span className="font-mono-label inline-block rounded bg-[#242464]/10 px-2 py-0.5 text-xs font-semibold text-[#242464] ml-1">
                  {getRoleLabel(currentUser.role)}
                </span>
              </p>
              <p className="font-mono-label text-xs text-[#475569] break-all">
                {currentUser.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 border-t border-[#DDE3EE]">
            <Link
              href="/hesabim"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#242464] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E] transition-colors"
            >
              <span>Hesabıma Git</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {isStaff && (
              <Link
                href="/admin"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#C2590C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Yönetim Paneli</span>
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-lg border border-[#DDE3EE] bg-white px-4 py-2.5 text-sm font-medium text-[#141829] hover:bg-[#F5F7FA] transition-colors"
            >
              Ana Sayfaya Dön
            </Link>
          </div>
        </section>
      ) : (
        /* Bölüm 1: Giriş Yap / Üye Ol Formu */
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-[#DDE3EE] bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div
              role="tablist"
              aria-label="Üyelik işlemleri"
              className="grid grid-cols-2 gap-2 rounded-xl bg-[#F5F7FA] p-1 border border-[#DDE3EE]"
            >
              <button
                ref={loginTabRef}
                id="tab-login"
                type="button"
                role="tab"
                aria-selected={authTab === "login"}
                aria-controls="tabpanel-login"
                tabIndex={authTab === "login" ? 0 : -1}
                onClick={() => setAuthTab("login")}
                onKeyDown={(e) => handleTabKeyDown(e, "login")}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  authTab === "login"
                    ? "bg-[#242464] text-white shadow-xs"
                    : "text-[#334155] hover:text-[#141829]"
                }`}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Giriş Yap</span>
              </button>
              <button
                ref={registerTabRef}
                id="tab-register"
                type="button"
                role="tab"
                aria-selected={authTab === "register"}
                aria-controls="tabpanel-register"
                tabIndex={authTab === "register" ? 0 : -1}
                onClick={() => setAuthTab("register")}
                onKeyDown={(e) => handleTabKeyDown(e, "register")}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  authTab === "register"
                    ? "bg-[#242464] text-white shadow-xs"
                    : "text-[#334155] hover:text-[#141829]"
                }`}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Üye Ol</span>
              </button>
            </div>

            {authTab === "login" ? (
              <div
                id="tabpanel-login"
                role="tabpanel"
                aria-labelledby="tab-login"
              >
                <form
                  onSubmit={handleLoginSubmit}
                  noValidate
                  className="space-y-4"
                >
                  {loginErrors.form && (
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
                    >
                      {loginErrors.form}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-medium text-[#334155] mb-1"
                    >
                      E-posta Adresi *
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      maxLength={120}
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      aria-invalid={Boolean(loginErrors.email)}
                      aria-describedby={
                        loginErrors.email ? "login-email-error" : undefined
                      }
                      placeholder="ad.soyad@ogrenci.ege.edu.tr"
                      className={`w-full rounded-lg border px-3 py-2.5 text-sm ${
                        loginErrors.email
                          ? "border-rose-500"
                          : "border-slate-300"
                      }`}
                    />
                    {loginErrors.email && (
                      <p
                        id="login-email-error"
                        role="alert"
                        className="mt-1 text-xs text-rose-600"
                      >
                        {loginErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-[#334155] mb-1"
                    >
                      Şifre *
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        maxLength={100}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        aria-invalid={Boolean(loginErrors.password)}
                        aria-describedby={
                          loginErrors.password
                            ? "login-password-error"
                            : undefined
                        }
                        placeholder="En az 8 karakter"
                        className={`w-full rounded-lg border pl-3 pr-12 py-2.5 text-sm ${
                          loginErrors.password
                            ? "border-rose-500"
                            : "border-slate-300"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Şifreyi gizle" : "Şifreyi göster"
                        }
                        className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center text-[#475569] hover:text-[#141829]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {loginErrors.password && (
                      <p
                        id="login-password-error"
                        role="alert"
                        className="mt-1 text-xs text-rose-600"
                      >
                        {loginErrors.password}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] rounded-lg bg-[#242464] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E] transition-colors disabled:opacity-60"
                  >
                    {submitting ? "Giriş Yapılıyor..." : "Üye Girişi Yap"}
                  </button>
                </form>
              </div>
            ) : (
              <div
                id="tabpanel-register"
                role="tabpanel"
                aria-labelledby="tab-register"
              >
                <form
                  onSubmit={handleRegisterSubmit}
                  noValidate
                  className="space-y-4"
                >
                  {regErrors.form && (
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
                    >
                      {regErrors.form}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-name"
                        className="block text-xs font-medium text-[#334155] mb-1"
                      >
                        Ad Soyad *
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        autoComplete="name"
                        maxLength={100}
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        aria-invalid={Boolean(regErrors.fullName)}
                        aria-describedby={
                          regErrors.fullName ? "reg-name-error" : undefined
                        }
                        placeholder="Adınız ve soyadınız"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          regErrors.fullName
                            ? "border-rose-500"
                            : "border-slate-300"
                        }`}
                      />
                      {regErrors.fullName && (
                        <p
                          id="reg-name-error"
                          role="alert"
                          className="mt-1 text-xs text-rose-600"
                        >
                          {regErrors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-medium text-[#334155] mb-1"
                      >
                        E-posta *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        maxLength={120}
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        aria-invalid={Boolean(regErrors.email)}
                        aria-describedby={
                          regErrors.email ? "reg-email-error" : undefined
                        }
                        placeholder="ad.soyad@ogrenci.ege.edu.tr"
                        className={`w-full rounded-lg border px-3 py-2 text-sm ${
                          regErrors.email
                            ? "border-rose-500"
                            : "border-slate-300"
                        }`}
                      />
                      {regErrors.email && (
                        <p
                          id="reg-email-error"
                          role="alert"
                          className="mt-1 text-xs text-rose-600"
                        >
                          {regErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-dept"
                      className="block text-xs font-medium text-[#334155] mb-1"
                    >
                      Fakülte / Bölüm veya Durum (Opsiyonel)
                    </label>
                    <input
                      id="reg-dept"
                      type="text"
                      maxLength={100}
                      value={regDept}
                      onChange={(e) => setRegDept(e.target.value)}
                      aria-invalid={Boolean(regErrors.department)}
                      aria-describedby={
                        regErrors.department ? "reg-dept-error" : undefined
                      }
                      placeholder="Örn. İktisadi ve İdari Bilimler · 2. Sınıf"
                      className={`w-full rounded-lg border px-3 py-2 text-sm ${
                        regErrors.department
                          ? "border-rose-500"
                          : "border-slate-300"
                      }`}
                    />
                    {regErrors.department && (
                      <p
                        id="reg-dept-error"
                        role="alert"
                        className="mt-1 text-xs text-rose-600"
                      >
                        {regErrors.department}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-medium text-[#334155] mb-1"
                    >
                      Şifre *
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        maxLength={100}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        aria-invalid={Boolean(regErrors.password)}
                        aria-describedby={
                          regErrors.password ? "reg-password-error" : undefined
                        }
                        placeholder="En az 8 karakter"
                        className={`w-full rounded-lg border pl-3 pr-12 py-2 text-sm ${
                          regErrors.password
                            ? "border-rose-500"
                            : "border-slate-300"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Şifreyi gizle" : "Şifreyi göster"
                        }
                        className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center text-[#475569] hover:text-[#141829]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {regErrors.password && (
                      <p
                        id="reg-password-error"
                        role="alert"
                        className="mt-1 text-xs text-rose-600"
                      >
                        {regErrors.password}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="flex items-start gap-2 text-xs text-[#334155] cursor-pointer">
                      <input
                        id="reg-kvkk"
                        type="checkbox"
                        checked={regKvkk}
                        onChange={(e) => setRegKvkk(e.target.checked)}
                        aria-invalid={Boolean(regErrors.kvkkConsent)}
                        aria-describedby={
                          regErrors.kvkkConsent ? "reg-kvkk-error" : undefined
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#242464]"
                      />
                      <span>
                        <Link
                          href="/kvkk"
                          className="text-[#242464] underline font-medium"
                        >
                          6698 Sayılı KVKK Aydınlatma Metni
                        </Link>{" "}
                        kapsamında minimum üyelik bilgilerimin işlenmesini
                        onaylıyorum.
                      </span>
                    </label>
                    {regErrors.kvkkConsent && (
                      <p
                        id="reg-kvkk-error"
                        role="alert"
                        className="mt-1 text-xs text-rose-600"
                      >
                        {regErrors.kvkkConsent}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] rounded-lg bg-[#C2590C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors disabled:opacity-60"
                  >
                    {submitting
                      ? "Kayıt Oluşturuluyor..."
                      : "Üye Kaydını Oluştur"}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Sağ Bilgilendirme Kutusu */}
          <aside className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[#242464]/20 bg-[#242464]/5 p-6 space-y-3 text-xs text-[#334155] leading-relaxed">
              <div className="flex items-center gap-2 font-semibold text-sm text-[#242464]">
                <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Güvenli Giriş ve Veri Minimizasyonu</span>
              </div>
              <p>
                {dataMode === "supabase"
                  ? "Şifreleriniz Supabase Auth üzerinden şifrelenerek doğrulanır; oturumunuz güvenli çerezlerle korunur."
                  : "Ön taslak modunda girdiğiniz şifreler tarayıcıda saklanmaz; yalnızca format doğrulaması yapılarak yerel üye oturumu açılır."}
              </p>
              <p>
                6698 sayılı KVKK uyarınca T.C. Kimlik Numarası veya gereksiz
                özel nitelikli kişisel veri talep edilmez.
              </p>
            </div>

            <div className="rounded-2xl border border-[#DDE3EE] bg-white p-6 space-y-2 text-xs text-[#475569]">
              <p className="font-semibold text-sm text-[#141829]">
                Üye Olarak Neler Yapabilirsiniz?
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Sahiplendirme başvurularının aşamalarını takip etme</li>
                <li>Kurtardığınız canlar için sahiplendirme ilanı talebi açma</li>
                <li>
                  KVKK Md. 11 kapsamında verilerinizi görüntüleme/dışa aktarma
                </li>
              </ul>
            </div>
          </aside>
        </section>
      )}

      {/* Bölüm 2: Hızlı Demo Rol Geçişi (Yalnızca demoAuthEnabled === true iken) */}
      {isHydrated && demoAuthEnabled && (
        <section className="space-y-4 border-t border-[#DDE3EE] pt-8">
          <div>
            <h2 className="font-display text-xl font-bold text-[#141829]">
              Hızlı Demo Rol Geçişi (Test &amp; Önizleme)
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              Form doldurmadan Üye, Gönüllü veya Yönetim Kurulu (Admin)
              yetkilerini tek tıkla test etmek için:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <User className="h-6 w-6 text-[#242464]" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-[#141829]">
                  Üye / Başvurucu
                </h3>
                <p className="text-xs text-[#475569]">
                  Sahiplendirme başvurusu yapar, başvuru aşamalarını ve KVKK
                  veri haklarını takip eder.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRoleSwitch("member")}
                className="w-full min-h-[44px] rounded-lg bg-[#242464] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1A1A4E]"
              >
                Ayşe Yılmaz Olarak Gir
              </button>
            </div>

            <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <Users className="h-6 w-6 text-[#C2590C]" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-[#141829]">
                  Topluluk Gönüllüsü
                </h3>
                <p className="text-xs text-[#475569]">
                  Yeni hayvan ilanı ekler, ilanları yerinde düzenler ve
                  başvurulara ön görüşme notu ekler.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRoleSwitch("volunteer")}
                className="w-full min-h-[44px] rounded-lg bg-[#C2590C] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#9E4608]"
              >
                Can Demir Olarak Gir
              </button>
            </div>

            <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <ShieldCheck
                  className="h-6 w-6 text-[#141829]"
                  aria-hidden="true"
                />
                <h3 className="font-display text-base font-bold text-[#141829]">
                  Admin
                </h3>
                <p className="text-xs text-[#475569]">
                  Tüm ilan, başvuru, bağış, haber, sayfa içerikleri ve üye
                  rollerini tam yetkiyle yönetir.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRoleSwitch("admin")}
                className="w-full min-h-[44px] rounded-lg bg-[#141829] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#242464]"
              >
                Zeynep Kaya Olarak Gir
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
