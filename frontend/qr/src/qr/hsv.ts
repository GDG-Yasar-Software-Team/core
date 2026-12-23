import { isAllowedBackground } from "./contrast";

/** h is 0-360, s and v are 0-1. */
export type Hsv = { h: number; s: number; v: number };

export function hsvToRgb({ h, s, v }: Hsv): [number, number, number] {
	const channel = (n: number): number => {
		const k = (n + h / 60) % 6;
		return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
	};
	return [channel(5), channel(3), channel(1)];
}

export function hsvToHex(hsv: Hsv): string {
	return `#${hsvToRgb(hsv)
		.map((c) => c.toString(16).padStart(2, "0"))
		.join("")
		.toUpperCase()}`;
}

export function hexToHsv(hex: string): Hsv {
	const [r, g, b] = [1, 3, 5].map(
		(i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255,
	);
	const v = Math.max(r, g, b);
	const d = v - Math.min(r, g, b);
	let h = 0;
	if (d > 0) {
		if (v === r) h = ((g - b) / d + 6) % 6;
		else if (v === g) h = (b - r) / d + 2;
		else h = (r - g) / d + 4;
	}
	return { h: h * 60, s: v === 0 ? 0 : d / v, v };
}

/** A spot in the picker area: x and y are 0-1 from the top left. */
export type AreaPoint = { h: number; x: number; y: number };

/** Finds the edge between blocked (low) and allowed (high) values of 0-1. */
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

/** Highest saturation that is still light enough at full brightness. Pure blue, for example, is not. */
function maxSaturation(h: number): number {
	if (isAllowedBackground(hsvToHex({ h, s: 1, v: 1 }))) return 1;
	return findEdge(1, 0, (s) => ({ h, s, v: 1 }));
}

function minBrightness(h: number, s: number): number {
	return findEdge(0, 1, (v) => ({ h, s, v }));
}

/** Stretches the allowed colors of a hue over the whole area, so every spot is a usable color. */
export function areaToHsv({ h, x, y }: AreaPoint): Hsv {
	const s = x * maxSaturation(h);
	return { h, s, v: 1 - y * (1 - minBrightness(h, s)) };
}

export function hsvToArea({ h, s, v }: Hsv): AreaPoint {
	const range = 1 - minBrightness(h, s);
	return {
		h,
		x: Math.min(1, s / maxSaturation(h)),
		y: range === 0 ? 0 : Math.min(1, (1 - v) / range),
	};
}
