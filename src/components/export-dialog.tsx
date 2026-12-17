"use client";

import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, X } from "lucide-react";
import { aspects, type Config } from "@/lib/config";
import { aspectValue, exportDimensions, formats, resolutions, type Format, type Resolution } from "@/lib/dimensions";
import { bitrateFor, encode } from "@/lib/export";
import type { PixelSource } from "@/lib/image";
import { api } from "@/lib/projects";
import { usePreferences } from "./preferences";

export function ExportDialog({ source, config, name, time, close }: { source: PixelSource; config: Config; name: string; time: number; close: () => void }) {
  const { t } = usePreferences();
  const dialog = useRef<HTMLDialogElement>(null);
  const controller = useRef<AbortController | null>(null);
  const objectUrl = useRef("");
  const [format, setFormat] = useState<Format>("png");
  const [resolution, setResolution] = useState<Resolution>(1080);
  const [aspect, setAspect] = useState(config.aspect);
  const [duration, setDuration] = useState(config.duration);
  const [custom, setCustom] = useState(![5,10,15,30,60].includes(config.duration));
  const [fps, setFps] = useState(config.fps);
  const [status, setStatus] = useState<"idle" | "running" | "done">("idle");
  const [error, setError] = useState("");
  const [percentage, setPercentage] = useState(0);
  const [result, setResult] = useState<{ url: string; bytes: number; name: string }>();
  const { width, height } = exportDimensions(resolution, aspectValue(aspect, source.ratio));
  const isVideo = format === "webm" || format === "mp4";
  const estimate = isVideo ? bitrateFor(width, height, fps) * duration / 8 : width * height * (format === "png" ? 1.2 : .35);
  const mb = (bytes: number) => (bytes / 1_000_000).toFixed(2);

  useEffect(() => {
    dialog.current?.showModal();
    return () => { controller.current?.abort(); if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); };
  }, []);

  async function run() {
    if (controller.current) return;
    const job = new AbortController();
    controller.current = job;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    setResult(undefined); setStatus("running"); setPercentage(0); setError("");
    try {
      const blob = await encode({ source, config: { ...config, duration, fps, aspect }, format, width, height, time, signal: job.signal, progress: setPercentage });
      const url = URL.createObjectURL(blob);
      objectUrl.current = url;
      setResult({ url, bytes: blob.size, name: (name.trim().replace(/[^\p{L}\p{N}-]+/gu, "-") || "kreyx") + "." + format });
      setStatus("done");
      void api({ op: "export", preset: config.preset, format, width, height }).catch(() => {});
    } catch (e) {
      setError(job.signal.aborted ? t("Export cancelled.", "Eksport bekor qilindi.") : e instanceof Error ? e.message : t("Export failed.", "Eksportda xato."));
      setStatus("idle");
    } finally { controller.current = null; }
  }

  return <dialog ref={dialog} className="dialog" aria-labelledby="export-title" onCancel={e => { e.preventDefault(); if (controller.current) controller.current.abort(); else close(); }}>
    <div className="dialog-head"><div><h2 id="export-title">{t("Export artwork", "Asarni eksport qilish")}</h2><p>{t("Render your artwork on this device.", "Asar shu qurilmada renderlanadi.")}</p></div><button type="button" className="icon-button" aria-label={t("Close", "Yopish")} onClick={status === "running" ? () => controller.current?.abort() : close}><X size={19} /></button></div>
    <fieldset disabled={status === "running"} className="stack">
      <div className="format-options">{formats.map(item => <button key={item} type="button" className={"button " + (item === format ? "active-button" : "")} aria-pressed={format === item} onClick={() => setFormat(item)}>{item.toUpperCase()}</button>)}</div>
      <div className="form-grid">
        <label className="field"><span>{t("Resolution", "O‘lcham")}</span><select value={resolution} onChange={e => setResolution(Number(e.target.value) as Resolution)}>{resolutions.map(r => <option key={r} value={r}>{r === 2160 ? "4K UHD" : r + "p"}</option>)}</select></label>
        <label className="field"><span>{t("Aspect ratio", "Kadr nisbati")}</span><select value={aspect} onChange={e => setAspect(e.target.value as Config["aspect"])}>{aspects.map(a => <option key={a} value={a}>{a === "original" ? t("Original", "Asl rasm") : a}</option>)}</select></label>
      </div>
      {isVideo && <div className="form-grid">
        <label className="field"><span>{t("Duration", "Davomiylik")}</span><select value={custom ? "custom" : duration} onChange={e => { setCustom(e.target.value === "custom"); if (e.target.value !== "custom") setDuration(Number(e.target.value)); }}>{[5,10,15,30,60].map(d => <option key={d} value={d}>{d} s</option>)}<option value="custom">{t("Custom", "Maxsus")}</option></select></label>
        <label className="field"><span>FPS</span><select value={fps} onChange={e => setFps(Number(e.target.value) as Config["fps"])}>{[24,30,60].map(d => <option key={d}>{d}</option>)}</select></label>
        {custom && <label className="field"><span>{t("Seconds", "Soniya")}</span><input type="number" min={1} max={60} value={duration} onChange={e => setDuration(Math.min(60, Math.max(1, Number(e.target.value))))} /></label>}
      </div>}
    </fieldset>
    <div className="export-estimate"><span>{width} × {height}</span><span>{t("Estimated", "Taxminan")} {mb(estimate)} MB</span></div>
    {error && <p className="notice error" role="alert">{error}</p>}
    {status === "running" && <div className="stack"><progress max={100} value={Math.round(percentage * 100)} aria-label={t("Export progress", "Eksport jarayoni")} /><span className="muted">{Math.round(percentage * 100)}%</span></div>}
    <div className="dialog-actions">
      {status === "running" ? <button className="button" type="button" onClick={() => controller.current?.abort()}><LoaderCircle className="spinner" size={16} />{t("Cancel export", "Eksportni bekor qilish")}</button> :
        <button type="button" className="button primary" onClick={() => void run()}><Download size={16} />{t("Render export", "Eksportni renderlash")}</button>}
      {result && <a className="button" href={result.url} download={result.name}><Download size={16} />{t("Download", "Yuklab olish")} · {mb(result.bytes)} MB</a>}
    </div>
  </dialog>;
}
