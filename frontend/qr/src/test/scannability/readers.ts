import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type cvModule from "@techstark/opencv-js";
import { scanRGBABuffer } from "@undecaf/zbar-wasm";
import jsQR from "jsqr";
import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import type { TestQrImage } from "./generateTestQrImage";

type Reader = {
	name: string;
	/** Returns the text in the QR code. Empty or undefined means it found nothing. */
	read(image: TestQrImage): Promise<string | undefined>;
};

const ZXING_WASM = join(
	import.meta.dirname,
	"../../../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm",
);

export async function loadReaders(): Promise<Reader[]> {
	// Load the wasm from node_modules instead of the default CDN, and fail loudly if it cannot load.
	await prepareZXingModule({
		overrides: { wasmBinary: new Uint8Array(readFileSync(ZXING_WASM)).buffer },
		fireImmediately: true,
	});
	// The package exports a Promise, which breaks when Vitest wraps the import. require() does not wrap it.
	const cv: typeof cvModule = await createRequire(import.meta.url)(
		"@techstark/opencv-js",
	);
	// Not QRCodeDetector, the older one: with a little camera grain in a dark photo, it misses codes
	// at random, whatever the color.
	const opencv = new cv.QRCodeDetectorAruco();

	return [
		{
			name: "jsQR",
			read: async ({ data, width, height }) => jsQR(data, width, height)?.data,
		},
		{
			name: "ZXing",
			async read(image) {
				const imageData = { ...image, colorSpace: "srgb" } as ImageData;
				const results = await readBarcodes(imageData, { formats: ["QRCode"] });
				return results.find((result) => result.isValid)?.text;
			},
		},
		{
			name: "zbar",
			async read({ data, width, height }) {
				const buffer = data.buffer as ArrayBuffer;
				const symbols = await scanRGBABuffer(buffer, width, height);
				return symbols[0]?.decode();
			},
		},
		{
			name: "OpenCV",
			async read({ data, width, height }) {
				const rgba = new cv.Mat(height, width, cv.CV_8UC4);
				const gray = new cv.Mat();
				rgba.data.set(data);
				cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
				const text = String(opencv.detectAndDecode(gray));
				// OpenCV does not free its memory by itself.
				rgba.delete();
				gray.delete();
				return text;
			},
		},
	];
}
