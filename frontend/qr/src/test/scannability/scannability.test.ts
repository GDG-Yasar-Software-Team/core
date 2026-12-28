import { describe, expect, test } from "vitest";
import { pointToHex } from "../../qr/colorArea";
import { contrastWithBlack } from "../../qr/contrast";
import { PALETTE } from "../../qr/palette";
import { COLORS, PRESETS } from "./config";
import { generateTestQrImage } from "./generateTestQrImage";
import { loadReaders } from "./readers";

type Color = { name: string; hex: string };

const readers = await loadReaders();

/**
 * Tries the color in every preset with every reader, and returns the ones that fail. Any wrong
 * text stops the test: a code that opens the wrong page is worse than one that does not scan.
 */
async function findFailures(hex: string): Promise<string[]> {
	const failures: string[] = [];
	for (const preset of PRESETS) {
		const image = generateTestQrImage(hex, preset);
		for (const reader of readers) {
			const text = await reader.read(image);
			const place = `${reader.name} in ${preset.name}`;
			if (!text) failures.push(place);
			else expect(text, place).toBe(preset.link);
		}
	}
	return failures;
}

// The darkest colors the picker offers: gray, and a strong and a pale version of the others.
const DARKEST: Color[] = COLORS.flatMap(({ name, hue: h }) =>
	name === "gray"
		? [{ name, hex: pointToHex({ h, x: 0, y: 1 }) }]
		: [
				{ name, hex: pointToHex({ h, x: 1, y: 1 }) },
				{ name: `pale ${name}`, hex: pointToHex({ h, x: 0.5, y: 1 }) },
			],
);

const CASES = [...PALETTE, ...DARKEST].map(
	({ name, hex }) => [name, hex, contrastWithBlack(hex).toFixed(1)] as const,
);

describe("scannability", () => {
	// If a color fails, raise MIN_CONTRAST so the picker no longer offers it.
	test.each(CASES)(
		"%s %s scans (contrast %s)",
		async (_name, hex) => {
			expect(await findFailures(hex)).toEqual([]);
		},
		30_000,
	);
});
