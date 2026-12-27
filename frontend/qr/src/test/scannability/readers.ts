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
	const mod: unknown = createRequire(import.meta.url)("@techstark/opencv-js");
	if (mod instanceof Promise) return await mod;
	const cv = mod as Cv;
	if (cv.Mat) return cv;
	await new Promise<void>((resolve) => {
		cv.onRuntimeInitialized = () => resolve();
	});
	return cv;
}

function opencvReader(
	cv: Cv,
	name: string,
	makeDetector: () => Detector,
): Reader {
	return {
		name,
		async decode(image) {
			let mat: Mat | null = null;
			let gray: Mat | null = null;
			let detector: Detector | null = null;
			try {
				mat = cv.matFromArray(
					image.height,
					image.width,
					cv.CV_8UC4,
					Array.from(image.data),
				);
				// matFromArray makes an RGBA Mat, but OpenCV assumes BGR order, so convert explicitly.
				gray = new cv.Mat();
				cv.cvtColor(mat, gray, cv.COLOR_RGBA2GRAY);
				detector = makeDetector();
				const text = String(detector.detectAndDecode(gray));
				return text === "" ? null : text;
			} catch {
				return null;
			} finally {
				detector?.delete();
				gray?.delete();
				mat?.delete();
			}
		},
	};
}

let cached: Promise<Reader[]> | null = null;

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
					try {
						return jsQR(image.data, image.width, image.height)?.data ?? null;
					} catch {
						return null;
					}
				},
			},
			{
				name: "ZXing",
				async decode(image) {
					try {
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
					} catch {
						return null;
					}
				},
			},
			{
				name: "zbar",
				async decode(image) {
					try {
						const symbols = await scanRGBABuffer(
							image.data.buffer as ArrayBuffer,
							image.width,
							image.height,
						);
						return symbols[0]?.decode() ?? null;
					} catch {
						return null;
					}
				},
			},
			opencvReader(cv, "OpenCV QRCodeDetector", () => new cv.QRCodeDetector()),
			opencvReader(
				cv,
				"OpenCV QRCodeDetectorAruco",
				() => new cv.QRCodeDetectorAruco(),
			),
		];
		return readers;
	})();
	return cached;
}
