"use client";

import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, X } from "lucide-react";
import { aspects, type Config } from "@/lib/config";
import { aspectValue, exportDimensions, formats, resolutions, type Format, type Resolution } from "@/lib/dimensions";
import { bitrateFor, encode } from "@/lib/export";
import type { PixelSource } from "@/lib/image";
import { api } from "@/lib/projects";
import { usePreferences } from "./preferences";
import { localError } from "@/lib/local-error";

export function ExportDialog({ source, config, name, time, close }: { source: PixelSource; config: Config; name: string; time: number; close: () => void }) {
  const { t } = usePreferences();
  const dialog = useRef<HTMLDialogElement>(null);
  const controller = useRef<AbortController | null>(null);
  const objectUrl = useRef("");
  const [format, setFormat] = useState<Format>("png");
  const [resolution, setResolution] = useState<Resolution>(1080);
  const [aspect, setAspect] = useState(config.aspect);
  const [aspectWidth, changeWidth] = useState(config.aspectWidth);
  const [aspectHeight, changeHeight] = useState(config.aspectHeight);
  const [duration, setDuration] = useState(config.duration);
  const [custom, setCustom] = useState(![5,10,15,30,60].includes(config.duration));
  const [fps, setFps] = useState(config.fps);
  const [status, setStatus] = useState<"idle" | "running" | "done">("idle");
  const [error, setError] = useState("");
  const [percentage, setPercentage] = useState(0);
  const [progressInfo, setProgressInfo] = useState({ frames: 0, total: 0, eta: 0 });
  const [fallback, setFallback] = useState(false);
  const [result, setResult] = useState<{ url: string; bytes: number; name: string }>();
  const { width, height } = exportDimensions(resolution, aspectValue(aspect, source.ratio, { aspectWidth, aspectHeight }));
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
    setResult(undefined); setStatus("running"); setPercentage(0); setError(""); setFallback(false);
    const start = performance.now();
    setProgressInfo({ frames: 0, total: isVideo ? Math.round(duration * fps) : 1, eta: 0 });
    try {
      const blob = await encode({
        source, config: { ...config, duration, fps, aspect, aspectWidth, aspectHeight }, format, width, height, time, signal: job.signal,
        progress(value, frames, total) {
          setPercentage(value);
          const eta = frames ? Math.ceil((performance.now() - start) / 1000 * (total - frames) / frames) : 0;
          setProgressInfo({ frames, total, eta });
        },
      });
      const url = URL.createObjectURL(blob);
      objectUrl.current = url;
      setResult({ url, bytes: blob.size, name: (name.trim().replace(/[^\p{L}\p{N}-]+/gu, "-") || "asciora") + "." + format });
      setStatus("done");
      void api({ op: "export", preset: config.preset, format, width, height }).catch(() => {});
    } catch (e) {
      setError(job.signal.aborted ? t("Export cancelled.", "Eksport bekor qilindi.") : localError(e, "Export failed.", "Eksportda xato."));
      setFallback(!job.signal.aborted && isVideo);
      setStatus("idle");
    } finally { controller.current = null; }
  }

  return <dialog ref={dialog} className="dialog" aria-labelledby="export-title" onCancel={e => { e.preventDefault(); if (controller.current) controller.current.abort(); else close(); }}>
    <div className="dialog-head"><div><h2 id="export-title">{t("Export artwork", "Asarni eksport qilish")}</h2><p>{t("Render your artwork on this device.", "Asar shu qurilmada renderlanadi.")}</p></div><button type="button" className="icon-button" aria-label={t("Close", "Yopish")} onClick={status === "running" ? () => controller.current?.abort() : close}><X size={19} /></button></div>
    <fieldset disabled={status === "running"} className="stack">
      <div className="format-options">{formats.map(item => <button key={item} type="button" className={"button " + (item === format ? "active-button" : "")} aria-pressed={format === item} onClick={() => setFormat(item)}>{item.toUpperCase()}</button>)}</div>
      <div className="form-grid">
        <label className="field"><span>{t("Resolution", "O‘lcham")}</span><select value={resolution} onChange={e => setResolution(Number(e.target.value) as Resolution)}>{resolutions.map(r => <option key={r} value={r}>{r === 2160 ? "4K UHD" : r + "p"}</option>)}</select></label>
        <label className="field"><span>{t("Aspect ratio", "Kadr nisbati")}</span><select value={aspect} onChange={e => setAspect(e.target.value as Config["aspect"])}>{aspects.map(a => <option key={a} value={a}>{a === "original" ? t("Original", "Asl rasm") : a === "custom" ? t("Custom", "Maxsus") : a}</option>)}</select></label>
      </div>
      {aspect === "custom" && <div className="form-grid">{([
        [t("Ratio width", "Nisbat kengligi"), aspectWidth, changeWidth],
        [t("Ratio height", "Nisbat balandligi"), aspectHeight, changeHeight],
      ] as const).map(([label, value, setValue]) => <label className="field" key={label}><span>{label}</span><input type="number" min={1} max={9999} value={value} onChange={event => setValue(Math.max(1, Math.min(9999, Math.round(Number(event.target.value)) || 1)))} /></label>)}</div>}
      {isVideo && <div className="form-grid">
        <label className="field"><span>{t("Duration", "Davomiylik")}</span><select value={custom ? "custom" : duration} onChange={e => { setCustom(e.target.value === "custom"); if (e.target.value !== "custom") setDuration(Number(e.target.value)); }}>{[5,10,15,30,60].map(d => <option key={d} value={d}>{d} s</option>)}<option value="custom">{t("Custom", "Maxsus")}</option></select></label>
        <label className="field"><span>FPS</span><select value={fps} onChange={e => setFps(Number(e.target.value) as Config["fps"])}>{[24,30,60].map(d => <option key={d}>{d}</option>)}</select></label>
        {custom && <label className="field"><span>{t("Seconds", "Soniya")}</span><input type="number" min={1} max={60} value={duration} onChange={e => setDuration(Math.min(60, Math.max(1, Number(e.target.value))))} /></label>}
      </div>}
    </fieldset>
    <div className="export-estimate"><span>{width} × {height}</span><span>{t("Estimated", "Taxminan")} {mb(estimate)} MB</span></div>
    {error && <p className="notice error" role="alert">{error}</p>}
    {fallback && <div className="dialog-actions export-fallback">
      <button type="button" className="button compact" onClick={() => { setResolution(1080); setFps(30); setFormat("webm"); setError(""); setFallback(false); }}>1080p WebM · 30 FPS</button>
      <button type="button" className="button compact" onClick={() => { setFormat("png"); setError(""); setFallback(false); }}>PNG</button>
    </div>}
    {status === "running" && <div className="stack"><progress max={100} value={Math.round(percentage * 100)} aria-label={t("Export progress", "Eksport jarayoni")} />
      <div className="export-progress-detail"><span>{Math.round(percentage * 100)}%</span>
        <span>{progressInfo.frames} / {progressInfo.total} {t("frames rendered", "kadr renderlandi")}</span>
        <span>{progressInfo.frames === 0 ? t("Preparing encoder…", "Enkoder tayyorlanmoqda…") : progressInfo.frames >= progressInfo.total ? t("Finalizing…", "Yakunlanmoqda…") : t(`About ${progressInfo.eta} s left`, `Taxminan ${progressInfo.eta} s qoldi`)}</span>
      </div>
    </div>}
    <div className="dialog-actions">
      {status === "running" ? <button className="button" type="button" onClick={() => controller.current?.abort()}><LoaderCircle className="spinner" size={16} />{t("Cancel export", "Eksportni bekor qilish")}</button> :
        <button type="button" className="button primary" onClick={() => void run()}><Download size={16} />{t("Render export", "Eksportni renderlash")}</button>}
      {result && <a className="button" href={result.url} download={result.name}><Download size={16} />{t("Download", "Yuklab olish")} · {mb(result.bytes)} MB</a>}
    </div>
  </dialog>;
}
