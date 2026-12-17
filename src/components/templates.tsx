"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LayoutGrid, RotateCcw } from "lucide-react";
import { exampleSource, presetIds, presetsById, type PresetId } from "@/lib/config";
import { decodeImage, fetchImage, type PixelSource } from "@/lib/image";
import { PresetCards } from "./preset-cards";
import { Preview } from "./preview";
import { Shell, type Member } from "./shell";
import { usePreferences } from "./preferences";
import { presetConfig } from "@/lib/config";
import { useTemplateFavorites } from "./template-favorites";

export function Templates({ member, favoriteIds = [] }: { member?: Member; favoriteIds?: PresetId[] }) {
  const { t, language } = usePreferences();
  const router = useRouter();
  const [source, setSource] = useState<PixelSource | null>(null);
  const [selected, setSelected] = useState<PresetId>("cosmic");
  const [changes, setChanges] = useState<{ speed?: number; density?: number }>({});
  const config = useMemo(() => ({ ...presetConfig(selected), ...changes }), [selected, changes]);
  const [notice, setNotice] = useState("");
  const favorites = useTemplateFavorites(favoriteIds, !!member);
  const feature = useRef<HTMLElement>(null);
  useEffect(() => {
    let live = true;
    void fetchImage(exampleSource, true).then(blob => decodeImage(blob)).then(value => { if (live) setSource(value); }).catch(error => { if (live) setNotice(error.message); });
    return () => { live = false; };
  }, []);
  return <Shell member={member} title={t("Templates", "Shablonlar")}><main className="inner-page">
    <div className="page-heading"><div><div className="heading-kicker"><LayoutGrid size={16} />{t("Motion library", "Harakat kutubxonasi")}</div><h1>{t("Templates", "Shablonlar")}</h1><p>{t("Preview ten motion styles and start a project with your favorite.", "O‘nta uslubni ko‘ring va yoqqani bilan loyiha yarating.")}</p></div></div>
    {notice && <p className="notice error" role="alert">{notice}</p>}
    <section className="panel template-feature" ref={feature}>
      <div className="template-visual"><Preview source={source} config={config} poster={`/media/${selected}.webp`} /></div>
      <div className="template-copy"><h2>{presetsById[selected].name}</h2><p className="muted">{presetsById[selected].tagline[language === "uz" ? 1 : 0]}</p>
        <label className="range-field"><span className="field-title">{t("Animation speed", "Animatsiya tezligi")} <output>{config.speed}×</output></span><input type="range" min={.1} max={3} step={.1} value={config.speed} onChange={event => setChanges(prev => ({ ...prev, speed: Number(event.target.value) }))} /></label>
        <label className="range-field"><span className="field-title">{t("Character density", "Belgilar zichligi")} <output>{config.density}%</output></span><input type="range" min={20} max={100} value={config.density} onChange={event => setChanges(prev => ({ ...prev, density: Number(event.target.value) }))} /></label>
        <div className="template-actions"><button className="button" type="button" onClick={() => setChanges({})}><RotateCcw size={15} />{t("Reset", "Tiklash")}</button>
        {member ? <button className="button primary" type="button" onClick={() => router.push(`/studio?preset=${selected}&speed=${config.speed}&density=${config.density}`)}>{t("Apply in studio", "Studiyada qo‘llash")}<ArrowRight size={16} /></button> : <Link className="button primary" href="/auth">{t("Sign in to apply", "Qo‘llash uchun kiring")}<ArrowRight size={16} /></Link>}</div>
      </div>
    </section>
    {favorites.feedback && <p className={favorites.feedback.error ? "notice error" : "workspace-toast"} role={favorites.feedback.error ? "alert" : "status"}>{favorites.feedback.text}</p>}
    <PresetCards ids={[...presetIds]} {...favorites} active={selected} apply={id => {
      setSelected(id); setChanges({});
      if (matchMedia("(max-width: 595px)").matches) feature.current?.scrollIntoView({ block: "start" });
    }} source={source} />
  </main></Shell>;
}
