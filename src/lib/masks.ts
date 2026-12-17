import type { Mask } from "./config";

export const maskWidth = 48;
export const maskHeight = 32;
export const maskHexLength = maskWidth * maskHeight / 4;
export type MaskPoint = { x: number; y: number };
export type MaskTool = "ellipse" | "brush" | "erase";
export type MaskSelection = { kind: Mask["kind"]; tool: MaskTool; index: number | null; radius: number };

export function rasterMask(mask: Mask) {
  if (mask.paint) {
    const bytes = new Uint8Array(maskHexLength / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(mask.paint.slice(i * 2, i * 2 + 2), 16);
    return bytes;
  }
  const bytes = new Uint8Array(maskHexLength / 2);
  for (let row = 0; row < maskHeight; row++) {
    for (let col = 0; col < maskWidth; col++) {
      const dx = ((col + .5) / maskWidth - mask.x) / mask.rx;
      const dy = ((row + .5) / maskHeight - mask.y) / mask.ry;
      if (dx * dx + dy * dy < 1) writeCell(bytes, row * maskWidth + col, true);
    }
  }
  return bytes;
}

function writeCell(bytes: Uint8Array, i: number, enabled: boolean) {
  const bit = 1 << (i % 8);
  const byte = Math.floor(i / 8);
  if (enabled) bytes[byte] |= bit;
  else bytes[byte] &= ~bit;
}

export function maskCell(bytes: Uint8Array, col: number, row: number) {
  const i = row * maskWidth + col;
  return (bytes[Math.floor(i / 8)] >>> (i % 8)) & 1;
}

export function maskCoverage(bytes: Uint8Array, x: number, y: number) {
  const u = Math.min(maskWidth - 1, Math.max(0, x * maskWidth - .5));
  const v = Math.min(maskHeight - 1, Math.max(0, y * maskHeight - .5));
  const c = Math.floor(u), r = Math.floor(v), fx = u - c, fy = v - r;
  const right = Math.min(maskWidth - 1, c + 1), bottom = Math.min(maskHeight - 1, r + 1);
  const upper = maskCell(bytes, c, r) * (1 - fx) + maskCell(bytes, right, r) * fx;
  const lower = maskCell(bytes, c, bottom) * (1 - fx) + maskCell(bytes, right, bottom) * fx;
  return upper * (1 - fy) + lower * fy;
}

function serialize(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

export function categoryMask(categories: Uint8Array, width: number, height: number, kind: "hair" | "body", label: number): Mask | null {
  const data = new Uint8Array(maskHexLength / 2);
  let xSum = 0, ySum = 0, cells = 0;
  for (let row = 0; row < maskHeight; row++) {
    for (let col = 0; col < maskWidth; col++) {
      const u = (col + .5) / maskWidth, v = (row + .5) / maskHeight;
      if (categories[Math.floor(v * height) * width + Math.floor(u * width)] !== label) continue;
      writeCell(data, row * maskWidth + col, true);
      xSum += u; ySum += v; cells++;
    }
  }
  if (cells < 4) return null;
  return { kind, x: xSum / cells, y: ySum / cells, rx: .15, ry: .15, paint: serialize(data) };
}

export function paintMask(mask: Mask | undefined, kind: Mask["kind"], from: MaskPoint, to: MaskPoint, radius: number, erase: boolean, ratio: number): Mask {
  const base: Mask = mask ?? { kind, x: to.x, y: to.y, rx: .05, ry: .05 };
  const bytes = mask ? rasterMask(mask) : new Uint8Array(maskHexLength / 2);
  const scaleX = Math.max(1, ratio), scaleY = Math.max(1, 1 / ratio);
  const dx = (to.x - from.x) * scaleX, dy = (to.y - from.y) * scaleY, length = dx * dx + dy * dy;
  let xSum = 0, ySum = 0, count = 0;
  for (let row = 0; row < maskHeight; row++) {
    for (let col = 0; col < maskWidth; col++) {
      const x = (col + .5) / maskWidth, y = (row + .5) / maskHeight;
      const px = (x - from.x) * scaleX, py = (y - from.y) * scaleY;
      const pos = length ? Math.min(1, Math.max(0, (px * dx + py * dy) / length)) : 0;
      if ((px - pos * dx) ** 2 + (py - pos * dy) ** 2 <= radius ** 2) writeCell(bytes, row * maskWidth + col, !erase);
      if (maskCell(bytes, col, row)) { xSum += x; ySum += y; count++; }
    }
  }
  return {
    ...base, x: count ? xSum / count : base.x, y: count ? ySum / count : base.y,
    paint: serialize(bytes),
  };
}
