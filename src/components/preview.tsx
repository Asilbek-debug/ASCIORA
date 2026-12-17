"use client";
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import type { Config } from "@/lib/config";
import { aspectValue } from "@/lib/dimensions";
import type { PixelSource } from "@/lib/image";
import { Renderer, sourceBox } from "@/lib/render";

export type Clock = { time: number; playing: boolean; render: number };

export function Preview({ source, config, clock, before, onEnd, onTime, onMask, small = false, poster }: {
  source: PixelSource | null; config: Config; clock?: RefObject<Clock>; before?: boolean; small?: boolean;
  onEnd?: () => void; onTime?: (value: number) => void; onMask?: (x: number, y: number) => void; poster?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const current = useRef({ config, before, onEnd, onTime, editing: !!onMask });
  useEffect(() => { current.current = { config, before, onEnd, onTime, editing: !!onMask }; }, [config, before, onEnd, onTime, onMask]);
  useEffect(() => {
    const surface = canvas.current, wrapper = box.current;
    if (!source || !surface || !wrapper) return;
    const renderer = new Renderer(surface, source);
    let frame = 0, width = wrapper.clientWidth, height = wrapper.clientHeight, lastPaint = 0, lastTick = 0, prior = "";
    let previousConfig: Config | undefined, previousOriginal: boolean | undefined, demoTime = 0;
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
      const { config, before, onEnd, onTime, editing } = current.current;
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
      const ratio = aspectValue(config.aspect, source.ratio);
      const dpr = small ? 1 : quality ? Math.min(1.45, window.devicePixelRatio) : .85;
      const displayedWidth = Math.min(width, height * ratio);
      const displayedHeight = displayedWidth / ratio;
      const limit = small ? 320 : quality ? 1280 : 760;
      const scale = Math.min(dpr, limit / Math.max(displayedWidth, displayedHeight));
      const w = Math.max(2, Math.round(displayedWidth * scale));
      const h = Math.max(2, Math.round(displayedHeight * scale));
      const key = `${w},${h},${time},${state?.render},${editing}`;
      surface.style.width = displayedWidth + "px";
      surface.style.height = displayedHeight + "px";
      if (prior === key && previousConfig === config && previousOriginal === before) return;
      renderer.render(w, h, config, time, before);
      if (editing) {
        const ctx = surface.getContext("2d")!;
        const bounds = sourceBox(w, h, source.ratio, config.zoom);
        const colors = { eyes: "#a5deff", hair: "#c8a1ff", body: "#8cebc6", foliage: "#f9ce87" };
        ctx.lineWidth = 1.5 * scale;
        ctx.setLineDash([5 * scale, 3 * scale]);
        for (const mask of config.masks) {
          ctx.beginPath();
          ctx.ellipse(bounds.x + mask.x * bounds.w, bounds.y + mask.y * bounds.h, mask.rx * bounds.w, mask.ry * bounds.h, 0, 0, Math.PI * 2);
          ctx.strokeStyle = colors[mask.kind];
          ctx.stroke();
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

  function place(event: PointerEvent<HTMLCanvasElement>) {
    if (!onMask || !source) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const bounds = sourceBox(rect.width, rect.height, source.ratio, config.zoom);
    const x = (event.clientX - rect.left - bounds.x) / bounds.w;
    const y = (event.clientY - rect.top - bounds.y) / bounds.h;
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) onMask(x, y);
  }
  return <div className={"canvas-box" + (small ? " canvas-small" : "")} ref={box}>
    {!ready && poster && <div className="canvas-poster" style={{ backgroundImage: `url(${poster})` }} />}
    <canvas ref={canvas} onPointerDown={onMask ? place : undefined} className={onMask ? "mask-canvas" : undefined} style={{ visibility: ready ? "visible" : "hidden" }} aria-label={before ? "Original image comparison" : "Animated ASCII artwork"} />
  </div>;
}
