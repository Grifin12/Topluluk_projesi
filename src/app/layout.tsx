import type { Metadata } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/700.css";
import "./globals.css";
import { DemoStoreProvider } from "@/lib/demo-store";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { siteConfig } from "@/config/site";
import { resolveSiteUrl } from "@/lib/site-url";

const THEME_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem("egehht_draft_state_v3");if(!raw)return;var data=JSON.parse(raw);var prefs=(data&&data.currentUser&&data.currentUser.preferences)||(data&&data.appPreferences);if(!prefs||typeof prefs!=="object")return;var root=document.documentElement;var theme=prefs.theme==="dark"||prefs.theme==="light"?prefs.theme:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");root.dataset.theme=theme;if(prefs.fontScale==="large"||prefs.fontScale==="xlarge"||prefs.fontScale==="normal"){root.dataset.fontScale=prefs.fontScale;}root.dataset.contrast=prefs.highContrast?"high":"normal";root.dataset.reduceMotion=prefs.reduceMotion?"true":"false";}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: {
    default: `${siteConfig.fullName} (2017)`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.shortTagline,
  icons: {
    icon: [{ url: "/brand/favicon-mark.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabaseMode = isSupabaseConfigured();

  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <script id="theme-fouc-guard">{THEME_INIT_SCRIPT}</script>
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col antialiased"
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-[#242464] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#C2590C]"
        >
          İçeriğe atla
        </a>
        <DemoStoreProvider initialSupabaseMode={supabaseMode}>
          <Navbar />
          <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <Footer />
        </DemoStoreProvider>
      </body>
    </html>
  );
}
