import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/space-mono/latin-700.css";
import "./globals.css";
import "./brand.css";
import "./workspace.css";
import { Preferences } from "@/components/preferences";
import { GlobalHeader } from "@/components/global-header";
import { brand, siteOrigin } from "@/lib/brand";
import { session } from "@/lib/supabase/server";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: { default: brand.title, template: "%s | ASCIORA" },
  description: brand.description,
  applicationName: brand.name,
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "64x64" }, { url: "/brand/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: { title: brand.title, description: brand.description, images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: "ASCIORA — Bring Characters to Life" }], type: "website", siteName: brand.name },
  twitter: { card: "summary_large_image", title: brand.title, description: brand.description, images: ["/brand/og-image.png"] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#070B14" };
const initialPreferences = "try{document.documentElement.dataset.theme=localStorage.getItem('asciora-theme')||localStorage.getItem('kreyx-theme')||'dark';document.documentElement.lang=localStorage.getItem('asciora-lang')||localStorage.getItem('kreyx-lang')||'en'}catch{}";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const auth = await session();
  const username = auth?.profile?.status === "active" ? auth.profile.username : undefined;
  return <html lang="en" suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: initialPreferences }} /><Preferences><GlobalHeader username={username} /><div className="site-content">{children}</div></Preferences></body></html>;
}
