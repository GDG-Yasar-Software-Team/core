import { describe, expect, test } from "vitest";
import { hexToPoint, pointToHex } from "../../qr/colorArea";
import { isAllowedBackground } from "../../qr/contrast";
import { hexToHsv, hsvToHex } from "../../qr/hsv";

describe("colorArea", () => {
	test("the darkest colors are still allowed, for every hue", () => {
		for (let h = 0; h < 360; h += 30)
			for (const x of [0, 0.5, 1])
				expect(isAllowedBackground(pointToHex({ h, x, y: 1 }))).toBe(true);
	});

	test("the area starts at white and ends right at the contrast limit", () => {
		expect(pointToHex({ h: 180, x: 0, y: 0 })).toBe("#FFFFFF");
		const { h, s, v } = hexToHsv(pointToHex({ h: 180, x: 0.5, y: 1 }));
		expect(isAllowedBackground(hsvToHex({ h, s, v: v - 0.01 }))).toBe(false);
	});

	test("an allowed color survives a trip to the area and back", () => {
		for (const hex of ["#FFFFFF", "#E8F0FE", "#BC86C9", "#35A371", "#FF3333"])
			expect(pointToHex(hexToPoint(hex))).toBe(hex);
	});
});
