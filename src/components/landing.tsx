"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, ArrowRight, ArrowUpRight, AudioLines, Braces, CircleDot, Expand, Layers3, Pause, Play, ScanFace, ShieldCheck, Sparkles } from "lucide-react";
import { exampleSource, presetConfig, presetsById, type Config, type PresetId } from "@/lib/config";
import { decodeImage, fetchImage, type PixelSource } from "@/lib/image";
import { brand } from "@/lib/brand";
import { CreatorLink, Logo } from "./global-header";
import { featured, PresetCards } from "./preset-cards";
import { Preview, type Clock } from "./preview";
import { usePreferences } from "./preferences";

const initial = "hologram";
const heroConfig: Config = {
  ...presetConfig(initial), aspect: "16:9", zoom: 116, density: 93, size: 8,
  background: "#050e18", ink: "#53e7e6", light: 65, particles: 28, scan: 48, glitch: 0, morph: 10,
};
const landingPresets: PresetId[] = [initial, ...featured.slice(1)];

export function Landing({ signedIn = false }: { signedIn?: boolean }) {
  const { t, language } = usePreferences();
  const [preset, setPreset] = useState<PresetId>(initial);
  const [source, setSource] = useState<PixelSource | null>(null);
  const [playing, setPlaying] = useState(true);
  const [failure, setFailure] = useState(false);
  const clock = useRef<Clock>({ time: 0, playing: true, render: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const config = preset === initial ? heroConfig : presetConfig(preset);
  useEffect(() => {
    let mounted = true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clock.current.playing = false;
      queueMicrotask(() => { if (mounted) setPlaying(false); });
    }
    void fetchImage(exampleSource, true).then(blob => decodeImage(blob)).then(pixels => {
      if (mounted) setSource(pixels);
    }).catch(() => { if (mounted) setFailure(true); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setExpanded(false); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);

  function select(id: PresetId) {
    setPreset(id);
    clock.current.time = 0;
    clock.current.render++;
    stage.current?.scrollIntoView({ block: "nearest" });
  }

  function fullscreen() {
    if (expanded) setExpanded(false);
    else if (document.fullscreenElement) void document.exitFullscreen();
    else if (stage.current?.requestFullscreen) void stage.current.requestFullscreen().catch(() => setExpanded(true));
    else setExpanded(true);
  }

  return <main className="landing">
    <section className="landing-hero">
      <div className="landing-intro">
        <p className="landing-eyebrow"><span /><Braces size={15} />{t("ASCII MOTION STUDIO", "ASCII ANIMATSIYA STUDIYASI")}</p>
        <h1>{t("Turn Images into", "Rasmlarni jonli")} <span>{t("Living ASCII Art.", "ASCII asariga aylantiring.")}</span></h1>
        <p className="landing-lede">{t("Give a still image a new rhythm. Shape light, detail and motion with letters and numbers, then export your artwork in up to 4K.", "Harakatsiz rasmga yangi ritm bering. Yorug‘lik, detal va harakatni harf hamda raqamlar bilan yarating va asaringizni 4K gacha eksport qiling.")}</p>
        <div className="landing-buttons">
          <Link className="button primary" href={signedIn ? "/studio" : "/auth?mode=signup"}>{signedIn ? t("Open Studio", "Studiyani ochish") : t("Get Started", "Boshlash")}<ArrowRight size={17} /></Link>
          <Link className="button" href="/templates">{t("Explore Templates", "Shablonlarni ko‘rish")}<ArrowUpRight size={16} /></Link>
        </div>
        <div className="landing-specs">
          <span><AudioLines size={16} />{t("Real-time preview", "Jonli ko‘rish")}</span>
          <span><ArrowDownToLine size={16} />{t("4K UHD export", "4K UHD eksport")}</span>
        </div>
      </div>
      <div className={"hero-console " + (expanded ? "hero-console-expanded" : "")} ref={stage}>
        <div className="hero-console-top">
          <strong><CircleDot size={14} />{t("Live Preview", "Jonli ko‘rish")}</strong>
          <span>{presetsById[preset].name}</span>
        </div>
        <div className="hero-image">
          <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
          <Preview config={config} clock={clock} source={source} poster={`/media/${preset}.webp`} />
          {failure && <span className="hero-static-label">{t("Still preview", "Harakatsiz namuna")}</span>}
        </div>
        <div className="hero-playback">
          <button type="button" className="play-button" disabled={!source} onClick={() => { clock.current.playing = !clock.current.playing; setPlaying(clock.current.playing); }} aria-label={playing ? t("Pause", "Pauza") : t("Play", "Ijro")}>{playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}</button>
          <span className="hero-render-label"><span />ASCII <i>·</i> {config.fps} FPS</span>
          <button type="button" className="icon-button" onClick={fullscreen} aria-label={t("Fullscreen", "To‘liq ekran")}><Expand size={17} /></button>
        </div>
      </div>
    </section>
    <section className="landing-section" id="motion-templates" aria-labelledby="motion-title">
      <div className="landing-section-head">
        <div><h2 id="motion-title"><Sparkles size={22} />{t("Animation templates", "Animatsiya shablonlari")}</h2><p>{t("Pick a style to see it in the live preview.", "Uslub tanlab, uni jonli ko‘ring.")}</p></div>
        <Link href="/templates" className="text-link">{t("Browse all 10 templates", "O‘nta shablonni ko‘rish")} <ArrowRight size={17} /></Link>
      </div>
      <PresetCards ids={landingPresets} active={preset} apply={select} source={source} />
    </section>
    <section className="landing-section landing-features" id="features" aria-labelledby="features-title">
      <div className="landing-section-head"><div><h2 id="features-title">{t("Inside the Studio", "Studiya imkoniyatlari")}</h2><p>{t("From the first glyph to the final render.", "Birinchi belgidan yakuniy rendergacha.")}</p></div></div>
      <div className="landing-feature-grid">
        {([
          [Braces, t("Precision ASCII", "Aniq ASCII"), t("Tune glyphs, density, color and contrast in real time.", "Belgilar, zichlik, rang va kontrastni jonli sozlang.")],
          [ScanFace, t("Regional motion", "Hududiy harakat"), t("Add camera motion, weather and local deformation with masks.", "Maskalar bilan kamera harakati, ob-havo va mahalliy deformatsiya qo‘shing.")],
          [Layers3, t("4K export", "4K eksport"), t("Render images or animated video in landscape, portrait and custom ratios.", "Landshaft, portret va maxsus nisbatlarda rasm yoki animatsiya eksport qiling.")],
          [ShieldCheck, t("On-device rendering", "Qurilmada renderlash"), t("Render on your device and keep saved project images in private storage.", "Qurilmangizda renderlang va loyiha rasmlarini shaxsiy xotirada saqlang.")],
        ] as const).map(([Icon, heading, description]) => <article className="landing-feature" key={heading}><Icon size={23} /><h3>{heading}</h3><p>{description}</p></article>)}
      </div>
    </section>
    <footer className="landing-footer">
      <div><Logo /><p>{brand.slogan}</p></div>
      <nav aria-label={language === "uz" ? "Qo‘shimcha havolalar" : "More links"}>
        <Link href="/privacy">{t("Privacy", "Maxfiylik")}</Link><Link href="/terms">{t("Terms", "Shartlar")}</Link><Link href="/usage">{t("Help", "Yordam")}</Link>
      </nav>
      <CreatorLink />
    </footer>
  </main>;
}
