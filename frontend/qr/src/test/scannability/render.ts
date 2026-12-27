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
];

const VIEW = 1024;

function backgroundOf(svg: string): string {
	// qrcode.react draws the background as the first <path fill="#RRGGBB" ...>
	const match = svg.match(/<path fill="(#[0-9a-fA-F]{3,8})"/);
	if (!match)
		throw new Error("Could not find the background color in the QR SVG");
	return match[1];
}

/** Renders the QR SVG at outputPx, rotated and blurred. Blur is measured in output pixels. */
export function renderTweaked(
	svg: string,
	tweak: Tweak,
	outputPx: number,
): RgbaImage {
	const inner = svg.replace(/^<svg /, '<svg x="0" y="0" ');
	const stdDeviation = (tweak.blurPx * VIEW) / outputPx;
	// sRGB, because the SVG default (linearRGB) blurs too harshly and good codes fail.
	const filter =
		tweak.blurPx > 0
			? `<defs><filter id="b" color-interpolation-filters="sRGB" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${stdDeviation}"/></filter></defs>`
			: "";
	const wrapped = `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW}" height="${VIEW}" viewBox="0 0 ${VIEW} ${VIEW}">${filter}<rect width="${VIEW}" height="${VIEW}" fill="${backgroundOf(svg)}"/><g transform="rotate(${tweak.rotateDeg} ${VIEW / 2} ${VIEW / 2})"${tweak.blurPx > 0 ? ' filter="url(#b)"' : ""}>${inner}</g></svg>`;
	const rendered = new Resvg(wrapped, {
		fitTo: { mode: "width", value: outputPx },
	}).render();
	return {
		data: new Uint8ClampedArray(rendered.pixels),
		width: rendered.width,
		height: rendered.height,
	};
}
