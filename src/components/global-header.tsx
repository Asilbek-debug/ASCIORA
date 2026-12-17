"use client";

import Link from "next/link";
import { ArrowUpRight, Moon, Play, Sun, UserRound } from "lucide-react";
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
  return <a className={"creator-link" + (compact ? " creator-link-compact" : "")} href={brand.creator.url} target="_blank" rel="noopener noreferrer" aria-label={`${brand.creator.name} YouTube kanali (${brand.creator.handle}), yangi oynada ochiladi`}>
    <span className="creator-icon"><Play size={10} fill="currentColor" strokeWidth={1.6} /></span>
    <span className="creator-text"><span className="creator-name">{brand.creator.name}</span><small>{brand.creator.handle}</small></span>
    <ArrowUpRight className="creator-arrow" size={13} aria-hidden="true" />
  </a>;
}

export function GlobalHeader({ username }: { username?: string }) {
  const { theme, setTheme } = usePreferences();
  const themeLabel = theme === "dark" ? "Yorug‘ mavzuga o‘tish" : "Qorong‘i mavzuga o‘tish";
  return <header className="global-header">
    <div className="global-header-inner">
      <Logo tagline />
      <nav className="global-nav" aria-label="Sayt bo‘limlari">
        <Link href="/templates">Tayyor shablonlar</Link>
        <Link href="/#features">Imkoniyatlar</Link>
        <Link href={username ? "/dashboard" : "/auth"}>{username ? "Boshqaruv paneli" : "Animatsiya studiyasi"}</Link>
      </nav>
      <div className="global-actions">
        <CreatorLink compact />
        <span className="global-divider" />
        <button type="button" className="icon-button global-theme" title={themeLabel} aria-label={themeLabel} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
        <Link className="header-profile" href={username ? "/profile" : "/auth"} aria-label={username ? "Shaxsiy profil" : "Tizimga kirish"} title={username ?? "Tizimga kirish"}>
          {username ? username.slice(0, 2).toUpperCase() : <UserRound size={17} strokeWidth={1.7} />}
        </Link>
      </div>
    </div>
  </header>;
}
