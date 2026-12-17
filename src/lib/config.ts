import { z } from "zod";
import { maskHexLength } from "./masks";

export const masks = ["eyes", "hair", "body", "foliage"] as const;
export const maskSchema = z.object({
  kind: z.enum(masks), x: z.number().min(0).max(1), y: z.number().min(0).max(1),
  rx: z.number().min(.008).max(.8), ry: z.number().min(.008).max(.8),
  paint: z.string().length(maskHexLength).regex(/^[0-9a-f]+$/).optional(),
  direction: z.number().min(-180).max(180).optional(),
  speed: z.number().min(.1).max(3).optional(),
  strength: z.number().min(0).max(100).optional(),
});
export const presetIds = ["anime", "matrix", "portrait", "neon", "terminal", "glitch", "snow", "cosmic", "hologram", "wallpaper"] as const;
export const aspects = ["original", "16:9", "9:16", "1:1", "4:5", "custom"] as const;
export const fonts = ["Space Mono", "Courier New", "Consolas", "monospace"] as const;
const strength = z.number().min(0).max(100);
const color = z.string().regex(/^#[\da-fA-F]{6}$/);
export const configSchema = z.object({
  preset: z.enum(presetIds), size: z.number().min(2).max(22), density: z.number().min(20).max(100),
  charset: z.string().min(1).max(256).refine(v => /[^\s\p{C}]/u.test(v)),
  brightness: z.number().min(30).max(210), contrast: z.number().min(30).max(220),
  saturation: z.number().min(0).max(220), gamma: z.number().min(.35).max(2.8),
  background: color, ink: color, palette: z.enum(["original", "tint", "mono", "neon"]),
  font: z.enum(fonts), speed: z.number().min(.1).max(3), wind: strength, rain: strength,
  blink: strength, hair: strength, camera: strength, glitch: strength, breath: strength,
  foliage: strength, snow: strength, fog: strength, particles: strength, light: strength,
  parallax: strength, digital: strength, morph: strength, scan: strength,
  fps: z.union([z.literal(24), z.literal(30), z.literal(60)]),
  duration: z.number().min(1).max(60), loop: z.boolean(), zoom: z.number().min(75).max(170),
  aspect: z.enum(aspects), mode: z.enum(["performance", "quality"]),
  aspectWidth: z.number().int().min(1).max(9999).default(16),
  aspectHeight: z.number().int().min(1).max(9999).default(9),
  leaves: strength.default(0), flowers: strength.default(0),
  masks: z.array(maskSchema).max(24),
});
export type Config = z.infer<typeof configSchema>;
export type Mask = z.infer<typeof maskSchema>;
export type PresetId = (typeof presetIds)[number];

export const defaults: Config = {
  preset: "cosmic", size: 7, density: 91, charset: "0123456789abcdefghijklmnopqrstuvwxyz",
  brightness: 128, contrast: 108, saturation: 128, gamma: .9,
  background: "#080911", ink: "#9e8aff", palette: "original", font: "Space Mono",
  speed: 1, wind: 0, rain: 0, blink: 0, hair: 0, camera: 14, glitch: 0, breath: 0,
  foliage: 0, snow: 0, fog: 5, particles: 38, light: 20, parallax: 12, digital: 0,
  leaves: 0, flowers: 0,
  morph: 12, scan: 0, fps: 30, duration: 10, loop: true, zoom: 100, aspect: "16:9",
  mode: "quality", aspectWidth: 16, aspectHeight: 9, masks: [],
};

export const presets: { id: PresetId; name: string; tagline: [string, string]; color: string; values: Partial<Config> }[] = [
  { id: "anime", name: "Anime Rain", tagline: ["Color & rainfall", "Rang va yomg‘ir"], color: "#648bfa", values: { rain: 72, wind: 47, hair: 58, foliage: 38, fog: 15, camera: 11, particles: 0, morph: 0, saturation: 149 } },
  { id: "matrix", name: "Matrix Rain", tagline: ["Digital downpour", "Raqamli yomg‘ir"], color: "#55de91", values: { palette: "tint", ink: "#3afa8c", digital: 80, charset: "0123456789", morph: 43, particles: 0, light: 0, fog: 0 } },
  { id: "portrait", name: "Cinematic Portrait", tagline: ["Subtle portrait motion", "Mayin portret harakati"], color: "#e998a6", values: { blink: 88, breath: 27, hair: 15, camera: 26, particles: 0, morph: 0, saturation: 100 } },
  { id: "neon", name: "Cyberpunk Neon", tagline: ["Electric color", "Elektr ranglar"], color: "#df72f1", values: { palette: "neon", light: 63, glitch: 14, saturation: 200, rain: 20 } },
  { id: "terminal", name: "Classic Terminal", tagline: ["Monochrome type", "Oq-qora belgilar"], color: "#c4d0e4", values: { palette: "mono", ink: "#e4e9ee", scan: 27, saturation: 0, background: "#090909", particles: 0, light: 0, morph: 0 } },
  { id: "glitch", name: "Dark Glitch", tagline: ["Distorted signals", "Buzilgan signal"], color: "#f285a2", values: { palette: "tint", ink: "#e57ba0", glitch: 83, contrast: 153, morph: 67, particles: 0, fog: 0 } },
  { id: "snow", name: "Snowfall", tagline: ["Cold light & snow", "Sovuq nur va qor"], color: "#a5d8fc", values: { palette: "tint", ink: "#9bcfff", fog: 20, snow: 80, light: 16, wind: 21, particles: 0 } },
  { id: "cosmic", name: "Cosmic Motion", tagline: ["Starfield & parallax", "Yulduzlar va parallaks"], color: "#a88bff", values: { palette: "neon", ink: "#9c76e8", brightness: 114, contrast: 121, zoom: 110 } },
  { id: "hologram", name: "Hologram", tagline: ["Luminous scanlines", "Yorqin skanerlash"], color: "#61dae6", values: { palette: "tint", ink: "#52eaf7", scan: 88, light: 55, glitch: 18, particles: 0 } },
  { id: "wallpaper", name: "Living Wallpaper", tagline: ["Breathe, drift, repeat", "Nafas va mayin siljish"], color: "#ecba83", values: { blink: 53, breath: 54, wind: 28, hair: 32, foliage: 39, leaves: 20, flowers: 25, parallax: 27, particles: 9, morph: 0, camera: 14 } },
];
export function presetConfig(id: PresetId): Config {
  return { ...defaults, ...presets.find(p => p.id === id)?.values, preset: id };
}
export function readConfig(input: unknown): Config {
  if (!input || typeof input !== "object") return { ...defaults };
  const parsed = configSchema.safeParse({ ...defaults, ...input });
  return parsed.success ? parsed.data : { ...defaults };
}
export const exampleSource = "/media/astronaut.webp";
export const IMAGE_MAX = 16 * 1024 * 1024;
export const presetsById = Object.fromEntries(presets.map(p => [p.id, p])) as Record<PresetId, typeof presets[number]>;
