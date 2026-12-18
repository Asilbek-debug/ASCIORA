"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Aperture, Brush, Code2, Crosshair, Eraser, LockKeyhole, RotateCcw, SlidersHorizontal, Sparkles, Type } from "lucide-react";
import { aspects, fonts, masks, type Config, type Mask } from "@/lib/config";
import type { MaskSelection } from "@/lib/masks";
import { aspectLabel, formatNumber } from "@/lib/uzbek-format";

export type InspectorTab = "Characters" | "Motion" | "Canvas" | "Masks";
type SliderKey = { [K in keyof Config]: Config[K] extends number ? K : never }[keyof Config] & Exclude<keyof Config, "fps">;
const sets = {
  lower: "0123456789abcdefghijklmnopqrstuvwxyz",
  upper: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: ".:;+*%#@&!?$=",
};
type Range = readonly [SliderKey, string, number, number, string?, number?];
const motion = [
  ["speed", "Harakat tezligi", .1, 3, "×", .1],
  ["camera", "Kamera harakati", 0, 100, "%"],
  ["parallax", "Chuqurlik effekti", 0, 100, "%"],
  ["blink", "Ko‘z yumib ochish", 0, 100, "%"],
  ["breath", "Nafas olish harakati", 0, 100, "%"],
  ["wind", "Shamol kuchi", 0, 100, "%"],
  ["hair", "Soch harakati", 0, 100, "%"],
  ["foliage", "Barglarning tebranishi", 0, 100, "%"],
  ["leaves", "Barglarning to‘kilishi", 0, 100, "%"],
  ["flowers", "Gullar harakati", 0, 100, "%"],
  ["rain", "Yomg‘ir kuchi", 0, 100, "%"],
  ["snow", "Qor yog‘ishi", 0, 100, "%"],
  ["fog", "Tuman qalinligi", 0, 100, "%"],
  ["particles", "Mayda zarrachalar", 0, 100, "%"],
  ["light", "Yorug‘lik o‘zgarishi", 0, 100, "%"],
  ["digital", "Raqamli yomg‘ir", 0, 100, "%"],
  ["glitch", "Tasvir buzilishi", 0, 100, "%"],
  ["morph", "Belgilar almashishi", 0, 100, "%"],
  ["scan", "Yorug‘ chiziqlar", 0, 100, "%"],
] as const satisfies readonly Range[];
const fontName = (font: Config["font"]) => font === "monospace" ? "Bir xil kenglikdagi shrift" : font;
const palettes = { original: "Asl ranglar", tint: "Bitta rang tusi", mono: "Oq-qora", neon: "Neon" } as const;

export function Inspector({ config, guest, set, reset, tab, selectTab, selection, selectMask, detect, faceStatus }: {
  config: Config; guest: boolean; set: <K extends keyof Config>(key: K, value: Config[K]) => void; reset: () => void;
  tab: InspectorTab; selectTab: (value: InspectorTab) => void;
  selection: MaskSelection | null; selectMask: (value: MaskSelection | null) => void;
  detect: () => void; faceStatus: string;
}) {
  const [custom, setCustom] = useState(false);
  const selected = selection?.index == null ? null : config.masks[selection.index];
  const maskName = (kind: Mask["kind"]) => ({ eyes: "Ko‘zlar", hair: "Soch", body: "Tana", foliage: "Barglar" })[kind];
  function changeMask(key: "x" | "y" | "rx" | "ry" | "direction" | "speed" | "strength", value: number) {
    set("masks", config.masks.map((mask, index) => index === selection?.index ? { ...mask, [key]: value } : mask));
  }
  const currentSet = Object.keys(sets).find(key => sets[key as keyof typeof sets] === config.charset) ?? "custom";
  const ranges = (values: readonly Range[]) => values.map(([key, label, min, max, suffix = "", step = 1]) =>
    <label className="range-field" key={key}><span className="field-title">{label} <output>{formatNumber(config[key])}{suffix}</output></span>
      {guest ? <div className="range-static" style={{ "--percent": `${(config[key] - min) / (max - min) * 100}%` } as React.CSSProperties}><i /></div> :
        <input type="range" aria-label={label} min={min} max={max} step={step} value={config[key]} onChange={e => set(key, Number(e.target.value))} style={{ "--percent": `${(config[key] - min) / (max - min) * 100}%` } as React.CSSProperties} />}
    </label>);
  function field(label: string, display: ReactNode, input: ReactNode) {
    return <label className="field"><span>{label}</span>{guest ? <div className="field-value">{display}</div> : input}</label>;
  }
  return <aside className="panel inspector">
    <div className="panel-head"><span><SlidersHorizontal size={17} />Sozlamalar</span>{guest ? <LockKeyhole size={15} className="muted" /> : <button type="button" className="icon-button" onClick={() => { setCustom(false); reset(); }} aria-label="Shablonning dastlabki sozlamalarini tiklash" title="Shablonning dastlabki sozlamalarini tiklash"><RotateCcw size={15} /></button>}</div>
    <div className="inspector-tabs" role="tablist" aria-label="Sozlama bo‘limlari">
      {([["Characters", "Belgilar", Type], ["Motion", "Harakat", Sparkles], ["Masks", "Maskalar", Crosshair], ["Canvas", "Kadr", Aperture]] as const).filter(([name]) => name !== "Masks" || !guest).map(([name, label, Icon]) => <button key={name} type="button" role="tab" aria-selected={tab === name} aria-controls="inspector-fields" onClick={() => selectTab(name)}><Icon size={14} />{label}</button>)}
    </div>
    <div className="inspector-fields" id="inspector-fields" role="tabpanel">
      {tab === "Characters" && <>
        {field("Belgilar to‘plami", <><Code2 size={15} />{currentSet === "digits" ? "Raqamlar" : "Harf va raqamlar"}</>,
          <select value={custom ? "custom" : currentSet} onChange={e => {
            setCustom(e.target.value === "custom");
            if (e.target.value !== "custom") set("charset", sets[e.target.value as keyof typeof sets]);
          }}><option value="lower">Kichik harflar va raqamlar</option><option value="upper">Katta harflar va raqamlar</option><option value="digits">Raqamlar</option><option value="symbols">Maxsus belgilar</option><option value="custom">Maxsus</option></select>)}
        {!guest && (custom || currentSet === "custom") && <input aria-label="Maxsus belgilar" key={config.preset} defaultValue={config.charset} maxLength={256} onChange={e => { if (/[^\s\p{C}]/u.test(e.target.value)) set("charset", e.target.value); }} />}
        <div className="charset-preview" aria-hidden="true">{config.charset.slice(0, 36)}</div>
        {field("Shrift", fontName(config.font), <select value={config.font} onChange={e => set("font", e.target.value as Config["font"])}>{fonts.map(font => <option key={font} value={font}>{fontName(font)}</option>)}</select>)}
        {ranges([["size", "Belgilar o‘lchami", 2, 22, " piksel"], ["density", "Belgilar zichligi", 20, 100, "%"]])}
        <div className="inspector-section">Yorug‘lik va rang</div>
        {ranges([["brightness", "Yorqinlik", 30, 210, "%"], ["contrast", "Kontrast", 30, 220, "%"], ["saturation", "Rang to‘yinganligi", 0, 220, "%"], ["gamma", "O‘rta tuslar yorqinligi", .35, 2.8, "", .01]])}
        {field("Rang uslubi", palettes[config.palette], <select value={config.palette} onChange={e => set("palette", e.target.value as Config["palette"])}>{Object.entries(palettes).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>)}
        {field("Belgilar rangi", config.ink, <input type="color" value={config.ink} onChange={e => { set("ink", e.target.value); if (config.palette === "original" || config.palette === "mono") set("palette", "tint"); }} />)}
      </>}
      {tab === "Motion" && ranges(motion)}
      {tab === "Masks" && !guest && <div className="mask-editor">
          <button type="button" className="button" onClick={detect}><Sparkles size={15} />Harakatlanadigan joylarni aniqlash</button>
          {faceStatus && <p className="muted" role="status">{faceStatus}</p>}
          <label className="field"><span>Rasm qismini tanlash</span>
            <select value={selection ? (selection.index === null ? selection.kind : String(selection.index)) : ""} onChange={event => {
              const value = event.target.value;
              if (!value) { selectMask(null); return; }
              const index = config.masks[Number(value)] ? Number(value) : null;
              const kind = index === null ? value as Mask["kind"] : config.masks[index].kind;
              selectMask({ kind, index, tool: "brush", radius: selection?.radius ?? .065 });
            }}>
              <option value="">Jonli natijaga qaytish</option>
              <optgroup label="Yangi joy belgilash">{masks.map(kind => <option key={kind} value={kind}>{maskName(kind)}</option>)}</optgroup>
              <optgroup label="Belgilangan joylar">{config.masks.map((mask, index) => <option key={index} value={String(index)}>{maskName(mask.kind)} {index + 1}</option>)}</optgroup>
            </select>
          </label>
          {selection && <>
            <div className="mask-tools">
              {([["brush", "Cho‘tka", Brush], ["erase", "O‘chirg‘ich", Eraser], ["ellipse", "Ellips", Crosshair]] as const).map(([tool, label, Icon]) =>
                <button key={tool} type="button" className={"button compact " + (selection.tool === tool ? "active-button" : "")} aria-pressed={selection.tool === tool} disabled={tool === "erase" && !selected} onClick={() => selectMask({ ...selection, tool })}><Icon size={14} />{label}</button>)}
            </div>
            {selection.tool !== "ellipse" && <label className="range-field"><span className="field-title">Cho‘tka o‘lchami <output>{Math.round(selection.radius * 100)}%</output></span><input type="range" min={.025} max={.22} step={.005} value={selection.radius} onChange={event => selectMask({ ...selection, radius: Number(event.target.value) })} /></label>}
            <p className="muted">Harakatlanadigan joyni rasm ustida belgilang. Natijani ko‘rish uchun jonli ko‘rinishga qayting.</p>
          </>}
          {selected && <>
            {!selected.paint && (["x", "y", "rx", "ry"] as const).map(key => <label className="range-field" key={key}><span className="field-title">{({ x: "X", y: "Y", rx: "Kenglik", ry: "Balandlik" })[key]} <output>{Math.round(selected[key] * 100)}%</output></span><input type="range" min={key.length === 2 ? .01 : 0} max={key.length === 2 ? .8 : 1} step={.01} value={selected[key]} onChange={event => changeMask(key, Number(event.target.value))} /></label>)}
            {([
              ["direction", "Harakat yo‘nalishi", -180, 180, 1, 0, "°"],
              ["speed", "Harakat tezligi", .1, 3, .1, 1, "×"],
              ["strength", "Harakat kuchi", 0, 100, 1, 100, "%"],
            ] as const).map(([key, label, min, max, step, fallback, suffix]) => <label className="range-field" key={key}><span className="field-title">{label} <output>{formatNumber(selected[key] ?? fallback)}{suffix}</output></span><input type="range" min={min} max={max} step={step} value={selected[key] ?? fallback} onChange={event => changeMask(key, Number(event.target.value))} /></label>)}
            <button className="button danger" type="button" onClick={() => { set("masks", config.masks.filter((_, index) => index !== selection?.index)); selectMask(null); }}>Belgilangan joyni o‘chirish</button>
          </>}
        </div>}
      {tab === "Canvas" && <>
        {field("Tomonlar nisbati", aspectLabel(config.aspect), <select value={config.aspect} onChange={e => set("aspect", e.target.value as Config["aspect"])}>{aspects.map(a => <option key={a} value={a}>{aspectLabel(a)}</option>)}</select>)}
        {config.aspect === "custom" && <div className="form-grid">{(["aspectWidth", "aspectHeight"] as const).map((key, i) => <label className="field" key={key}><span>{i ? "Balandlik ulushi" : "Kenglik ulushi"}</span><input type="number" min={1} max={9999} value={config[key]} onChange={event => set(key, Math.max(1, Math.min(9999, Math.round(Number(event.target.value)) || 1)))} /></label>)}</div>}
        {field("Fon", config.background, <input type="color" value={config.background} onChange={e => set("background", e.target.value)} />)}
        {field("Jonli natija sifati", config.mode === "performance" ? "Tezroq ishlash" : "Yuqori sifat", <select value={config.mode} onChange={e => set("mode", e.target.value as Config["mode"])}><option value="performance">Tezroq ishlash</option><option value="quality">Yuqori sifat</option></select>)}
        {ranges([["zoom", "Tasvir masshtabi", 75, 170, "%"], ["duration", "Davomiylik", 1, 60, " soniya"]])}
        {field("Soniyasiga kadrlar", config.fps, <select value={config.fps} onChange={e => set("fps", Number(e.target.value) as Config["fps"])}>{[24,30,60].map(n => <option key={n}>{n}</option>)}</select>)}
        {field("Takrorlash", config.loop ? "Yoqilgan" : "O‘chirilgan", <input type="checkbox" checked={config.loop} onChange={e => set("loop", e.target.checked)} />)}
      </>}
    </div>
    {guest && <div className="inspector-footer"><LockKeyhole size={15} /><Link href="/auth">Tahrirlash uchun tizimga kiring</Link></div>}
  </aside>;
}
