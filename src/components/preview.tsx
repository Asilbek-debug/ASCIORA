"use client";
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import type { Config } from "@/lib/config";
import { aspectValue } from "@/lib/dimensions";
import type { PixelSource } from "@/lib/image";
import { Renderer, sourceBox } from "@/lib/render";
import { maskCell, maskHeight, maskWidth, rasterMask, type MaskPoint } from "@/lib/masks";

export type Clock = { time: number; playing: boolean; render: number };

export function Preview({ source, config, clock, before, onEnd, onTime, onMask, maskIndex, small = false, poster }: {
  source: PixelSource | null; config: Config; clock?: RefObject<Clock>; before?: boolean; small?: boolean;
  onEnd?: () => void; onTime?: (value: number) => void;
  onMask?: (from: MaskPoint, to: MaskPoint, start: boolean) => void; maskIndex?: number | null; poster?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const current = useRef({ config, before, onEnd, onTime, editing: !!onMask, maskIndex });
  const pointer = useRef<{ id: number; point: MaskPoint } | null>(null);
  useEffect(() => { current.current = { config, before, onEnd, onTime, editing: !!onMask, maskIndex }; }, [config, before, onEnd, onTime, onMask, maskIndex]);
  useEffect(() => {
    const surface = canvas.current, wrapper = box.current;
    if (!source || !surface || !wrapper) return;
    const renderer = new Renderer(surface, source);
    let frame = 0, width = wrapper.clientWidth, height = wrapper.clientHeight, lastPaint = 0, lastTick = 0, prior = "";
    let previousConfig: Config | undefined, previousOriginal: boolean | undefined, demoTime = 0;
    let adaptiveScale = 1, slowFrames = 0, fastFrames = 0;
    const observe = new ResizeObserver(([entry]) => { width = entry.contentRect.width; height = entry.contentRect.height; });
    observe.observe(wrapper);
    let visible = true;
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    intersection.observe(wrapper);
    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      const delta = lastTick ? Math.min((now - lastTick) / 1000, .1) : 0;
      lastTick = now;
      if (!visible || !width || !height || document.hidden) return;
      const { config, before, onEnd, onTime, editing, maskIndex } = current.current;
      const quality = config.mode === "quality";
      const maxFps = small ? 12 : quality ? config.fps : Math.min(config.fps, 24);
      if (now - lastPaint < 985 / maxFps && previousConfig === config && previousOriginal === before) {
        if (clock?.current.playing) clock.current.time += delta;
        else if (!clock) demoTime += delta;
        return;
      }
      const state = clock?.current;
      if (state?.playing) state.time += delta;
      else if (!clock) demoTime += delta;
      if (state && state.time >= config.duration && state.playing) {
        if (!config.loop) { state.time = config.duration; state.playing = false; onEnd?.(); }
        else state.time %= config.duration;
      }
      const time = state?.time ?? demoTime % config.duration;
      const ratio = aspectValue(config.aspect, source.ratio, config);
      const dpr = small ? 1 : quality ? Math.min(1.45, window.devicePixelRatio) : .85;
      const displayedWidth = Math.min(width, height * ratio);
      const displayedHeight = displayedWidth / ratio;
      const limit = small ? 320 : quality ? 1280 : 760;
      const scale = Math.min(dpr, limit / Math.max(displayedWidth, displayedHeight)) * adaptiveScale;
      const w = Math.max(2, Math.round(displayedWidth * scale));
      const h = Math.max(2, Math.round(displayedHeight * scale));
      const key = `${w},${h},${time},${state?.render},${editing},${maskIndex}`;
      surface.style.width = displayedWidth + "px";
      surface.style.height = displayedHeight + "px";
      if (prior === key && previousConfig === config && previousOriginal === before) return;
      const started = performance.now();
      renderer.render(w, h, config, time, before);
      if (!editing && !before && !small) {
        const elapsed = performance.now() - started;
        slowFrames = elapsed > 720 / maxFps ? slowFrames + 1 : 0;
        fastFrames = elapsed < 340 / maxFps ? fastFrames + 1 : 0;
        if (slowFrames >= 12) { adaptiveScale = Math.max(.55, adaptiveScale * .83); slowFrames = 0; }
        if (fastFrames >= 100) { adaptiveScale = Math.min(1, adaptiveScale * 1.08); fastFrames = 0; }
      }
      if (editing) {
        const ctx = surface.getContext("2d")!;
        const bounds = sourceBox(w, h, source.ratio, config.zoom);
        const colors = { eyes: "#a5deff", hair: "#c8a1ff", body: "#8cebc6", foliage: "#f9ce87" };
        ctx.lineWidth = 1.5 * scale;
        ctx.setLineDash([5 * scale, 3 * scale]);
        for (const [index, mask] of config.masks.entries()) {
          const selected = maskIndex === index;
          if (mask.paint) {
            const bitmap = rasterMask(mask);
            const px = bounds.w / maskWidth, py = bounds.h / maskHeight;
            ctx.fillStyle = colors[mask.kind];
            ctx.globalAlpha = selected ? .58 : .21;
            for (let row = 0; row < maskHeight; row++) {
              for (let col = 0; col < maskWidth; col++) {
                if (maskCell(bitmap, col, row)) ctx.fillRect(bounds.x + col * px, bounds.y + row * py, px + .4, py + .4);
              }
            }
            ctx.globalAlpha = 1;
          } else {
            ctx.beginPath();
            ctx.ellipse(bounds.x + mask.x * bounds.w, bounds.y + mask.y * bounds.h, mask.rx * bounds.w, mask.ry * bounds.h, 0, 0, Math.PI * 2);
            ctx.strokeStyle = colors[mask.kind];
            ctx.globalAlpha = selected ? 1 : .62;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
        ctx.setLineDash([]);
      }
      if (!prior) setReady(true);
      if (state && (state.playing || prior !== key)) onTime?.(time);
      prior = key; previousConfig = config; previousOriginal = before; lastPaint = now;
    };
    frame = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(frame); observe.disconnect(); intersection.disconnect(); renderer.dispose(); };
  }, [source, clock, small]);

  function place(event: PointerEvent<HTMLCanvasElement>, start: boolean) {
    if (!onMask || !source) return;
    if (!start && pointer.current?.id !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const bounds = sourceBox(rect.width, rect.height, source.ratio, config.zoom);
    const x = (event.clientX - rect.left - bounds.x) / bounds.w;
    const y = (event.clientY - rect.top - bounds.y) / bounds.h;
    if (start && (x < 0 || x > 1 || y < 0 || y > 1)) return;
    const point = { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
    if (start) event.currentTarget.setPointerCapture(event.pointerId);
    onMask(!start && pointer.current ? pointer.current.point : point, point, start);
    pointer.current = { id: event.pointerId, point };
  }
  return <div className={"canvas-box" + (small ? " canvas-small" : "")} ref={box}>
    {!ready && poster && <div className="canvas-poster" style={{ backgroundImage: `url(${poster})` }} />}
    <canvas ref={canvas} onPointerDown={onMask ? event => place(event, true) : undefined}
      onPointerMove={onMask ? event => place(event, false) : undefined}
      onLostPointerCapture={() => { pointer.current = null; }}
      className={onMask ? "mask-canvas" : undefined} style={{ visibility: ready ? "visible" : "hidden" }}
      aria-label={before ? "Taqqoslash uchun asl rasm" : "Harf va raqamlardan yaratilgan jonli tasvir"} />
  </div>;
}
