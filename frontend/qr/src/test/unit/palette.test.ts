import { describe, expect, test } from "vitest";
import { PALETTE } from "../../qr/palette";

describe("PALETTE", () => {
	test("first color is the default background", () => {
		expect(PALETTE[0].hex).toBe("#FFFFFF");
	});

	test("every hex is uppercase #RRGGBB", () => {
		for (const color of PALETTE) {
			expect(color.hex).toMatch(/^#[0-9A-F]{6}$/);
		}
	});

	test("hexes are unique", () => {
		expect(new Set(PALETTE.map((c) => c.hex)).size).toBe(PALETTE.length);
	});
});
