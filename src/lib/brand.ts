export const brand = {
  name: "ASCIORA",
  wordmark: "A S C I O R A",
  slogan: "Bring Characters to Life.",
  title: "ASCIORA — Bring Characters to Life",
  description: "Transform your images into living ASCII art with cinematic animations and 4K exports.",
  logo: "/brand/logo-icon.svg",
  creator: { name: "KREYX_7", handle: "@KREYX_7YT", url: "https://www.youtube.com/@KREYX_7YT" },
} as const;

export const privatePaths = ["/dashboard", "/studio", "/projects", "/favorites", "/profile", "/settings", "/admin", "/auth", "/account-status"];
export const publicPaths = ["/", "/templates", "/usage", "/privacy", "/terms"];

export function siteOrigin() {
  const raw = process.env.SITE_URL ||
    (process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : "http://localhost:3000");
  return new URL(raw).origin;
}
