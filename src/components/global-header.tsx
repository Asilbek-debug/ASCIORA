"use client";

import Link from "next/link";
import { ArrowUpRight, Globe2, Moon, Play, Sun, UserRound } from "lucide-react";
import { brand } from "@/lib/brand";
import { usePreferences } from "./preferences";

export function Logo({ tagline = false }: { tagline?: boolean }) {
  return <Link href="/" className="brand" aria-label={brand.name}>
    {/* eslint-disable-next-line @next/next/no-img-element -- The vector icon scales without optimization. */}
    <img className="brand-symbol" src={brand.logo} width="44" height="44" alt="" />
    <span className="brand-copy">
      <span className="brand-name">{brand.name}</span>
      {tagline && <small>{brand.slogan}</small>}
    </span>
  </Link>;
}

export function CreatorLink({ compact = false }: { compact?: boolean }) {
  return <a className={"creator-link" + (compact ? " creator-link-compact" : "")} href={brand.creator.url} target="_blank" rel="noopener noreferrer" aria-label={`${brand.creator.name} on YouTube (${brand.creator.handle})`}>
    <span className="creator-icon"><Play size={10} fill="currentColor" strokeWidth={1.6} /></span>
    <span className="creator-text"><span className="creator-name">{brand.creator.name}</span><small>{brand.creator.handle}</small></span>
    <ArrowUpRight className="creator-arrow" size={13} aria-hidden="true" />
  </a>;
}

export function GlobalHeader({ username }: { username?: string }) {
  const { t, language, setLanguage, theme, setTheme } = usePreferences();
  return <header className="global-header">
    <div className="global-header-inner">
      <Logo tagline />
      <nav className="global-nav" aria-label={t("Platform", "Platforma")}>
        <Link href="/templates">{t("Templates", "Shablonlar")}</Link>
        <Link href="/#features">{t("Features", "Imkoniyatlar")}</Link>
        <Link href={username ? "/dashboard" : "/auth"}>{username ? t("Dashboard", "Boshqaruv") : t("Studio", "Studiya")}</Link>
      </nav>
      <div className="global-actions">
        <CreatorLink compact />
        <span className="global-divider" />
        <button type="button" className="icon-button global-language" title={t("Switch language", "Tilni almashtirish")} aria-label={t("Switch language", "Tilni almashtirish")} onClick={() => setLanguage(language === "en" ? "uz" : "en")}><Globe2 size={15} /><b>{language.toUpperCase()}</b></button>
        <button type="button" className="icon-button global-theme" title={t("Switch theme", "Mavzuni almashtirish")} aria-label={t("Switch theme", "Mavzuni almashtirish")} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
        <Link className="header-profile" href={username ? "/profile" : "/auth"} aria-label={username ? t("Profile", "Profil") : t("Sign in", "Kirish")} title={username ?? t("Sign in", "Kirish")}>
          {username ? username.slice(0, 2).toUpperCase() : <UserRound size={17} strokeWidth={1.7} />}
        </Link>
      </div>
    </div>
  </header>;
}
