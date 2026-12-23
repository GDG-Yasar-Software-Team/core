/** Lowest WCAG contrast ratio between the black QR foreground and the background. */
export const MIN_CONTRAST = 4.5;

const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

function linearize(channel: number): number {
	const c = channel / 255;
	return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG contrast ratio of a #RRGGBB color against black (#000000). */
export function contrastWithBlack(hex: string): number {
	const r = linearize(Number.parseInt(hex.slice(1, 3), 16));
	const g = linearize(Number.parseInt(hex.slice(3, 5), 16));
	const b = linearize(Number.parseInt(hex.slice(5, 7), 16));
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
	return (luminance + 0.05) / 0.05;
}

/** True for a #RRGGBB color that is light enough behind the black QR modules. */
export function isAllowedBackground(hex: string): boolean {
	return HEX_PATTERN.test(hex) && contrastWithBlack(hex) >= MIN_CONTRAST;
}
