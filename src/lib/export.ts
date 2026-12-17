import type { Config } from "./config";
import { type Format } from "./dimensions";
import type { PixelSource } from "./image";
import { Renderer } from "./render";

export function bitrateFor(width: number, height: number, fps: number) {
  return Math.round(Math.min(32_000_000, Math.max(2_000_000, width * height * fps * .135)));
}

export async function encode({
  source, config, format, width, height, time, signal, progress,
}: {
  source: PixelSource; config: Config; format: Format; width: number; height: number;
  time: number; signal: AbortSignal; progress: (value: number, frames: number, total: number) => void;
}) {
  signal.throwIfAborted();
  const canvas = document.createElement("canvas");
  const renderer = new Renderer(canvas, source);
  const still = format === "png" || format === "jpg";
  try {
    if (still) {
      renderer.render(width, height, config, time);
      const mime = format === "png" ? "image/png" : "image/jpeg";
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(value => value?.type === mime ? resolve(value) : reject(new Error("The browser could not produce this image.")), mime, .94));
      signal.throwIfAborted();
      progress(1, 1, 1);
      return blob;
    }
    const { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, canEncodeVideo } = await import("mediabunny");
    signal.throwIfAborted();
    if (typeof VideoEncoder === "undefined") throw new Error("WebCodecs video encoding is unavailable in this browser. Try a current Chrome or Edge, or export PNG/JPG.");
    const bitrate = bitrateFor(width, height, config.fps);
    const options = { width, height, bitrate, frameRate: config.fps };
    const codec = format === "mp4" ? "avc" : await canEncodeVideo("vp9", options) ? "vp9" : "vp8";
    if (!await canEncodeVideo(codec, options)) throw new Error("The encoder cannot produce this resolution or FPS. Try 1080p at 30 FPS or choose another format.");
    renderer.render(width, height, config, 0);
    const target = new BufferTarget();
    const output = new Output({ format: format === "mp4" ? new Mp4OutputFormat() : new WebMOutputFormat(), target });
    const frames = new CanvasSource(canvas, { codec, bitrate, keyFrameInterval: 2 });
    output.addVideoTrack(frames, { frameRate: config.fps });
    const cancel = () => { void output.cancel().catch(() => {}); };
    signal.addEventListener("abort", cancel, { once: true });
    try {
      await output.start();
      const count = Math.round(config.duration * config.fps);
      for (let frame = 0; frame < count; frame++) {
        signal.throwIfAborted();
        const position = frame / config.fps;
        if (frame) renderer.render(width, height, config, position);
        await frames.add(position, 1 / config.fps);
        progress((frame + 1) / count * .98, frame + 1, count);
        if (frame % 4 === 0) await new Promise<void>(resolve => setTimeout(resolve, 0));
      }
      signal.throwIfAborted();
      frames.close();
      await output.finalize();
      signal.throwIfAborted();
      if (!target.buffer?.byteLength) throw new Error("The video encoder returned an empty file.");
      progress(1, count, count);
      return new Blob([target.buffer], { type: format === "mp4" ? "video/mp4" : "video/webm" });
    } catch (error) { await output.cancel().catch(() => {}); throw error; }
    finally { signal.removeEventListener("abort", cancel); }
  } catch (error) {
    if (signal.aborted) throw new DOMException("Export cancelled.", "AbortError");
    if (width >= 3000 || height >= 3000) throw new Error(`${error instanceof Error ? error.message : "4K export could not finish."} Suggested fallback: 1080p at 30 FPS.`);
    throw error;
  } finally { renderer.dispose(); canvas.width = canvas.height = 1; }
}
