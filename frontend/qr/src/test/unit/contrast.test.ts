import { describe, expect, test } from "vitest";
import { contrastWithBlack, isAllowedBackground } from "../../qr/contrast";
import { PALETTE } from "../../qr/palette";

describe("contrastWithBlack", () => {
	test("white is 21 and black is 1", () => {
		expect(contrastWithBlack("#FFFFFF")).toBeCloseTo(21, 9);
		expect(contrastWithBlack("#000000")).toBeCloseTo(1, 9);
	});
});

describe("isAllowedBackground", () => {
	test("allows every palette color", () => {
		for (const { hex } of PALETTE) expect(isAllowedBackground(hex)).toBe(true);
	});

	test("cuts gray off at 5.5:1", () => {
		expect(isAllowedBackground("#838383")).toBe(true);
		expect(isAllowedBackground("#818181")).toBe(false);
	});

	test("rejects dark colors, pure blue and pure red", () => {
		for (const hex of ["#000000", "#003D3D", "#3D3D3D", "#0000FF", "#FF0000"])
			expect(isAllowedBackground(hex)).toBe(false);
	});

	test("accepts lowercase and rejects malformed hex", () => {
		expect(isAllowedBackground("#ffffff")).toBe(true);
		for (const bad of ["", "fff", "#FFF", "#GGGGGG", "#FFFFFFF", " #FFFFFF"])
			expect(isAllowedBackground(bad)).toBe(false);
	});
});
