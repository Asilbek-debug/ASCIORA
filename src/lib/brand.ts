export const brand = {
  name: "ASCIORA",
  wordmark: "A S C I O R A",
  slogan: "Belgilarga hayot bag‘ishlang.",
  title: "ASCIORA — Belgilarga hayot bag‘ishlang.",
  description: "Rasmlaringizni harf va raqamlardan tuzilgan animatsiyaga aylantiring. Tayyor shablonlarni sinab ko‘ring va asaringizni 4K formatigacha eksport qiling.",
  logo: "/brand/logo-icon.svg",
  creator: { name: "KREYX_7", handle: "@KREYX_7YT", url: "https://www.youtube.com/@KREYX_7YT" },
} as const;

export const authHeadings = {
  signin: "Tizimga kirish",
  signup: "Ro‘yxatdan o‘tish",
  forgot: "Parolni tiklash",
  update: "Yangi parol o‘rnating",
} as const;

export function authMode(value?: string): keyof typeof authHeadings {
  return value === "signup" || value === "forgot" || value === "update" ? value : "signin";
}

export const privatePaths = ["/dashboard", "/studio", "/projects", "/favorites", "/profile", "/settings", "/admin", "/auth", "/account-status"];
export const publicPaths = ["/", "/templates", "/usage", "/privacy", "/terms"];

export function siteOrigin() {
  const raw = process.env.SITE_URL ||
    (process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : "http://localhost:3000");
  return new URL(raw).origin;
}
