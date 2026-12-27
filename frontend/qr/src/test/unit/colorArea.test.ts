import { describe, expect, test } from "vitest";
import { hexToPoint, pointToHex } from "../../qr/colorArea";
import { isAllowedBackground } from "../../qr/contrast";
import { hexToHsv, hsvToHex } from "../../qr/hsv";

describe("colorArea", () => {
	test("every spot in the area is an allowed color, for every hue", () => {
		for (let h = 0; h <= 360; h += 5)
			for (let x = 0; x <= 1; x += 0.1)
				for (let y = 0; y <= 1; y += 0.1)
					expect(isAllowedBackground(pointToHex({ h, x, y }))).toBe(true);
	});

	test("the area starts at white and ends right at the contrast limit", () => {
		expect(pointToHex({ h: 180, x: 0, y: 0 })).toBe("#FFFFFF");
		const { h, s, v } = hexToHsv(pointToHex({ h: 180, x: 0.5, y: 1 }));
		expect(isAllowedBackground(hsvToHex({ h, s, v: v - 0.01 }))).toBe(false);
	});

	test("an allowed color survives a trip to the area and back", () => {
		for (const hex of ["#FFFFFF", "#E8F0FE", "#BC86C9", "#2C875E", "#FF0000"])
			expect(pointToHex(hexToPoint(hex))).toBe(hex);
	});
});
