import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { buildQrSvg } from "../../qr/buildQrSvg";
import { EXPORT_SIZE } from "../../qr/qrConfig";
import type { Preset } from "./config";

export type TestQrImage = {
	data: Uint8ClampedArray;
	width: number;
	height: number;
};

const LOGO = `data:image/png;base64,${readFileSync(
	join(import.meta.dirname, "../../assets/center_image.png"),
).toString("base64")}`;

// Empty space on each side. Without it, tilting cuts off the corners of the code.
const PADDING = 100;
const DRAWING = EXPORT_SIZE + 2 * PADDING;
// Width of the image in pixels. jsQR misses codes in an image twice this size.
const SIZE = DRAWING / 2;
const CENTER = EXPORT_SIZE / 2;

// A see-through layer over the image: black for a dim room, white for glare.
const LIGHT: Record<Preset["light"], { fill: string; opacity: number }> = {
	normal: { fill: "none", opacity: 0 },
	dark: { fill: "black", opacity: 0.7 },
	bright: { fill: "white", opacity: 0.275 },
};

/** Makes a photo-like test image of the QR code in the preset's situation. */
export function generateTestQrImage(
	background: string,
	preset: Preset,
): TestQrImage {
	const qr = buildQrSvg({
		value: preset.link,
		background,
		centerImageSrc: preset.logo ? LOGO : null,
	});
	const { fill, opacity } = LIGHT[preset.light];
	// sRGB, because the SVG default (linearRGB) blurs too harshly, and jsQR misses a good code.
	const drawing = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-PADDING} ${-PADDING} ${DRAWING} ${DRAWING}">
		<filter id="blur" color-interpolation-filters="sRGB">
			<feGaussianBlur stdDeviation="${preset.blurPx}"/>
		</filter>
		<g transform="rotate(${preset.rotateDeg} ${CENTER} ${CENTER})" filter="url(#blur)">${qr}</g>
		<rect x="${-PADDING}" y="${-PADDING}" width="${DRAWING}" height="${DRAWING}" fill="${fill}" opacity="${opacity}"/>
	</svg>`;
	const { pixels } = new Resvg(drawing, {
		background,
		fitTo: { mode: "width", value: SIZE },
		// Loading the computer's fonts takes most of a second, and there is no text.
		font: { loadSystemFonts: false },
	}).render();
	return { data: new Uint8ClampedArray(pixels), width: SIZE, height: SIZE };
}
