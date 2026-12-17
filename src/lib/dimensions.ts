import type { Config } from "./config";

export const resolutions = [720, 1080, 1440, 2160] as const;
export type Resolution = (typeof resolutions)[number];
export const formats = ["png", "jpg", "webm", "mp4"] as const;
export type Format = (typeof formats)[number];

export function aspectValue(aspect: Config["aspect"], original = 16 / 9, custom?: { aspectWidth: number; aspectHeight: number }) {
  if (aspect === "original") return original > 0 && Number.isFinite(original) ? original : 16 / 9;
  if (aspect === "custom") return custom ? custom.aspectWidth / custom.aspectHeight : 16 / 9;
  const [w, h] = aspect.split(":").map(Number);
  return w / h;
}

export function exportDimensions(resolution: Resolution, ratio: number) {
  const max = resolution * 16 / 9;
  const safe = Number.isFinite(ratio) && ratio > 0 ? ratio : 16 / 9;
  const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);
  if (safe >= 1) return { width: even(Math.min(max, resolution * safe)), height: even(Math.min(resolution, max / safe)) };
  return { width: even(Math.min(resolution, max * safe)), height: even(Math.min(max, resolution / safe)) };
}
