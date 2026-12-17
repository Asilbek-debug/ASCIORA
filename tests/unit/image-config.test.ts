import { describe, expect, it } from "vitest";
import { configSchema, presetConfig, presets, readConfig } from "../../src/lib/config";
import { aspectValue, exportDimensions } from "../../src/lib/dimensions";
import { inspectImage, validateImage } from "../../src/lib/image";
import { maskCoverage, paintMask, rasterMask } from "../../src/lib/masks";

function pngHeader(w: number, h: number) {
  const bytes = new Uint8Array(24);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, w);
  view.setUint32(20, h);
  return bytes;
}

describe("image import", () => {
  it("identifies the real format and dimensions independent of the file label", async () => {
    expect(inspectImage(pngHeader(3840, 2160).buffer)).toEqual({ mime: "image/png", width: 3840, height: 2160 });
    expect((await validateImage(new Blob([pngHeader(640, 360)], { type: "image/jpeg" }))).type).toBe("image/png");
  });
  it("rejects invalid formats and excessive dimensions", () => {
    expect(() => inspectImage(new ArrayBuffer(50))).toThrow("valid JPG");
    expect(() => inspectImage(pngHeader(12000, 12000).buffer)).toThrow("too large");
  });
});
describe("editor configuration and export", () => {
  it("validates all ten distinct presets with a lowercase and digit default", () => {
    expect(new Set(presets.map(p => p.id)).size).toBe(10);
    for (const preset of presets) expect(configSchema.safeParse(presetConfig(preset.id)).success).toBe(true);
    expect(presetConfig("cosmic").charset).toMatch(/^[a-z0-9]+$/);
  });
  it("loads older settings with new fields defaulted", () => {
    expect(readConfig({ size: 9, duration: 5 })).toMatchObject({ size: 9, duration: 5, masks: [], fps: 30 });
    expect(configSchema.safeParse({ ...presetConfig("cosmic"), charset: " " }).success).toBe(false);
  });
  it("produces native landscape and portrait UHD dimensions and even output sizes", () => {
    expect(exportDimensions(1080, aspectValue("16:9"))).toEqual({ width: 1920, height: 1080 });
    expect(exportDimensions(2160, aspectValue("16:9"))).toEqual({ width: 3840, height: 2160 });
    expect(exportDimensions(2160, aspectValue("9:16"))).toEqual({ width: 2160, height: 3840 });
    expect(exportDimensions(2160, aspectValue("1:1"))).toEqual({ width: 2160, height: 2160 });
    expect(exportDimensions(1080, aspectValue("original", 2.8))).toEqual({ width: 1920, height: 686 });
    expect(exportDimensions(2160, aspectValue("custom", 1, { aspectWidth: 21, aspectHeight: 9 }))).toEqual({ width: 3840, height: 1646 });
  });
  it("persists brush strokes and erases local mask coverage", () => {
    const from = { x: .26, y: .38 };
    const to = { x: .72, y: .38 };
    const painted = paintMask(undefined, "body", from, to, .078, false, 1.5);
    expect(maskCoverage(rasterMask(painted), .5, .38)).toBeGreaterThan(.9);
    expect(maskCoverage(rasterMask(painted), .5, .72)).toBe(0);
    const erased = paintMask(painted, "body", { x: .5, y: .38 }, { x: .5, y: .38 }, .11, true, 1.5);
    expect(maskCoverage(rasterMask(erased), .5, .38)).toBe(0);
    expect(maskCoverage(rasterMask(erased), .26, .38)).toBeGreaterThan(.9);
    expect(configSchema.safeParse({ ...presetConfig("portrait"), masks: [erased], size: 2 }).success).toBe(true);
  });
});
