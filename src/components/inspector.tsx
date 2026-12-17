"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Aperture, Brush, Code2, Crosshair, Eraser, LockKeyhole, RotateCcw, SlidersHorizontal, Sparkles, Type } from "lucide-react";
import { aspects, fonts, masks, type Config, type Mask } from "@/lib/config";
import { usePreferences } from "./preferences";
import type { MaskSelection } from "@/lib/masks";

export type InspectorTab = "Characters" | "Motion" | "Canvas" | "Masks";
type SliderKey = { [K in keyof Config]: Config[K] extends number ? K : never }[keyof Config] & Exclude<keyof Config, "fps">;
const sets = {
  lower: "0123456789abcdefghijklmnopqrstuvwxyz",
  upper: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: ".:;+*%#@&!?$=",
};
type Range = readonly [SliderKey, string, string, number, number, string?, number?];
const motion = [
  ["speed","Animation speed","Animatsiya tezligi",.1,3,"×",.1],
  ["camera","Camera motion","Kamera harakati",0,100,"%"],
  ["parallax","Parallax","Parallaks",0,100,"%"],
  ["blink","Eye blink","Ko‘z yumish",0,100,"%"],
  ["breath","Breathing","Nafas",0,100,"%"],
  ["wind","Wind strength","Shamol kuchi",0,100,"%"],
  ["hair","Hair motion","Soch harakati",0,100,"%"],
  ["foliage","Foliage","Barglar",0,100,"%"],
  ["leaves","Falling leaves","To‘kilayotgan barglar",0,100,"%"],
  ["flowers","Flower motion","Gullar harakati",0,100,"%"],
  ["rain","Rain intensity","Yomg‘ir kuchi",0,100,"%"],
  ["snow","Snow","Qor",0,100,"%"],
  ["fog","Fog","Tuman",0,100,"%"],
  ["particles","Particles","Zarrachalar",0,100,"%"],
  ["light","Lighting","Yoritish",0,100,"%"],
  ["digital","Digital rain","Raqamli yomg‘ir",0,100,"%"],
  ["glitch","Glitch intensity","Glitch kuchi",0,100,"%"],
  ["morph","Character morphing","Belgi almashinuvi",0,100,"%"],
  ["scan","Scanlines","Skaner chiziqlari",0,100,"%"],
] as const satisfies readonly Range[];

export function Inspector({ config, guest, set, reset, tab, selectTab, selection, selectMask, detect, faceStatus }: {
  config: Config; guest: boolean; set: <K extends keyof Config>(key: K, value: Config[K]) => void; reset: () => void;
  tab: InspectorTab; selectTab: (value: InspectorTab) => void;
  selection: MaskSelection | null; selectMask: (value: MaskSelection | null) => void;
  detect: () => void; faceStatus: string;
}) {
  const { t } = usePreferences();
  const [custom, setCustom] = useState(false);
  const selected = selection?.index == null ? null : config.masks[selection.index];
  const maskName = (kind: Mask["kind"]) => t(kind, ["ko‘zlar", "soch", "tana", "barglar"][masks.indexOf(kind)]);
  function changeMask(key: "x" | "y" | "rx" | "ry" | "direction" | "speed" | "strength", value: number) {
    set("masks", config.masks.map((mask, index) => index === selection?.index ? { ...mask, [key]: value } : mask));
  }
  const currentSet = Object.keys(sets).find(key => sets[key as keyof typeof sets] === config.charset) ?? "custom";
  const ranges = (values: readonly Range[]) => values.map(([key, en, uz, min, max, suffix = "", step = 1]) =>
    <label className="range-field" key={key}><span className="field-title">{t(en, uz)} <output>{config[key]}{suffix}</output></span>
      {guest ? <div className="range-static" style={{ "--percent": `${(config[key] - min) / (max - min) * 100}%` } as React.CSSProperties}><i /></div> :
        <input type="range" min={min} max={max} step={step} value={config[key]} onChange={e => set(key, Number(e.target.value))} style={{ "--percent": `${(config[key] - min) / (max - min) * 100}%` } as React.CSSProperties} />}
    </label>);
  function field(label: string, display: ReactNode, input: ReactNode) {
    return <label className="field"><span>{label}</span>{guest ? <div className="field-value">{display}</div> : input}</label>;
  }
  return <aside className="panel inspector">
    <div className="panel-head"><span><SlidersHorizontal size={17} />{t("Inspector", "Parametrlar")}</span>{guest ? <LockKeyhole size={15} className="muted" /> : <button type="button" className="icon-button" onClick={reset} aria-label={t("Reset preset settings", "Shablon sozlamalarini tiklash")} title={t("Reset preset settings", "Shablon sozlamalarini tiklash")}><RotateCcw size={15} /></button>}</div>
    <div className="inspector-tabs" role="tablist" aria-label={t("Inspector tabs", "Parametrlar bo‘limlari")}>
      {([["Characters", "Belgilar", Type], ["Motion", "Harakat", Sparkles], ["Masks", "Maskalar", Crosshair], ["Canvas", "Kanvas", Aperture]] as const).filter(([name]) => name !== "Masks" || !guest).map(([name, uz, Icon]) => <button key={name} type="button" role="tab" aria-selected={tab === name} aria-controls="inspector-fields" onClick={() => selectTab(name)}><Icon size={14} />{t(name, uz)}</button>)}
    </div>
    <div className="inspector-fields" id="inspector-fields" role="tabpanel">
      {tab === "Characters" && <>
        {field(t("Character set", "Belgilar to‘plami"), <><Code2 size={15} />{t(currentSet === "digits" ? "Numbers" : "Alphanumeric", currentSet === "digits" ? "Raqamlar" : "Harf va raqamlar")}</>,
          <select value={custom ? "custom" : currentSet} onChange={e => {
            setCustom(e.target.value === "custom");
            if (e.target.value !== "custom") set("charset", sets[e.target.value as keyof typeof sets]);
          }}><option value="lower">{t("Alphanumeric · lowercase", "Kichik harf va raqamlar")}</option><option value="upper">{t("Alphanumeric · uppercase", "Katta harf va raqamlar")}</option><option value="digits">{t("Numbers", "Raqamlar")}</option><option value="symbols">{t("Symbols", "Maxsus belgilar")}</option><option value="custom">{t("Custom", "Maxsus")}</option></select>)}
        {!guest && (custom || currentSet === "custom") && <input aria-label={t("Custom characters", "Maxsus belgilar")} key={config.preset} defaultValue={config.charset} maxLength={256} onChange={e => { if (/[^\s\p{C}]/u.test(e.target.value)) set("charset", e.target.value); }} />}
        <div className="charset-preview" aria-hidden="true">{config.charset.slice(0, 36)}</div>
        {field(t("Font", "Shrift"), config.font, <select value={config.font} onChange={e => set("font", e.target.value as Config["font"])}>{fonts.map(font => <option key={font}>{font}</option>)}</select>)}
        {ranges([["size","Character size","Belgi o‘lchami",2,22," px"],["density","Density","Zichlik",20,100,"%"]])}
        <div className="inspector-section">{t("Tone & color", "Ton va rang")}</div>
        {ranges([["brightness","Brightness","Yorqinlik",30,210,"%"],["contrast","Contrast","Kontrast",30,220,"%"],["saturation","Saturation","To‘yinganlik",0,220,"%"],["gamma","Gamma","Gamma",.35,2.8,"",.01]])}
        {field(t("Palette", "Palitra"), config.palette, <select value={config.palette} onChange={e => set("palette", e.target.value as Config["palette"])}><option value="original">{t("Image colors", "Rasm ranglari")}</option><option value="tint">{t("Tint", "Tus")}</option><option value="mono">{t("Monochrome", "Oq-qora")}</option><option value="neon">Neon</option></select>)}
        {field(t("Character color", "Belgi rangi"), config.ink, <input type="color" value={config.ink} onChange={e => { set("ink", e.target.value); if (config.palette === "original" || config.palette === "mono") set("palette", "tint"); }} />)}
      </>}
      {tab === "Motion" && ranges(motion)}
      {tab === "Masks" && !guest && <div className="mask-editor">
          <button type="button" className="button" onClick={detect}><Sparkles size={15} />{t("Detect regions", "Hududlarni aniqlash")}</button>
          {faceStatus && <p className="muted" role="status">{faceStatus}</p>}
          <label className="field"><span>{t("Region selection", "Hudud tanlash")}</span>
            <select value={selection ? (selection.index === null ? selection.kind : String(selection.index)) : ""} onChange={event => {
              const value = event.target.value;
              if (!value) { selectMask(null); return; }
              const index = config.masks[Number(value)] ? Number(value) : null;
              const kind = index === null ? value as Mask["kind"] : config.masks[index].kind;
              selectMask({ kind, index, tool: "brush", radius: selection?.radius ?? .065 });
            }}>
              <option value="">{t("Show ASCII preview", "ASCII ko‘rinishini ko‘rsatish")}</option>
              <optgroup label={t("New region", "Yangi hudud")}>{masks.map(kind => <option key={kind} value={kind}>{maskName(kind)}</option>)}</optgroup>
              <optgroup label={t("Saved regions", "Saqlangan hududlar")}>{config.masks.map((mask, index) => <option key={index} value={String(index)}>{maskName(mask.kind)} {index + 1}</option>)}</optgroup>
            </select>
          </label>
          {selection && <>
            <div className="mask-tools">
              {([["brush", "Brush", "Cho‘tka", Brush], ["erase", "Eraser", "O‘chirg‘ich", Eraser], ["ellipse", "Ellipse", "Ellips", Crosshair]] as const).map(([tool, en, uz, Icon]) =>
                <button key={tool} type="button" className={"button compact " + (selection.tool === tool ? "active-button" : "")} aria-pressed={selection.tool === tool} disabled={tool === "erase" && !selected} onClick={() => selectMask({ ...selection, tool })}><Icon size={14} />{t(en, uz)}</button>)}
            </div>
            {selection.tool !== "ellipse" && <label className="range-field"><span className="field-title">{t("Brush size", "Cho‘tka o‘lchami")} <output>{Math.round(selection.radius * 100)}%</output></span><input type="range" min={.025} max={.22} step={.005} value={selection.radius} onChange={event => selectMask({ ...selection, radius: Number(event.target.value) })} /></label>}
            <p className="muted">{t("Paint on the image, then select ASCII preview to see the motion.", "Rasm ustiga chizing, keyin harakatni ko‘rish uchun ASCII ko‘rinishini tanlang.")}</p>
          </>}
          {selected && <>
            {!selected.paint && (["x", "y", "rx", "ry"] as const).map(key => <label className="range-field" key={key}><span className="field-title">{({ x: "X", y: "Y", rx: t("Width", "Kenglik"), ry: t("Height", "Balandlik") })[key]} <output>{Math.round(selected[key] * 100)}%</output></span><input type="range" min={key.length === 2 ? .01 : 0} max={key.length === 2 ? .8 : 1} step={.01} value={selected[key]} onChange={event => changeMask(key, Number(event.target.value))} /></label>)}
            {([
              ["direction", "Motion direction", "Harakat yo‘nalishi", -180, 180, 1, 0, "°"],
              ["speed", "Motion speed", "Harakat tezligi", .1, 3, .1, 1, "×"],
              ["strength", "Motion strength", "Harakat kuchi", 0, 100, 1, 100, "%"],
            ] as const).map(([key, en, uz, min, max, step, fallback, suffix]) => <label className="range-field" key={key}><span className="field-title">{t(en, uz)} <output>{selected[key] ?? fallback}{suffix}</output></span><input type="range" min={min} max={max} step={step} value={selected[key] ?? fallback} onChange={event => changeMask(key, Number(event.target.value))} /></label>)}
            <button className="button danger" type="button" onClick={() => { set("masks", config.masks.filter((_, index) => index !== selection?.index)); selectMask(null); }}>{t("Remove mask", "Maskani olib tashlash")}</button>
          </>}
        </div>}
      {tab === "Canvas" && <>
        {field(t("Aspect ratio", "Kadr nisbati"), config.aspect, <select value={config.aspect} onChange={e => set("aspect", e.target.value as Config["aspect"])}>{aspects.map(a => <option key={a} value={a}>{a === "original" ? t("Original", "Asl rasm") : a === "custom" ? t("Custom", "Maxsus") : a}</option>)}</select>)}
        {config.aspect === "custom" && <div className="form-grid">{(["aspectWidth", "aspectHeight"] as const).map((key, i) => <label className="field" key={key}><span>{i ? t("Ratio height", "Nisbat balandligi") : t("Ratio width", "Nisbat kengligi")}</span><input type="number" min={1} max={9999} value={config[key]} onChange={event => set(key, Math.max(1, Math.min(9999, Math.round(Number(event.target.value)) || 1)))} /></label>)}</div>}
        {field(t("Background", "Fon"), config.background, <input type="color" value={config.background} onChange={e => set("background", e.target.value)} />)}
        {field(t("Preview quality", "Ko‘rish sifati"), config.mode, <select value={config.mode} onChange={e => set("mode", e.target.value as Config["mode"])}><option value="performance">{t("Performance", "Tezlik")}</option><option value="quality">{t("Quality", "Sifat")}</option></select>)}
        {ranges([["zoom","Zoom","Masshtab",75,170,"%"],["duration","Duration","Davomiylik",1,60," s"]])}
        {field(t("Frame rate", "Kadr tezligi"), `${config.fps} FPS`, <select value={config.fps} onChange={e => set("fps", Number(e.target.value) as Config["fps"])}>{[24,30,60].map(n => <option key={n}>{n}</option>)}</select>)}
        {field(t("Loop", "Takrorlash"), config.loop ? t("On", "Yoqilgan") : t("Off", "O‘chirilgan"), <input type="checkbox" checked={config.loop} onChange={e => set("loop", e.target.checked)} />)}
      </>}
    </div>
    {guest && <div className="inspector-footer"><LockKeyhole size={15} /><Link href="/auth">{t("Sign in to edit settings", "Tahrirlash uchun kiring")}</Link></div>}
  </aside>;
}
