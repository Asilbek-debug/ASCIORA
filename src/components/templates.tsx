"use client";
import { useEffect, useRef, useState } from "react";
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

export function Templates({ member }: { member?: Member }) {
  const { t, language } = usePreferences();
  const router = useRouter();
  const [source, setSource] = useState<PixelSource | null>(null);
  const [selected, setSelected] = useState<PresetId>("cosmic");
  const [notice, setNotice] = useState("");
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
      <div className="template-visual"><Preview source={source} config={presetConfig(selected)} poster={`/media/${selected}.webp`} /></div>
      <div className="template-copy"><h2>{presetsById[selected].name}</h2><p className="muted">{presetsById[selected].tagline[language === "uz" ? 1 : 0]}</p>
        <div className="template-actions"><button className="button" type="button" onClick={() => setSelected("cosmic")}><RotateCcw size={15} />{t("Reset", "Tiklash")}</button>
        {member ? <button className="button primary" type="button" onClick={() => router.push("/studio?preset=" + selected)}>{t("Apply in studio", "Studiyada qo‘llash")}<ArrowRight size={16} /></button> : <Link className="button primary" href="/auth">{t("Sign in to apply", "Qo‘llash uchun kiring")}<ArrowRight size={16} /></Link>}</div>
      </div>
    </section>
    <PresetCards ids={[...presetIds]} active={selected} apply={id => {
      setSelected(id);
      if (matchMedia("(max-width: 595px)").matches) feature.current?.scrollIntoView({ block: "start" });
    }} source={source} />
  </main></Shell>;
}
