import { isAllowedBackground } from "./contrast";
import { PALETTE } from "./palette";

const STORAGE_KEY = "qr-colors";
const PRESETS: readonly string[] = PALETTE.map((color) => color.hex);

/** Puts the color first and drops the last one, so the list keeps its length. */
export function addColor(colors: readonly string[], hex: string): string[] {
	return [hex, ...colors.filter((color) => color !== hex)].slice(
		0,
		PRESETS.length,
	);
}

/** Reads a stored list. Anything missing or broken gives the presets. */
export function parseColors(stored: string | null): readonly string[] {
	if (stored === null) return PRESETS;
	try {
		const colors: unknown = JSON.parse(stored);
		const isValid =
			Array.isArray(colors) &&
			colors.length === PRESETS.length &&
			new Set(colors).size === PRESETS.length &&
			colors.every(
				(color) => typeof color === "string" && isAllowedBackground(color),
			);
		return isValid ? colors : PRESETS;
	} catch {
		return PRESETS;
	}
}

// localStorage throws when the browser blocks it. The app then works without saving.
export function loadColors(): readonly string[] {
	try {
		return parseColors(localStorage.getItem(STORAGE_KEY));
	} catch {
		return PRESETS;
	}
}

export function storeColors(colors: readonly string[]): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(colors));
	} catch {
		// Nothing to do: the colors just won't be there next time.
	}
}
