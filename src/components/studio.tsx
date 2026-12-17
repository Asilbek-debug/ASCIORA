"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowDownToLine, ArrowLeftRight, ArrowRight, Check, ChevronDown, CircleDot, Clapperboard, ClipboardPaste, Cloud, Copy, Crosshair, Expand, FileImage, FolderOpen, History, ImagePlus, LayoutGrid, Link2, LoaderCircle, Pause, Play, Plus, Redo2, Repeat2, RotateCcw, Save, Sparkles, Undo2, Upload, X } from "lucide-react";
import { exampleSource, presetConfig, presetsById, readConfig, type Config, type PresetId } from "@/lib/config";
import { aspectValue } from "@/lib/dimensions";
import { decodeImage, fetchImage, validateImage, type PixelSource } from "@/lib/image";
import { api, type Project, type ProjectVersion } from "@/lib/projects";
import { guessedMasks, Renderer } from "@/lib/render";
import { browser } from "@/lib/supabase/client";
import { bucket } from "@/lib/supabase/env";
import { Shell, type Member } from "./shell";
import { Inspector, type InspectorTab } from "./inspector";
import { Preview, type Clock } from "./preview";
import { featured, PresetCards } from "./preset-cards";
import { usePreferences } from "./preferences";
import { ExportDialog } from "./export-dialog";
import { paintMask, type MaskPoint, type MaskSelection } from "@/lib/masks";
import { useTemplateFavorites } from "./template-favorites";
import { localError } from "@/lib/local-error";
import { Modal } from "./modal";

type Input = { blob: Blob; pixels: PixelSource; title: string; path: string | null; demo: boolean };
type Doc = { name: string; config: Config; input: Input | null };
const progressElement = (v: number, max: number) => ({ "--percent": `${v / max * 100}%` }) as React.CSSProperties;
const stamp = (value: number) => {
  const seconds = Math.floor(value);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};
const canvasBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Thumbnail could not be rendered.")), "image/webp", .82));

export function Studio({ member, owner, initial, signedSource, initialPreset, tuning, favoriteIds = [], recent = [], openExport = false }: {
  member?: Member; owner?: string; initial?: Project; signedSource?: string; initialPreset?: PresetId;
  tuning?: Partial<Pick<Config, "speed" | "density">>; favoriteIds?: PresetId[];
  recent?: { id: string; name: string; preset_id: PresetId }[]; openExport?: boolean;
}) {
  const { t } = usePreferences();
  const router = useRouter();
  const favorites = useTemplateFavorites(favoriteIds, !!member);
  const [doc, setDoc] = useState<Doc>({ name: initial?.name ?? (member ? "Untitled project" : "Orbital Drift"), config: initial ? readConfig(initial.config) : { ...presetConfig(initialPreset ?? (member ? "portrait" : "cosmic")), ...tuning }, input: null });
  const [project, setProject] = useState(initial);
  const [poster, setPoster] = useState(!initial?.source_path);
  const [before, setBefore] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [alert, setAlert] = useState("");
  const [saved, setSaved] = useState<"idle" | "pending" | "saving" | "saved" | "error">(initial ? "saved" : "idle");
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("Characters");
  const [selection, setSelection] = useState<MaskSelection | null>(null);
  const [copied, setCopied] = useState<Project>();
  const [copying, setCopying] = useState(false);
  const [faceStatus, setFaceStatus] = useState("");
  const [history, setHistory] = useState({ past: 0, future: 0 });
  const [demo, setDemo] = useState<PixelSource | null>(null);
  const state = useRef(doc);
  const version = useRef(initial);
  const dirt = useRef(0);
  const clean = useRef(0);
  const [dirty, setDirty] = useState(0);
  const job = useRef<Promise<void> | null>(null);
  const copyDialog = useRef<HTMLDialogElement>(null);
  const stroke = useRef<{ id: number; index: number }>({ id: 0, index: 0 });
  const inputSeq = useRef(0);
  const faceSeq = useRef(0);
  const projectId = useRef(initial?.id ?? "");
  const paths = useRef(new WeakMap<Blob, string>());
  const stack = useRef<{ past: Doc[]; future: Doc[]; lastKey?: string; last: number }>({ past: [], future: [], last: 0 });
  const file = useRef<HTMLInputElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const clock = useRef<Clock>({ time: 0, playing: true, render: 0 });
  const timeline = useRef<HTMLInputElement>(null);
  const latestMark = useRef(-1);
  const source = doc.input?.pixels ?? null;
  const config = doc.config;
  const attach = (el: HTMLInputElement | null) => { file.current = el; };
  const mark = useCallback((value: number) => {
    if (timeline.current) {
      timeline.current.value = String(value);
      timeline.current.style.setProperty("--percent", `${100 * value / state.current.config.duration}%`);
    }
    const decisecond = Math.floor(value * 10);
    if (latestMark.current !== decisecond) { latestMark.current = decisecond; setSeconds(value); }
  }, []);

  useEffect(() => {
    const cancel = { value: false };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clock.current.playing = false;
      queueMicrotask(() => { if (!cancel.value) setPlaying(false); });
    }
    async function start() {
      const requested = inputSeq.current;
      try {
        const blob = await fetchImage(exampleSource, true);
        const pixels = await decodeImage(blob);
        if (cancel.value) return;
        setDemo(pixels);
        if (inputSeq.current !== requested) return;
        const input = initial?.source_path ? signedSource ? await loadSaved(signedSource, initial.source_path) : null : { blob, pixels, title: "astronaut.webp", path: null, demo: true };
        if (cancel.value || inputSeq.current !== requested) return;
        const next = { ...state.current, input };
        state.current = next;
        setDoc(next);
        if (openExport && input) setExportOpen(true);
        if (!input) setAlert(localError(undefined, "The original image is currently unavailable.", "Asl rasm hozir mavjud emas."));
      } catch (e) { if (!cancel.value && inputSeq.current === requested) setAlert(localError(e, "Image loading failed.", "Rasm yuklanmadi.")); }
    }
    void start();
    return () => { cancel.value = true; };
  }, [initial?.source_path, signedSource, openExport]);

  function markDirty() {
    if (member) {
      dirt.current++;
      setDirty(dirt.current);
      if (!job.current) setSaved("pending");
    }
  }
  function update(next: Doc, key?: string) {
    const previous = state.current;
    const h = stack.current;
    const now = performance.now();
    if (key === undefined || key !== h.lastKey || (!key.startsWith("mask-stroke:") && now - h.last > 300)) {
      const snapshot = h.past.slice(-11);
      if (new Set([next.input, previous.input, ...snapshot.map(p => p.input)].filter(Boolean)).size > 4) snapshot.splice(0, snapshot.length - 2);
      h.past = [...snapshot, previous];
    }
    h.last = now; h.lastKey = key; h.future = [];
    setHistory({ past: h.past.length, future: 0 });
    state.current = next; setDoc(next);
    markDirty();
  }
  function navigateHistory(direction: "past" | "future") {
    const h = stack.current;
    const next = h[direction].pop();
    if (!next) return;
    h[direction === "past" ? "future" : "past"].push(state.current);
    h.lastKey = undefined;
    if (state.current.input !== next.input) { faceSeq.current++; setPoster(next.input?.demo ?? false); }
    setSelection(null);
    setHistory({ past: h.past.length, future: h.future.length });
    state.current = next; setDoc(next); markDirty();
  }
  function set<K extends keyof Config>(key: K, value: Config[K]) {
    const current = state.current;
    update({ ...current, config: { ...current.config, [key]: value } }, key);
  }
  function apply(id: PresetId) {
    const current = state.current;
    update({ ...current, config: { ...presetConfig(id), masks: current.config.masks } });
  }
  function switchPlayback() {
    const c = clock.current;
    if (!c.playing && c.time >= state.current.config.duration) c.time = 0;
    c.playing = !c.playing; setPlaying(c.playing);
  }
  function jump(value: number) {
    clock.current.time = value;
    clock.current.render++;
    mark(value);
  }
  async function ingest(work: () => Promise<Blob>, title: string) {
    const id = ++inputSeq.current;
    faceSeq.current++;
    setLoading(true); setAlert(""); setFaceStatus("");
    try {
      const blob = await work();
      const pixels = await decodeImage(blob);
      if (id !== inputSeq.current) return;
      setPoster(false); setBefore(false); setSelection(null);
      update({ ...state.current, input: { blob, pixels, title, path: null, demo: false }, config: { ...state.current.config, masks: [] } });
      jump(0);
      void detectRegions(blob);
    } catch (e) { if (id === inputSeq.current) setAlert(localError(e, "Image loading failed.", "Rasm yuklanmadi.")); }
    finally { if (id === inputSeq.current) setLoading(false); }
  }
  const ingestFile = (image: File) => { void ingest(() => validateImage(image), image.name || "clipboard"); };
  async function readClipboard() {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const mime = item.types.find(type => type.startsWith("image/"));
        if (mime) { void ingest(async () => validateImage(await item.getType(mime)), "clipboard"); return; }
      }
      setAlert(t("The clipboard does not contain an image.", "Clipboard ichida rasm yo‘q."));
    } catch { setAlert(t("Clipboard access is unavailable. Press Ctrl+V or Cmd+V in Studio to paste.", "Clipboard’ga kirib bo‘lmadi. Studiyada Ctrl+V yoki Cmd+V tugmalarini bosing.")); }
  }
  const clipboardHandler = useRef(ingestFile);
  useEffect(() => { clipboardHandler.current = ingestFile; });
  useEffect(() => {
    if (!member) return;
    const paste = (event: ClipboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (["INPUT", "TEXTAREA"].includes(target.tagName) || target.isContentEditable)) return;
      const image = Array.from(event.clipboardData?.files ?? []).find(f => f.type.startsWith("image/"));
      if (image) { event.preventDefault(); clipboardHandler.current(image); }
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [member]);
  async function detectRegions(blob = state.current.input?.blob) {
    if (!blob) return;
    const token = ++faceSeq.current;
    setSelection(null);
    setFaceStatus(t("Detecting regions on this device…", "Hududlar shu qurilmada aniqlanmoqda…"));
    try {
      const { autoMasks } = await import("@/lib/face");
      const result = await autoMasks(blob);
      if (token !== faceSeq.current) return;
      set("masks", result.faces ? [...result.masks, ...guessedMasks().filter(m => m.kind === "foliage")].slice(0, 24) : guessedMasks());
      setFaceStatus(result.segmented
        ? t(`${result.faces} face(s) and ${result.segmented} segmented hair or clothing region(s).`, `${result.faces} ta yuz va soch yoki kiyimga tegishli ${result.segmented} ta maska aniqlandi.`)
        : result.faces ? t(`${result.faces} face region(s) detected.`, `${result.faces} ta yuz hududi aniqlandi.`)
        : t("No face detected. Using cinematic motion and estimated regions.", "Yuz aniqlanmadi. Kamera harakati va taxminiy maskalar qo‘llanmoqda."));
    } catch {
      if (token !== faceSeq.current) return;
      if (!state.current.config.masks.length) set("masks", guessedMasks());
      setFaceStatus(t("The landmark model could not load. Estimated masks are ready to edit.", "Yuz modeli yuklanmadi. Taxminiy maskalarni tahrirlashingiz mumkin."));
    }
  }
  function chooseTab(tab: InspectorTab) {
    setInspectorTab(tab);
    if (tab !== "Masks") setSelection(null);
  }
  function placeMask(from: MaskPoint, to: MaskPoint, start: boolean) {
    const snapshot = state.current;
    if (!selection || !snapshot.input) return;
    const current = snapshot.config.masks;
    if (selection.tool === "ellipse") {
      if (!start || current.length >= 24) return;
      faceSeq.current++;
      const radius = selection.kind === "eyes" ? .046 : .12;
      set("masks", [...current, { kind: selection.kind, x: to.x, y: to.y, rx: radius, ry: radius * .8 }]);
      setSelection({ ...selection, index: current.length, tool: "brush" });
      return;
    }
    if (start) {
      faceSeq.current++;
      stroke.current = { id: stroke.current.id + 1, index: selection.index ?? current.length };
    }
    const { index, id } = stroke.current;
    if (index >= 24 || (selection.tool === "erase" && !current[index])) return;
    const mask = paintMask(current[index], selection.kind, from, to, selection.radius, selection.tool === "erase", snapshot.input.pixels.ratio);
    const next = [...current];
    next[index] = mask;
    update({ ...snapshot, config: { ...snapshot.config, masks: next } }, `mask-stroke:${id}`);
    if (selection.index !== index) setSelection({ ...selection, index });
  }

  const save = useCallback((copyName?: string) => {
    if (job.current) return job.current;
    const snap = state.current;
    const generation = dirt.current;
    const copy = copyName !== undefined;
    if (!owner || !snap.input) return Promise.resolve();
    if (copy) setCopying(true);
    else setSaved("saving");
    const write = async () => {
      const input = snap.input!;
      const id = copy ? crypto.randomUUID() : (projectId.current ||= crypto.randomUUID());
      const storage = browser().storage.from(bucket);
      const uploads: string[] = [];
      const put = async (blob: Blob) => {
        const ext = ({ "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif" } as Record<string, string>)[blob.type];
        if (!ext) throw new Error("Image type cannot be saved.");
        const path = `${owner}/${id}/${crypto.randomUUID()}.${ext}`;
        const result = await storage.upload(path, blob, { contentType: blob.type, upsert: false });
        if (result.error) throw result.error;
        uploads.push(path);
        return path;
      };
      let path = copy ? null : input.path ?? paths.current.get(input.blob) ?? null;
      try {
        if (!input.demo && !path) path = await put(input.blob);
        const canvas = document.createElement("canvas");
        const renderer = new Renderer(canvas, input.pixels);
        let thumbnail: string;
        try {
          const ratio = aspectValue(snap.config.aspect, input.pixels.ratio, snap.config);
          const w = Math.max(2, Math.round(Math.min(336, 280 * ratio)));
          const h = Math.max(2, Math.min(280, Math.round(w / ratio)));
          renderer.render(w, h, snap.config, clock.current.time);
          thumbnail = await put(await canvasBlob(canvas));
        } finally { renderer.dispose(); canvas.width = canvas.height = 1; }
        const name = (copyName ?? snap.name).trim() || "Untitled project";
        const row = await api<Project>({ op: "save", id, revision: copy ? 0 : version.current?.revision ?? 0, name, config: snap.config, source: path, thumbnail });
        if (copy) { setCopied(row); copyDialog.current?.close(); return; }
        if (path) paths.current.set(input.blob, path);
        version.current = row;
        clean.current = generation;
        setProject(row);
        setSaved(dirt.current === generation ? "saved" : "pending");
        if (version.current.revision === 1) window.history.replaceState(null, "", "/studio?id=" + row.id);
      } catch (error) {
        if (uploads.length) await storage.remove(uploads).catch(() => {});
        if (!copy) setSaved("error");
        setAlert(error instanceof Error ? error.message : "Project save failed.");
      }
    };
    job.current = write().finally(() => {
      job.current = null;
      if (copy) {
        setCopying(false);
        if (dirt.current > clean.current) setSaved("pending");
      }
    });
    return job.current;
  }, [owner]);
  useEffect(() => {
    if (!owner || !source || dirty <= clean.current || saved !== "pending") return;
    const timer = setTimeout(() => { void save(); }, 2000);
    return () => clearTimeout(timer);
  }, [dirty, owner, save, saved, source]);

  const keyboard = useRef({ space: switchPlayback, undo: () => navigateHistory("past"), redo: () => navigateHistory("future"), save });
  useEffect(() => { keyboard.current = { space: switchPlayback, undo: () => navigateHistory("past"), redo: () => navigateHistory("future"), save }; });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
      if (e.target instanceof HTMLElement && (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(e.target.tagName) || e.target.isContentEditable)) return;
      const hotkey = e.ctrlKey || e.metaKey;
      if (e.code === "Space" && !hotkey) { e.preventDefault(); keyboard.current.space(); }
      if (!member || !hotkey) return;
      if (e.key.toLowerCase() === "s") { e.preventDefault(); void keyboard.current.save(); }
      if (e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) keyboard.current.redo(); else keyboard.current.undo(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [member]);
  async function viewVersions() {
    if (!project) return;
    const { data, error } = await browser().from("project_versions").select("name,config,source_path,thumbnail_path,revision,created_at").eq("project_id", project.id).order("revision", { ascending: false }).limit(100);
    if (error) { setAlert(error.message); return; }
    setVersions(data ?? []); setShowVersions(true);
  }
  async function restore(row: ProjectVersion) {
    setShowVersions(false);
    if (!doc.input || !demo) return;
    const id = ++inputSeq.current; faceSeq.current++;
    setLoading(true);
    try {
      let next = doc.input;
      if (row.source_path) {
        const result = await browser().storage.from(bucket).createSignedUrl(row.source_path, 300);
        if (!result.data) throw new Error("This version’s original image is unavailable.");
        next = await loadSaved(result.data.signedUrl, row.source_path);
      } else if (!next.demo) {
        next = { demo: true, blob: await fetchImage(exampleSource, true), pixels: demo, path: null, title: "astronaut.webp" };
      }
      if (id !== inputSeq.current) return;
      setPoster(next.demo); setBefore(false); setSelection(null);
      update({ name: row.name, config: readConfig(row.config), input: next });
    } catch (error) { if (id === inputSeq.current) setAlert(error instanceof Error ? error.message : "Version could not be restored."); }
    finally { if (id === inputSeq.current) setLoading(false); }
  }
  function fromUrl(event: FormEvent) {
    event.preventDefault();
    let title = "linked-image";
    try { title = new URL(url).pathname.split("/").at(-1)?.slice(0, 100) || title; } catch {}
    setUrlOpen(false);
    void ingest(() => fetchImage(url), title);
  }
  const actions = member ? <>
    <button className="button toolbar-save" type="button" onClick={() => void save()} disabled={!source || saved === "saving"}><Save size={16} /><span>{t("Save", "Saqlash")}</span></button>
    <button className="button primary" type="button" onClick={() => setExportOpen(true)} disabled={!source}><ArrowDownToLine size={16} />{t("Export", "Eksport")}</button>
  </> : <>
    <Link className="button toolbar-save" href="/auth"><Save size={16} /><span>{t("Save", "Saqlash")}</span></Link>
    <Link className="button primary" href="/auth"><ArrowDownToLine size={16} />{t("Export", "Eksport")}</Link>
  </>;
  return <Shell member={member} title={t("Studio", "Studiya")} actions={actions}>
    <main className="studio">
      <div className="page-heading">
        <div><div className="heading-kicker"><Clapperboard size={15} />{t("Motion workspace", "Harakat maydoni")}</div><h1>{t("ASCII Motion Studio", "ASCII animatsiya studiyasi")}</h1><p>{t("Turn still images into moving ASCII artwork.", "Rasmlarni harakatlanuvchi ASCII asariga aylantiring.")}</p></div>
        {member ? <Link className="button" href="/studio?new=1" onClick={event => {
          if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
            event.preventDefault();
            router.push("/studio?new=" + crypto.randomUUID());
          }
        }}><Plus size={17} />{t("New project", "Yangi loyiha")}</Link> : <Link className="button" href="/auth"><Plus size={17} />{t("New project", "Yangi loyiha")}</Link>}
      </div>
      {alert && <div className="notice error studio-alert" role="alert">{alert}<button type="button" className="icon-button" aria-label={t("Dismiss", "Yopish")} onClick={() => setAlert("")}><X size={16} /></button></div>}
      {copied && <div className="workspace-toast" role="status"><Check size={16} />{t("Project copy saved", "Loyiha nusxasi saqlandi")} <Link className="text-link" href={`/studio?id=${copied.id}`}>{t("Open", "Ochish")} <ArrowRight size={15} /></Link><button type="button" className="icon-button" onClick={() => setCopied(undefined)} aria-label={t("Dismiss", "Yopish")}><X size={15} /></button></div>}
      <div className="studio-grid">
        <div className="studio-tools">
          <section className="panel source-panel" aria-label={t("Source image", "Manba rasmi")}>
            <div className="source-meta"><span className="source-icon"><FileImage size={18} /></span><div><strong>{t("Source image", "Manba rasmi")}</strong><small>{doc.input?.demo ? t("Astronaut · sample image", "Astronavt · namuna rasm") : doc.input?.title ?? t("Select an image to begin", "Boshlash uchun rasm tanlang")}</small></div></div>
            {member ? <div className="source-actions">
              <input ref={attach} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e: ChangeEvent<HTMLInputElement>) => { if (e.target.files?.[0]) ingestFile(e.target.files[0]); e.target.value = ""; }} aria-label={t("Choose image file", "Rasm faylini tanlash")} />
              <button type="button" className="button compact" onClick={() => file.current?.click()}><Upload size={15} />{t("Upload image", "Rasm yuklash")}</button>
              <button type="button" className="button compact" onClick={() => setUrlOpen(v => !v)} aria-expanded={urlOpen}><Link2 size={15} />{t("Import URL", "URL orqali")}</button>
              <button type="button" className="button compact" onClick={() => void readClipboard()} title={t("Paste image", "Rasmni joylash")} aria-label={t("Paste image", "Rasmni joylash")}><ClipboardPaste size={15} /></button>
            </div> : <Link href="/auth" className="button compact"><Upload size={15} />{t("Import image", "Rasm yuklash")}</Link>}
            {urlOpen && <form className="url-form" onSubmit={fromUrl}><input type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://…" required aria-label={t("Image URL", "Rasm manzili")} /><button className="button compact primary">{t("Load", "Yuklash")}</button></form>}
          </section>
          {member && <nav className="panel studio-tool-links" aria-label={t("Studio tools", "Studiya vositalari")}>
            <a className="nav-item" href="#studio-presets"><LayoutGrid size={16} />{t("Templates", "Shablonlar")}</a>
            <button className="nav-item" type="button" onClick={() => chooseTab("Motion")}><Sparkles size={16} />{t("Effects", "Effektlar")}</button>
            <button className="nav-item" type="button" onClick={() => chooseTab("Masks")}><Crosshair size={16} />{t("Masks", "Maskalar")}</button>
            <Link className="nav-item" href="/projects"><FolderOpen size={16} />{t("Projects", "Loyihalar")}</Link>
            <button className="nav-item" type="button" onClick={() => { setAlert(""); copyDialog.current?.showModal(); }} disabled={!source || copying || saved === "saving"}><Save size={16} />{t("Save As", "Boshqa nomda saqlash")}</button>
            <button className="nav-item" type="button" onClick={() => { setAlert(""); void save(doc.name.slice(0, 92) + t(" (copy)", " (nusxa)")); }} disabled={!source || copying || saved === "saving"}><Copy size={16} />{t("Duplicate", "Nusxalash")}</button>
          </nav>}
        </div>
        <div className="work-column">
          <section className="panel preview-panel" aria-label={t("Preview and timeline", "Ko‘rish va vaqt boshqaruvi")}>
            <div className="panel-head"><span><span className="live-dot" />{t("Live Preview", "Jonli ko‘rish")}</span><div className="preview-tools">
              {member && <><button className="icon-button" type="button" aria-label={t("Undo", "Bekor qilish")} title={t("Undo", "Bekor qilish")} disabled={!history.past} onClick={() => navigateHistory("past")}><Undo2 size={16} /></button><button className="icon-button" type="button" aria-label={t("Redo", "Qaytarish")} title={t("Redo", "Qaytarish")} disabled={!history.future} onClick={() => navigateHistory("future")}><Redo2 size={16} /></button></>}
              <button className={"button compact " + (before ? "active-button" : "")} type="button" onClick={() => setBefore(v => !v)} aria-pressed={before} disabled={!source}><ArrowLeftRight size={14} /><span>{t("Compare", "Taqqoslash")}</span></button>
              <button type="button" className="icon-button" title={t("Fullscreen", "To‘liq ekran")} aria-label={t("Fullscreen", "To‘liq ekran")} onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else if (viewport.current?.requestFullscreen) void viewport.current.requestFullscreen().catch(() => setExpanded(true)); else setExpanded(true); }}><Expand size={16} /></button>
            </div></div>
            <div ref={viewport} className={"viewport " + (drag ? "drop-target " : "") + (expanded ? "expanded-preview" : "")}
              onDragOver={e => { if (member) { e.preventDefault(); setDrag(true); } }}
              onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false); }}
              onDrop={e => { e.preventDefault(); setDrag(false); const image = e.dataTransfer.files[0]; if (member && image) ingestFile(image); }}>
              <div className="stage"><span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
                <Preview source={source} config={config} clock={clock} before={before || !!selection} onEnd={() => setPlaying(false)} onTime={mark} onMask={selection ? placeMask : undefined} maskIndex={selection?.index} poster={poster ? `/media/${config.preset}.webp` : undefined} />
                <span className="preview-indicator"><CircleDot size={12} />{selection ? t("Mask preview", "Maska ko‘rinishi") : before ? t("Original", "Asl rasm") : "ASCII"}</span>
              </div>
              <button type="button" className="icon-button exit-fullscreen" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); setExpanded(false); }} aria-label={t("Exit fullscreen", "To‘liq ekrandan chiqish")}><X size={19} /></button>
              {loading && <div className="stage-loading"><LoaderCircle size={19} className="spinner" />{t("Loading image…", "Rasm yuklanmoqda…")}</div>}
              {drag && <div className="stage-loading"><ImagePlus size={21} />{t("Drop image to import", "Rasmni shu yerga tashlang")}</div>}
              <div className="stage-caption"><span>{member ? doc.name : "Orbital Drift"}</span><span>{config.aspect === "original" ? t("Original", "Asl rasm") : config.aspect} <b>·</b> {config.fps} FPS</span></div>
            </div>
            <div className="timeline">
              <div className="play-controls">
                <button type="button" className="play-button" onClick={switchPlayback} aria-label={playing ? t("Pause", "Pauza") : t("Play", "Ijro")}>{playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}</button>
                <button type="button" className="icon-button" aria-label={t("Restart", "Qayta boshlash")} title={t("Restart", "Qayta boshlash")} onClick={() => jump(0)}><RotateCcw size={17} /></button>
              </div>
              <span className="timecode">{stamp(seconds)}<span> / {stamp(config.duration)}</span></span>
              <input ref={timeline} type="range" className="timeline-range" min={0} max={config.duration} step={.01} defaultValue={0} onChange={e => jump(Number(e.target.value))} aria-label={t("Timeline", "Vaqt chizig‘i")} style={progressElement(seconds, config.duration)} />
              {member ? <button type="button" className={"icon-button " + (config.loop ? "active-icon" : "")} onClick={() => set("loop", !config.loop)} aria-pressed={config.loop} aria-label={t("Loop", "Takrorlash")}><Repeat2 size={18} /></button> : <span className="icon-button active-icon" title={t("Loop enabled", "Takrorlash yoqilgan")}><Repeat2 size={18} /></span>}
            </div>
            {member && <div className="timeline-settings">
              <label>{t("Duration", "Davomiylik")}<input aria-label={t("Duration in seconds", "Davomiylik soniyalarda")} type="number" min={1} max={60} value={config.duration} onChange={event => set("duration", Math.max(1, Math.min(60, Number(event.target.value))))} /></label>
              <label>FPS<select aria-label="FPS" value={config.fps} onChange={event => set("fps", Number(event.target.value) as Config["fps"])}>{[24,30,60].map(fps => <option key={fps}>{fps}</option>)}</select></label>
              <button type="button" className="button compact" onClick={() => chooseTab("Canvas")}>{t("Zoom & ratio", "Masshtab va nisbat")}</button>
            </div>}
          </section>
        </div>
        <Inspector config={config} guest={!member} set={set} reset={() => apply(config.preset)} tab={inspectorTab} selectTab={chooseTab} selection={selection} selectMask={setSelection} detect={() => void detectRegions()} faceStatus={faceStatus} />
      </div>
      {member && <div className="project-toolbar">
        <label className="field inline"><span>{t("Project name", "Loyiha nomi")}</span><input aria-label={t("Project name", "Loyiha nomi")} maxLength={100} value={doc.name} onChange={e => update({ ...state.current, name: e.target.value }, "name")} /></label>
        <span role="status" className="save-status">{saved === "saving" ? <LoaderCircle className="spinner" size={15} /> : saved === "saved" ? <Check size={15} /> : <Cloud size={15} />}
          {({ idle: t("Ready", "Tayyor"), pending: t("Unsaved changes", "Saqlanmagan"), saving: t("Saving…", "Saqlanmoqda…"), saved: t("Saved", "Saqlangan"), error: t("Could not save", "Saqlanmadi") })[saved]}</span>
        {project && <button className="button compact" type="button" onClick={() => void viewVersions()}><History size={15} />{t("Versions", "Versiyalar")}<ChevronDown size={14} /></button>}
      </div>}
      <section className="presets-section" id="studio-presets">
        <div className="section-head"><div><h2><Sparkles size={18} />{t("Motion presets", "Harakat shablonlari")}</h2><p>{t("Give your artwork a starting point.", "Asaringiz uchun boshlang‘ich uslub tanlang.")}</p></div><Link className="text-link" href="/templates">{t("View all presets", "Barcha shablonlar")}<ArrowRight size={16} /></Link></div>
        {favorites.feedback && <p className={favorites.feedback.error ? "notice error" : "workspace-toast"} role={favorites.feedback.error ? "alert" : "status"}>{favorites.feedback.text}</p>}
        <PresetCards ids={featured.includes(config.preset) ? featured : [config.preset, ...featured.slice(0, 3)]} {...favorites} active={config.preset} apply={apply} source={demo} />
      </section>
      {!!recent.length && <section className="presets-section"><div className="section-head"><h2>{t("Recent projects", "Oxirgi loyihalar")}</h2><Link href="/projects" className="text-link">{t("My Projects", "Loyihalarim")} <ArrowRight size={16} /></Link></div><div className="recent-grid">{recent.map(p => <Link className="panel recent-item" key={p.id} href={`/studio?id=${p.id}`}><strong>{p.name}</strong><small>{presetsById[p.preset_id].name}</small><ArrowRight size={17} /></Link>)}</div></section>}
    </main>
    <dialog className="dialog" ref={copyDialog} aria-labelledby="copy-title">
      <form className="stack" onSubmit={event => { event.preventDefault(); void save(String(new FormData(event.currentTarget).get("name") ?? "")); }}>
        <div className="dialog-head"><h2 id="copy-title">{t("Save As", "Boshqa nomda saqlash")}</h2><button className="icon-button" type="button" onClick={() => copyDialog.current?.close()} aria-label={t("Close", "Yopish")}><X size={18} /></button></div>
        <label className="field"><span>{t("Copy name", "Nusxa nomi")}</span><input name="name" key={doc.name} defaultValue={doc.name.slice(0, 92) + t(" (copy)", " (nusxa)")} maxLength={100} required /></label>
        {alert && <p className="notice error" role="alert">{alert}</p>}
        <button className="button primary" type="submit" disabled={copying}>{copying ? t("Saving…", "Saqlanmoqda…") : t("Save copy", "Nusxani saqlash")}</button>
      </form>
    </dialog>
    {exportOpen && source && <ExportDialog source={source} config={config} name={doc.name} time={clock.current.time} close={() => setExportOpen(false)} />}
    {showVersions && <Modal label={t("Version history", "Versiyalar tarixi")} close={() => setShowVersions(false)}><div className="dialog-head"><h2>{t("Version history", "Versiyalar tarixi")}</h2><button type="button" className="icon-button" onClick={() => setShowVersions(false)} aria-label={t("Close", "Yopish")}><X size={18} /></button></div><div className="version-list">{versions.map(v => <div key={v.revision} className="version-row"><div><strong>{v.name} · v{v.revision}</strong><small>{new Date(v.created_at).toLocaleString()}</small></div><button className="button compact" type="button" onClick={() => void restore(v)}>{t("Restore", "Tiklash")}</button></div>)}</div></Modal>}
  </Shell>;
}

async function loadSaved(url: string, path: string): Promise<Input> {
  const blob = await fetchImage(url, true);
  return { blob, pixels: await decodeImage(blob), path, demo: false, title: path.split("/").at(-1) ?? "original" };
}
