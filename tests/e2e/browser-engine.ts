import { defaults, presetConfig, presetIds } from "../../src/lib/config";
import { exportDimensions } from "../../src/lib/dimensions";
import { encode } from "../../src/lib/export";
import { decodeImage, fetchImage, validateImage } from "../../src/lib/image";
import { Renderer } from "../../src/lib/render";
import { localError } from "../../src/lib/local-error";
import { ALL_FORMATS, BlobSource, CanvasSink, Input } from "mediabunny";

export const testEngine = { defaults, presetConfig, presetIds, exportDimensions, encode, decodeImage, fetchImage, validateImage, localError, Renderer, ALL_FORMATS, BlobSource, CanvasSink, Input };
