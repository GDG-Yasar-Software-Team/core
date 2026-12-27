import { Resvg } from "@resvg/resvg-js";

export type RgbaImage = {
	data: Uint8ClampedArray;
	width: number;
	height: number;
};

type Tweak = { name: string; blurPx: number; rotateDeg: number };

// Light changes only, like a slightly blurry or tilted phone photo.
export const TWEAKS: Tweak[] = [
	{ name: "clean", blurPx: 0, rotateDeg: 0 },
	{ name: "blur-1", blurPx: 1, rotateDeg: 0 },
	{ name: "blur-2", blurPx: 2, rotateDeg: 0 },
	{ name: "rotate-5", blurPx: 0, rotateDeg: 5 },
	{ name: "rotate-10", blurPx: 0, rotateDeg: 10 },
	{ name: "blur-1-rotate-5", blurPx: 1, rotateDeg: 5 },
	{ name: "blur-1-rotate-10", blurPx: 1, rotateDeg: 10 },
	{ name: "blur-2-rotate-5", blurPx: 2, rotateDeg: 5 },
];

// Size of the drawing, the same as the QR SVG (EXPORT_SIZE).
const VIEW = 1024;
// Empty space on each side. Without it, tilting cuts off the corners of the code.
const PADDING = 100;
const CANVAS = VIEW + 2 * PADDING;

/** Turns the QR SVG into a photo-like image: tilted and blurred. The code itself is outputPx wide. */
export function renderTweaked(
	svg: string,
	background: string,
	tweak: Tweak,
	outputPx: number,
): RgbaImage {
	// The blur is drawn at VIEW size and then scaled, so convert it from output pixels.
	const blur = (tweak.blurPx * VIEW) / outputPx;
	// sRGB, because the SVG default (linearRGB) blurs too harshly and good codes fail.
	const photo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-PADDING} ${-PADDING} ${CANVAS} ${CANVAS}">
		<filter id="blur" color-interpolation-filters="sRGB" x="-10%" y="-10%" width="120%" height="120%">
			<feGaussianBlur stdDeviation="${blur}"/>
		</filter>
		<g transform="rotate(${tweak.rotateDeg} ${VIEW / 2} ${VIEW / 2})" filter="url(#blur)">${svg}</g>
	</svg>`;
	const rendered = new Resvg(photo, {
		background,
		fitTo: { mode: "width", value: Math.round((outputPx * CANVAS) / VIEW) },
	}).render();
	return {
		data: new Uint8ClampedArray(rendered.pixels),
		width: rendered.width,
		height: rendered.height,
	};
}
