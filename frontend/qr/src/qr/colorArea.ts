import { isAllowedBackground } from "./contrast";
import { type Hsv, hexToHsv, hsvToHex } from "./hsv";

/*
 * A normal color square also has colors that are too dark for a black QR code to be scanned.
 * Here we find where those start, leave them out, and stretch the rest of the available colors over the whole square:
 *
 *   x: 0 = no color (white to gray), 1 = the strongest color that is still allowed
 *   y: 0 = full brightness,          1 = the darkest color that is still allowed
 *
 * So every spot in the square is a color that can be used.
 */

/** A spot in the color square. h is the hue (0-360), x and y are 0-1 from the top left. */
export type AreaPoint = { h: number; x: number; y: number };

/**
 * Finds where colors change from blocked to allowed. low is a blocked value, high an allowed one.
 * Each step tests the middle and keeps the half with the edge in it, so 10 steps are close enough.
 */
function findEdge(low: number, high: number, toHsv: (n: number) => Hsv) {
	let blocked = low;
	let allowed = high;
	for (let i = 0; i < 10; i++) {
		const middle = (blocked + allowed) / 2;
		if (isAllowedBackground(hsvToHex(toHsv(middle)))) allowed = middle;
		else blocked = middle;
	}
	return allowed;
}

/**
 * The right side of the square: the strongest color allowed at full brightness.
 * Pure yellow is light enough, so it gives 1. Pure blue is too dark, so blue has to stop earlier.
 */
function maxSaturation(h: number): number {
	if (isAllowedBackground(hsvToHex({ h, s: 1, v: 1 }))) return 1;
	return findEdge(1, 0, (s) => ({ h, s, v: 1 }));
}

/** The bottom of the square: how dark this color can get before it is blocked. */
function minBrightness(h: number, s: number): number {
	return findEdge(0, 1, (v) => ({ h, s, v }));
}

/** Spot to color: x is a share of the allowed saturation, y a share of the allowed darkening. */
export function pointToHex({ h, x, y }: AreaPoint): string {
	const s = x * maxSaturation(h);
	return hsvToHex({ h, s, v: 1 - y * (1 - minBrightness(h, s)) });
}

/** Color to spot, the reverse of pointToHex. Used to place the handle for presets and typed colors. */
export function hexToPoint(hex: string): AreaPoint {
	const { h, s, v } = hexToHsv(hex);
	const range = 1 - minBrightness(h, s);
	return {
		h,
		x: Math.min(1, s / maxSaturation(h)),
		y: range === 0 ? 0 : Math.min(1, (1 - v) / range),
	};
}
