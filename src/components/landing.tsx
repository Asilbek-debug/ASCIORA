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

const initial = "hologram";
const heroConfig: Config = {
  ...presetConfig(initial), aspect: "16:9", zoom: 116, density: 93, size: 8,
  background: "#050e18", ink: "#53e7e6", light: 65, particles: 28, scan: 48, glitch: 0, morph: 10,
};
const landingPresets: PresetId[] = [initial, ...featured.slice(1)];

export function Landing({ signedIn = false }: { signedIn?: boolean }) {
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
        <p className="landing-eyebrow"><span /><Braces size={15} />ASCII ANIMATSIYA STUDIYASI</p>
        <h1>Rasmlaringizga <span>harakat bering.</span></h1>
        <p className="landing-lede">Rasmingizdan harf va raqamlar yordamida animatsiya yarating. Rang va harakatni sozlang, natijani 4K gacha sifatda saqlang.</p>
        <div className="landing-buttons">
          <Link className="button primary" href={signedIn ? "/studio" : "/auth?mode=signup"}>{signedIn ? "Studiyani ochish" : "Boshlash"}<ArrowRight size={17} /></Link>
          <Link className="button" href="/templates">Tayyor shablonlar<ArrowUpRight size={16} /></Link>
        </div>
        <div className="landing-specs">
          <span><AudioLines size={16} />Jonli natija</span>
          <span><ArrowDownToLine size={16} />4K gacha eksport</span>
        </div>
      </div>
      <div className={"hero-console " + (expanded ? "hero-console-expanded" : "")} ref={stage}>
        <div className="hero-console-top">
          <strong><CircleDot size={14} />Jonli natija</strong>
          <span>{presetsById[preset].name}</span>
        </div>
        <div className="hero-image">
          <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
          <Preview config={config} clock={clock} source={source} poster={`/media/${preset}.webp`} />
          {failure && <span className="hero-static-label">Harakatsiz ko‘rinish</span>}
        </div>
        <div className="hero-playback">
          <button type="button" className="play-button" disabled={!source} onClick={() => { clock.current.playing = !clock.current.playing; setPlaying(clock.current.playing); }} aria-label={playing ? "To‘xtatib turish" : "Ijro etish"}>{playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}</button>
          <span className="hero-render-label"><span />ASCII <i>·</i> {config.fps} kadr/soniya</span>
          <button type="button" className="icon-button" onClick={fullscreen} aria-label="To‘liq ekran"><Expand size={17} /></button>
        </div>
      </div>
    </section>
    <section className="landing-section" id="motion-templates" aria-labelledby="motion-title">
      <div className="landing-section-head">
        <div><h2 id="motion-title"><Sparkles size={22} />Tayyor shablonlar</h2><p>Shablonni tanlang va animatsiya qanday o‘zgarishini ko‘ring.</p></div>
        <Link href="/templates" className="text-link">Barcha 10 ta shablon <ArrowRight size={17} /></Link>
      </div>
      <PresetCards ids={landingPresets} active={preset} apply={select} source={source} />
    </section>
    <section className="landing-section landing-features" id="features" aria-labelledby="features-title">
      <div className="landing-section-head"><div><h2 id="features-title">Studiya imkoniyatlari</h2><p>Rasm yuklashdan tayyor videoni saqlashgacha.</p></div></div>
      <div className="landing-feature-grid">
        {([
          [Braces, "Belgilarni sozlash", "Belgilar zichligi, ranglar va kontrastni sozlab, o‘zgarishni darhol ko‘ring."],
          [ScanFace, "Rasm qismlarini jonlantirish", "Rasmning kerakli qismini jonlantiring, kamera harakatini sozlang yoki yomg‘ir va qor qo‘shing."],
          [Layers3, "4K gacha eksport", "Natijani yotiq, tik yoki o‘zingiz belgilagan nisbatda saqlang."],
          [ShieldCheck, "Qurilmangizda ishlov berish", "Animatsiya qurilmangizda tayyorlanadi. Saqlagan loyihalaringizga hisobingiz orqali qaytasiz."],
        ] as const).map(([Icon, heading, description]) => <article className="landing-feature" key={heading}><Icon size={23} /><h3>{heading}</h3><p>{description}</p></article>)}
      </div>
    </section>
    <footer className="landing-footer">
      <div><Logo /><p>{brand.slogan}</p></div>
      <nav aria-label="Qo‘shimcha havolalar">
        <Link href="/privacy">Maxfiylik</Link><Link href="/terms">Shartlar</Link><Link href="/usage">Yordam</Link>
      </nav>
      <CreatorLink />
    </footer>
  </main>;
}
