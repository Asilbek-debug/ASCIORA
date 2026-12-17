import type { FaceLandmarker, ImageSegmenter } from "@mediapipe/tasks-vision";
import type { Mask } from "./config";
import { categoryMask } from "./masks";

let model: Promise<FaceLandmarker> | undefined;
let segmenterModel: Promise<ImageSegmenter> | undefined;
const visionWasm = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";
async function loadModel() {
  const { FilesetResolver, FaceLandmarker } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(visionWasm);
  return FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task", delegate: "CPU" },
    runningMode: "IMAGE", numFaces: 3,
  });
}

async function loadSegmenter() {
  const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(visionWasm);
  return ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite", delegate: "CPU" },
    runningMode: "IMAGE", outputCategoryMask: true, outputConfidenceMasks: false,
  });
}

export async function autoMasks(blob: Blob): Promise<{ masks: Mask[]; faces: number; segmented: number }> {
  model ??= loadModel().catch(error => { model = undefined; throw error; });
  const landmarker = await model;
  const source = await createImageBitmap(blob);
  try {
    const scale = Math.min(1, 640 / Math.max(source.width, source.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(source.width * scale));
    canvas.height = Math.max(1, Math.round(source.height * scale));
    canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
    const { faceLandmarks } = landmarker.detect(canvas);
    const clamp = (x: number) => Math.max(0, Math.min(1, x));
    const masks: Mask[] = [];
    for (const points of faceLandmarks) {
      const top = points[10], chin = points[152], left = points[234], right = points[454];
      const width = Math.abs(right.x - left.x), height = Math.abs(chin.y - top.y);
      for (const ids of [[33, 133, 159, 145], [362, 263, 386, 374]]) {
        const [a, b, c, d] = ids.map(i => points[i]);
        masks.push({ kind: "eyes", x: clamp((a.x + b.x) / 2), y: clamp((c.y + d.y) / 2), rx: Math.max(.014, Math.abs(a.x - b.x) * .85), ry: Math.max(.014, Math.abs(c.y - d.y) * 1.45) });
      }
      masks.push({ kind: "hair", x: clamp(top.x), y: clamp(top.y - height * .15), rx: Math.min(.8, Math.max(.04, width * .75)), ry: Math.min(.8, Math.max(.04, height * .33)) });
      masks.push({ kind: "body", x: clamp(chin.x), y: clamp(chin.y + height * .58), rx: Math.min(.8, Math.max(.12, width * 1.15)), ry: Math.min(.8, Math.max(.12, height * .65)) });
    }
    const segmented: Mask[] = [];
    if (faceLandmarks.length) {
      try {
        segmenterModel ??= loadSegmenter().catch(error => { segmenterModel = undefined; throw error; });
        const segmenter = await segmenterModel;
        segmenter.segment(canvas, result => {
          const category = result.categoryMask;
          if (!category) return;
          const pixels = category.getAsUint8Array();
          const hair = categoryMask(pixels, category.width, category.height, "hair", 1);
          const clothes = categoryMask(pixels, category.width, category.height, "body", 4);
          if (hair) segmented.push(hair);
          if (clothes) segmented.push(clothes);
        });
      } catch { /* Landmark-based regions remain available when segmentation cannot run. */ }
    }
    const detected = new Set(segmented.map(mask => mask.kind));
    return { masks: [...masks.filter(mask => !detected.has(mask.kind)), ...segmented], faces: faceLandmarks.length, segmented: segmented.length };
  } finally { source.close(); }
}
