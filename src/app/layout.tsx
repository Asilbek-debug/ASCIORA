import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/space-mono/latin-700.css";
import "./globals.css";
import { Preferences } from "@/components/preferences";

export const metadata: Metadata = {
  title: { default: "KREYX Studio — ASCII Motion", template: "%s | KREYX Studio" },
  description: "Turn still images into animated ASCII artwork. Render locally and export up to 4K.",
  icons: { icon: "/icon.svg" },
};
const initialPreferences = "try{document.documentElement.dataset.theme=localStorage.getItem('kreyx-theme')||'dark';document.documentElement.lang=localStorage.getItem('kreyx-lang')||'en'}catch{}";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: initialPreferences }} /><Preferences>{children}</Preferences></body></html>;
}
