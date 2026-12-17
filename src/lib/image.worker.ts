self.onmessage = async ({ data }: MessageEvent<{ blob: Blob; limit: number }>) => {
  try {
    const bitmap = await createImageBitmap(data.blob);
    try {
      const ratio = bitmap.width / bitmap.height;
      const scale = Math.min(1, data.limit / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(bitmap, 0, 0, width, height);
      const pixels = ctx.getImageData(0, 0, width, height).data;
      self.postMessage({ pixels, width, height, ratio }, { transfer: [pixels.buffer] });
    } finally { bitmap.close(); }
  } catch { self.postMessage({ error: "This browser could not decode the image." }); }
};
export {};
