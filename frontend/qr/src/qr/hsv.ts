/**
 * A color as hue (h, 0-360 on the color wheel), saturation (s, 0-1, how strong the color is)
 * and brightness (v, 0-1). The math below is the standard conversion:
 * https://en.wikipedia.org/wiki/HSL_and_HSV
 */
export type Hsv = { h: number; s: number; v: number };

export function hsvToHex({ h, s, v }: Hsv): string {
	const channel = (n: number): string => {
		const k = (n + h / 60) % 6;
		const amount = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
		return Math.round(255 * amount)
			.toString(16)
			.padStart(2, "0");
	};
	return `#${channel(5)}${channel(3)}${channel(1)}`.toUpperCase();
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
