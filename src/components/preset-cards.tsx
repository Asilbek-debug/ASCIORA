"use client";
import { ArrowUpRight, AudioLines, Check, Film, Grid2X2, Heart, Orbit, Play, Radio, ScanLine, Snowflake, Sparkles, Terminal, Waves } from "lucide-react";
import { useRef, useState } from "react";
import { presetConfig, presetsById, type PresetId } from "@/lib/config";
import type { PixelSource } from "@/lib/image";
import { Preview } from "./preview";
import { usePreferences } from "./preferences";

const icons = { anime: Waves, matrix: Grid2X2, portrait: Film, neon: Sparkles, terminal: Terminal, glitch: AudioLines, snow: Snowflake, cosmic: Orbit, hologram: ScanLine, wallpaper: Radio };
export const featured: PresetId[] = ["cosmic", "neon", "matrix", "anime"];
const playConfig = Object.fromEntries(Object.keys(presetsById).map((id) => [id, { ...presetConfig(id as PresetId), size: 9, mode: "performance" as const }])) as Record<PresetId, ReturnType<typeof presetConfig>>;

export function PresetCards({ ids, active, apply, source, favorites, favorite, pending }: {
  ids: PresetId[]; active?: PresetId; apply: (id: PresetId) => void; source: PixelSource | null;
  favorites?: PresetId[]; favorite?: (id: PresetId) => void; pending?: PresetId | null;
}) {
  return <div className="preset-grid">{ids.map(id => <Card key={id} id={id} active={active === id} apply={apply} source={source}
    favorited={favorites?.includes(id)} favorite={favorite} busy={!!pending} />)}</div>;
}

function Card({ id, active, apply, source, favorited = false, favorite, busy }: {
  id: PresetId; active: boolean; apply: (id: PresetId) => void; source: PixelSource | null;
  favorited?: boolean; favorite?: (id: PresetId) => void; busy: boolean;
}) {
  const { t, language } = usePreferences();
  const [playing, play] = useState(false);
  const enter = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preset = presetsById[id];
  const Icon = icons[id];
  return <article className={"preset-card " + (active ? "preset-active" : "")} style={{ "--preset-color": preset.color } as React.CSSProperties} onPointerEnter={() => { enter.current = setTimeout(() => play(true), 150); }} onPointerLeave={() => { if (enter.current) clearTimeout(enter.current); play(false); }}>
    <button type="button" className="preset-art" onClick={() => play(v => !v)} aria-label={`${t("Preview", "Ko‘rish")} ${preset.name}`} aria-pressed={playing}>
      {playing && source ? <Preview config={playConfig[id]} source={source} small /> : <span className="preset-image" style={{ backgroundImage: `url(/media/${id}.webp)` }} />}
      <span className="preset-emblem"><Icon size={15} /></span><span className="preset-play"><Play size={12} fill="currentColor" /></span>
    </button>
    <div className="preset-actions">
      <button type="button" className="preset-caption" onClick={() => apply(id)} aria-label={`${t("Apply", "Qo‘llash")} ${preset.name}`} aria-pressed={active}>
        <span><strong>{preset.name}</strong><small>{preset.tagline[language === "en" ? 0 : 1]}</small></span>
        {active ? <Check size={16} /> : <ArrowUpRight size={15} />}
      </button>
      {favorite && <button className={"icon-button " + (favorited ? "active-icon" : "")} title={t("Favorite template", "Shablonni saralash")}
        aria-label={`${favorited ? t("Unfavorite", "Saralangandan olish") : t("Favorite", "Saralash")} ${preset.name}`}
        aria-pressed={favorited} disabled={busy} type="button" onClick={() => favorite(id)}><Heart size={15} fill={favorited ? "currentColor" : "none"} /></button>}
    </div>
  </article>;
}
