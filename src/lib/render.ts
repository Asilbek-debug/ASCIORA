import type { Config, Mask } from "./config";
import type { PixelSource } from "./image";
import { Glyphs } from "./glyphs";
import { maskCoverage, rasterMask } from "./masks";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const fract = (x: number) => x - Math.floor(x);
const rand = (i: number) => fract(Math.sin(i * 12.9898 + .71) * 43758.5453);
const blinkAt = (time: number, strength: number) => {
  const phase = fract(time / 3.9 + .54);
  return Math.max(0, 1 - Math.min(phase, 1 - phase) / .035) * strength / 100;
};
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const luminance = (r: number, g: number, b: number) => r * .2126 + g * .7152 + b * .0722;
const meshWidth = 85;
const meshHeight = 65;

export function sourceBox(width: number, height: number, ratio: number, zoom = 100) {
  const w = Math.min(width, height * ratio) * zoom / 100;
  const h = w / ratio;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

export function guessedMasks(): Mask[] {
  return [{ kind: "hair", x: .5, y: .23, rx: .34, ry: .24 },
    { kind: "body", x: .5, y: .76, rx: .45, ry: .29 },
    { kind: "foliage", x: .24, y: .77, rx: .21, ry: .25 },
    { kind: "foliage", x: .8, y: .66, rx: .18, ry: .29 }];
}

export class Renderer {
  private glyphs = new Glyphs();
  private original = document.createElement("canvas");
  private originalReady = false;
  private ctx: CanvasRenderingContext2D;
  private source: PixelSource;
  private lum: Float32Array;
  private edges: Float32Array;
  private toneKey = "";
  private tone = new Float32Array(256);
  private guesses = guessedMasks();
  private motionMesh = new Float32Array(meshWidth * meshHeight * 2);
  private paintedMasks = new WeakMap<Mask, Uint8Array>();

  constructor(canvas: HTMLCanvasElement, source: PixelSource) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas rendering is unavailable.");
    this.ctx = ctx; this.source = source;
    const { pixels, width, height } = source;
    const size = width * height;
    this.lum = new Float32Array(size);
    this.edges = new Float32Array(size);
    for (let p = 0; p < size; p++) this.lum[p] = luminance(pixels[p * 4], pixels[p * 4 + 1], pixels[p * 4 + 2]) * pixels[p * 4 + 3] / 65025;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        this.edges[p] = Math.min(1, Math.abs(this.lum[p - 1] - this.lum[p + 1]) + Math.abs(this.lum[p - width] - this.lum[p + width]));
      }
    }
  }
  get accelerated() { return this.glyphs.accelerated; }

  render(w: number, h: number, cfg: Config, time: number, before = false) {
    const { ctx, glyphs, source } = this;
    if (ctx.canvas.width !== w) ctx.canvas.width = w;
    if (ctx.canvas.height !== h) ctx.canvas.height = h;
    ctx.fillStyle = cfg.background;
    ctx.fillRect(0, 0, w, h);
    const box = sourceBox(w, h, source.ratio, cfg.zoom);
    if (before) {
      if (!this.originalReady) {
        this.original.width = source.width; this.original.height = source.height;
        this.original.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(source.pixels), source.width, source.height), 0, 0);
        this.originalReady = true;
      }
      ctx.drawImage(this.original, box.x, box.y, box.w, box.h);
      return;
    }

    const t = time * cfg.speed;
    const turn = 2 * Math.PI * t / cfg.duration;
    const motion = Math.sin(turn), sway = Math.cos(turn);
    const grain = Math.floor(t * 11);
    const zoom = 1 + cfg.camera / 1200 * (.5 - .5 * sway);
    const cameraX = motion * cfg.camera / 3800;
    const cameraY = -sway * cfg.camera / 5000;
    const unit = Math.max(2, cfg.size * Math.min(w / 960, h / 530));
    const spacing = unit * (1.03 - cfg.density / 265);
    const rowHeight = unit * (1.5 - cfg.density / 290);
    const cols = Math.ceil(w / spacing), rows = Math.ceil(h / rowHeight);
    glyphs.prepare(cfg.charset, cfg.font, cols * rows + 1400);
    const maxGlyph = glyphs.chars.length - 1, tint = rgb(cfg.ink);
    const maskList = cfg.masks.length ? cfg.masks : this.guesses;
    const deform = cfg.wind + cfg.blink + cfg.hair + cfg.breath + cfg.foliage + cfg.flowers > 0 ||
      maskList.some(mask => (mask.strength ?? 0) > 0);
    if (deform) this.moveMesh(maskList, cfg, t, motion);
    const toneKey = `${cfg.brightness}:${cfg.contrast}:${cfg.gamma}`;
    if (toneKey !== this.toneKey) {
      this.toneKey = toneKey;
      for (let i = 0; i < 256; i++) this.tone[i] = Math.pow(clamp(((i / 255 - .5) * cfg.contrast / 100 + .5) * cfg.brightness / 100), 1 / cfg.gamma);
    }
    const glitchFrame = cfg.glitch > 0 && rand(grain + 28) > 1 - cfg.glitch / 250;
    for (let y = 0; y < rows; y++) {
      const py = (y + .5) * rowHeight;
      const rowShift = glitchFrame && rand(y + grain * 3) > .84 ? (rand(y * 7 + grain) - .5) * cfg.glitch / 260 : 0;
      const scan = 1 + cfg.scan / 100 * Math.max(0, .6 - Math.abs(py / h - fract(t / 2.6)) * 11);
      for (let x = 0; x < cols; x++) {
        const px = (x + .5) * spacing;
        let u = ((px - box.x) / box.w - .5) / zoom + .5 + cameraX + rowShift;
        let v = ((py - box.y) / box.h - .5) / zoom + .5 + cameraY;
        if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
        const parallax = cfg.parallax / 3100;
        if (parallax) {
          const depth = this.edges[Math.floor(v * source.height) * source.width + Math.floor(u * source.width)] + Math.max(0, .7 - Math.abs(u - .5) * 2);
          u += depth * parallax * motion;
          v += depth * parallax * sway * .4;
        }
        if (deform && u >= 0 && u < 1 && v >= 0 && v < 1) {
          const mx = u * (meshWidth - 1), my = v * (meshHeight - 1);
          const left = Math.floor(mx), top = Math.floor(my), fx = mx - left, fy = my - top;
          const a = (top * meshWidth + left) * 2;
          const b = a + meshWidth * 2;
          const mesh = this.motionMesh;
          u += (mesh[a] * (1 - fx) + mesh[a + 2] * fx) * (1 - fy) + (mesh[b] * (1 - fx) + mesh[b + 2] * fx) * fy;
          v += (mesh[a + 1] * (1 - fx) + mesh[a + 3] * fx) * (1 - fy) + (mesh[b + 1] * (1 - fx) + mesh[b + 3] * fx) * fy;
        }
        if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
        const pos = Math.floor(v * source.height) * source.width + Math.floor(u * source.width);
        const idx = pos * 4;
        const alpha = source.pixels[idx + 3] / 255;
        if (alpha < .1) continue;
        const raw = this.lum[pos];
        const edge = this.edges[pos];
        if (raw < .022 && edge < .075) continue;
        const light = this.tone[Math.min(255, Math.round((raw + edge * .34) * 255))];
        const fog = cfg.fog ? (1 + Math.sin(u * 11 + v * 8 + turn)) * cfg.fog / 540 : 0;
        const power = (.66 + light * .72 + fog + cfg.light / 140 * (1 + Math.sin(turn + u * 5)) * .21) * scan;
        const intensity = clamp((light * 1.45 + .04) * alpha);
        const saturation = cfg.saturation / 100;
        let r = (raw + (source.pixels[idx] / 255 - raw) * saturation) * power + .032;
        let g = (raw + (source.pixels[idx + 1] / 255 - raw) * saturation) * power + .032;
        let b = (raw + (source.pixels[idx + 2] / 255 - raw) * saturation) * power + .045;
        if (cfg.palette !== "original") {
          const color = cfg.palette === "mono" ? [1, 1, 1] : tint;
          [r, g, b] = color.map(c => c * (.31 + light * .92) * scan);
          if (cfg.palette === "neon") {
            const split = clamp((u - .24) * 1.85);
            r = r * (1.15 - split * .8) + .13 * (1 - split);
            g = g * (.8 + split * .9) + .38 * split;
            b += .24;
          }
        }
        const morph = cfg.morph > 0 && rand(pos + grain * 683) < cfg.morph / 430;
        const index = Math.round((morph ? rand(pos + grain) : light) * maxGlyph);
        glyphs.add(px, py, index, clamp(r), clamp(g), clamp(b), intensity);
      }
    }

    const field = Math.min(1.5, Math.max(.3, w / 900));
    for (const [mode, strength] of [["rain", cfg.rain], ["snow", cfg.snow], ["stars", cfg.particles], ["digital", cfg.digital], ["leaves", cfg.leaves]] as const) {
      const count = Math.ceil(strength * field * (mode === "digital" ? .25 : 1));
      for (let i = 0; i < count; i++) {
        const seed = i * 71 + 13;
        const speed = .6 + rand(seed + 1);
        const fall = mode === "rain" ? .9 : mode === "stars" ? .023 : mode === "snow" ? .075 : mode === "leaves" ? .12 : .22;
        const y = fract(rand(seed + 2) + t * fall * speed) * h;
        const drift = mode === "leaves" ? Math.sin(t * 1.8 + i) * .06 + t * (.024 + cfg.wind / 4800) : mode === "snow" ? Math.sin(t + i) * .025 : mode === "rain" ? t * cfg.wind / 3900 : 0;
        const x = fract(rand(seed) + drift) * w;
        const heads = mode === "digital" ? 8 : mode === "rain" ? 3 : 1;
        for (let j = 0; j < heads; j++) {
          const index = Math.floor(rand(seed + j + grain) * (maxGlyph + 1));
          const glimmer = mode === "stars" ? .26 + .28 * Math.sin(i + t * speed) ** 2 : .65;
          const leaf = mode === "leaves" ? [.86, .66 + rand(seed) * .25, .29] : undefined;
          glyphs.add(x - (mode === "rain" ? j * unit * .23 : 0), y - j * rowHeight * .91, index,
            leaf?.[0] ?? (mode === "digital" ? .32 : .66), leaf?.[1] ?? (mode === "stars" ? .54 : .86), leaf?.[2] ?? (mode === "digital" ? .54 : 1), glimmer * (1 - j / heads));
        }
      }
    }
    glyphs.paint(ctx, w, h, cfg.font, unit);
  }

  private moveMesh(list: Mask[], cfg: Config, t: number, sway: number) {
    const mesh = this.motionMesh;
    mesh.fill(0);
    for (const mask of list) {
      let raster = this.paintedMasks.get(mask);
      if (!raster && mask.paint) { raster = rasterMask(mask); this.paintedMasks.set(mask, raster); }
      const left = raster ? 0 : Math.max(0, Math.floor((mask.x - mask.rx) * (meshWidth - 1)));
      const right = raster ? meshWidth - 1 : Math.min(meshWidth - 1, Math.ceil((mask.x + mask.rx) * (meshWidth - 1)));
      const top = raster ? 0 : Math.max(0, Math.floor((mask.y - mask.ry) * (meshHeight - 1)));
      const bottom = raster ? meshHeight - 1 : Math.min(meshHeight - 1, Math.ceil((mask.y + mask.ry) * (meshHeight - 1)));
      const localTime = t * (mask.speed ?? 1);
      const blink = mask.kind === "eyes" ? blinkAt(localTime, cfg.blink) : 0;
      const direction = (mask.direction ?? 0) * Math.PI / 180;
      const sin = Math.sin(direction), cos = Math.cos(direction);
      const strength = (mask.strength ?? 100) / 100;
      const force = mask.strength === undefined ? 0 : Math.sin(localTime * 2.2) * .025;
      for (let y = top; y <= bottom; y++) {
        const v = y / (meshHeight - 1);
        const dy = (v - mask.y) / mask.ry;
        let uShift = 0, vShift = 0;
        switch (mask.kind) {
          case "eyes": vShift = (v - mask.y) * blink * 3.7; break;
          case "hair": uShift = Math.sin(localTime * 2.1 + v * 20) * (cfg.hair + cfg.wind) / 7400; break;
          case "body": vShift = Math.sin(localTime * 1.75) * cfg.breath / 3900; uShift = sway * cfg.wind / 9500; break;
          case "foliage":
            uShift = Math.cos(localTime * 2.4 + v * 11) * (cfg.foliage + cfg.wind + cfg.flowers) / 8100;
            vShift = Math.sin(localTime * 1.5 + v * 9) * cfg.flowers / 9300;
            break;
        }
        const u = ((uShift + force) * cos - vShift * sin) * strength;
        const vv = ((uShift + force) * sin + vShift * cos) * strength;
        for (let x = left; x <= right; x++) {
          const point = x / (meshWidth - 1);
          const dx = (point - mask.x) / mask.rx;
          const radial = raster ? maskCoverage(raster, point, v) : 1 - dx * dx - dy * dy;
          if (radial <= 0) continue;
          const falloff = radial * radial, i = (y * meshWidth + x) * 2;
          mesh[i] += u * falloff;
          mesh[i + 1] += vv * falloff;
        }
      }
    }
  }

  dispose() { this.glyphs.dispose(); this.original.width = this.original.height = 1; }
}
