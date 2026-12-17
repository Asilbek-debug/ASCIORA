import { IMAGE_MAX } from "./config";

const mimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const MAX_PIXELS = 36_000_000;
const label = (bytes: Uint8Array, offset: number, size: number) =>
  String.fromCharCode(...bytes.subarray(offset, offset + size));

export function inspectImage(buffer: ArrayBuffer): { mime: string; width: number; height: number } {
  const bytes = new Uint8Array(buffer);
  const data = new DataView(buffer);
  const read24 = (pos: number) => bytes[pos] + (bytes[pos + 1] << 8) + (bytes[pos + 2] << 16);
  let width = 0, height = 0, mime = "";
  if (bytes.length >= 24 && data.getUint32(0) === 0x89504e47 && data.getUint32(4) === 0x0d0a1a0a && label(bytes, 12, 4) === "IHDR") {
    [mime, width, height] = ["image/png", data.getUint32(16), data.getUint32(20)];
  } else if (bytes.length >= 30 && label(bytes, 0, 4) === "RIFF" && label(bytes, 8, 4) === "WEBP") {
    mime = "image/webp";
    switch (label(bytes, 12, 4)) {
      case "VP8X": [width, height] = [1 + read24(24), 1 + read24(27)]; break;
      case "VP8L": {
        const bits = data.getUint32(21, true);
        [width, height] = [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)];
        break;
      }
      case "VP8 ": [width, height] = [data.getUint16(26, true) & 0x3fff, data.getUint16(28, true) & 0x3fff]; break;
    }
  } else if (bytes[0] === 255 && bytes[1] === 216) {
    mime = "image/jpeg";
    for (let pos = 2; pos + 8 < bytes.length;) {
      if (bytes[pos++] !== 255) break;
      while (pos < bytes.length && bytes[pos] === 255) pos++;
      const marker = bytes[pos++];
      if (pos + 7 >= bytes.length || marker === 218 || marker === 217) break;
      const size = data.getUint16(pos);
      if (size < 2) break;
      if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker) && size >= 7) {
        [width, height] = [data.getUint16(pos + 5), data.getUint16(pos + 3)];
        break;
      }
      pos += size;
    }
  } else if (bytes.length >= 32 && label(bytes, 4, 4) === "ftyp" &&
    Array.from({ length: Math.min(64, Math.floor(data.getUint32(0) / 4) - 2, Math.floor(bytes.length / 4) - 2) }, (_, i) => label(bytes, 8 + i * 4, 4)).some(v => v === "avif" || v === "avis")) {
    mime = "image/avif";
    for (let i = 12; i + 16 <= bytes.length; i++) {
      if (bytes[i] !== 105 || label(bytes, i, 4) !== "ispe" || data.getUint32(i - 4) !== 20) continue;
      const w = data.getUint32(i + 8), h = data.getUint32(i + 12);
      if (w * h > width * height) [width, height] = [w, h];
    }
  }
  if (!mimeTypes.has(mime) || !width || !height) throw new Error("Choose a valid JPG, PNG, WebP or AVIF image.");
  if (width * height > MAX_PIXELS || width > 16000 || height > 16000) throw new Error("Image dimensions are too large. Resize it below 36 megapixels and 16,000 px per side.");
  return { mime, width, height };
}

export async function validateImage(input: Blob) {
  if (!input.size || input.size > IMAGE_MAX) throw new Error("Image size must be between 1 byte and 16 MB.");
  const { mime } = inspectImage(await input.arrayBuffer());
  return input.type === mime ? input : new Blob([input], { type: mime });
}

export async function fetchImage(value: string, privateAsset = false) {
  let url: URL;
  try { url = new URL(value, privateAsset ? location.origin : undefined); }
  catch { throw new Error("Paste a complete HTTPS image URL."); }
  if (!privateAsset && (url.protocol !== "https:" || url.username || url.password)) throw new Error("Use an HTTPS image URL without embedded credentials.");
  let response: Response;
  try { response = await fetch(url, { credentials: "omit", signal: AbortSignal.timeout(20000) }); }
  catch { throw new Error("The image could not be reached. The host may block CORS. Download the file and upload it instead."); }
  if (!response.ok || !response.body) throw new Error("The image server did not return a readable image.");
  const reader = response.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let length = 0;
  try {
    if (Number(response.headers.get("content-length")) > IMAGE_MAX) throw new Error("The image exceeds the 16 MB upload limit.");
    for (;;) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      length += chunk.length;
      if (length > IMAGE_MAX) throw new Error("The image exceeds the 16 MB upload limit.");
      chunks.push(new Uint8Array(chunk));
    }
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
  return validateImage(new Blob(chunks, { type: response.headers.get("content-type") || "" }));
}

export type PixelSource = { pixels: Uint8ClampedArray; width: number; height: number; ratio: number };

export async function decodeImage(blob: Blob, limit = 1024): Promise<PixelSource> {
  if (typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
    let worker: Worker | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const decoder = new Worker(new URL("./image.worker.ts", import.meta.url));
      worker = decoder;
      return await new Promise<PixelSource>((resolve, reject) => {
        timeout = setTimeout(() => reject(new Error("Image worker stopped responding.")), 4000);
        decoder.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data);
        decoder.onerror = reject;
        decoder.onmessageerror = reject;
        decoder.postMessage({ blob, limit });
      });
    } catch { /* Canvas fallback also supports browsers with restricted workers. */ }
    finally {
      clearTimeout(timeout);
      worker?.terminate();
    }
  }
  const bitmap = await createImageBitmap(blob);
  const ratio = bitmap.width / bitmap.height;
  const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  try {
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { pixels: ctx.getImageData(0, 0, canvas.width, canvas.height).data, width: canvas.width, height: canvas.height, ratio };
  } finally { bitmap.close(); }
}
