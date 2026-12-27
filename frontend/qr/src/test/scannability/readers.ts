import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type cvModule from "@techstark/opencv-js";
import { scanRGBABuffer } from "@undecaf/zbar-wasm";
import jsQR from "jsqr";
import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import type { RgbaImage } from "./render";

type Reader = {
	name: string;
	decode(image: RgbaImage): Promise<string | null>;
	/** Frees the reader's memory. Only OpenCV needs it. */
	close?(): void;
};

const ZXING_WASM = join(
	import.meta.dirname,
	"../../../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm",
);

type Cv = typeof cvModule;
type Mat = InstanceType<Cv["Mat"]>;
type Detector = {
	detectAndDecode(image: Mat): unknown;
	delete(): void;
};

async function loadOpenCv(): Promise<Cv> {
	// The package exports a Promise, which breaks when Vitest wraps the import. require() does not wrap it.
	return await createRequire(import.meta.url)("@techstark/opencv-js");
}

/** Copies the image into OpenCV's own format. The caller has to delete() the result. */
function toGrayMat(cv: Cv, image: RgbaImage): Mat {
	const rgba = cv.matFromArray(
		image.height,
		image.width,
		cv.CV_8UC4,
		Array.from(image.data),
	);
	// matFromArray makes an RGBA Mat, but OpenCV assumes BGR order, so convert explicitly.
	const gray = new cv.Mat();
	cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
	rgba.delete();
	return gray;
}

/** Uses the same detector for every image, until close() is called. */
function opencvReader(cv: Cv, name: string, detector: Detector): Reader {
	return {
		name,
		async decode(image) {
			const gray = toGrayMat(cv, image);
			const text = String(detector.detectAndDecode(gray));
			gray.delete();
			return text === "" ? null : text;
		},
		close: () => detector.delete(),
	};
}

let cached: Promise<Reader[]> | null = null;

/** Loads the readers the first time and gives the same ones after that. */
export function getReaders(): Promise<Reader[]> {
	cached ??= (async () => {
		const cv = await loadOpenCv();
		// Load the wasm from node_modules instead of the default CDN, and fail loudly if it cannot load.
		await prepareZXingModule({
			overrides: {
				wasmBinary: new Uint8Array(readFileSync(ZXING_WASM)).buffer,
			},
			fireImmediately: true,
		});
		const readers: Reader[] = [
			{
				name: "jsQR",
				async decode(image) {
					return jsQR(image.data, image.width, image.height)?.data ?? null;
				},
			},
			{
				name: "ZXing",
				async decode(image) {
					const results = await readBarcodes(
						{
							data: image.data,
							width: image.width,
							height: image.height,
							colorSpace: "srgb",
						} as ImageData,
						{ formats: ["QRCode"] },
					);
					return results.find((r) => r.isValid)?.text ?? null;
				},
			},
			{
				name: "zbar",
				async decode(image) {
					const symbols = await scanRGBABuffer(
						image.data.buffer as ArrayBuffer,
						image.width,
						image.height,
					);
					return symbols[0]?.decode() ?? null;
				},
			},
			opencvReader(cv, "OpenCV QRCodeDetector", new cv.QRCodeDetector()),
			opencvReader(
				cv,
				"OpenCV QRCodeDetectorAruco",
				new cv.QRCodeDetectorAruco(),
			),
		];
		return readers;
	})();
	return cached;
}

/** Call when all tests are done. */
export async function closeReaders(): Promise<void> {
	for (const reader of (await cached) ?? []) reader.close?.();
	cached = null;
}
