import { describe, expect, test } from "bun:test";
import { isAllowedBackground } from "./contrast";
import { areaToHsv, hexToHsv, hsvToArea, hsvToHex } from "./hsv";

describe("hsv", () => {
	test("converts known colors", () => {
		expect(hsvToHex({ h: 0, s: 1, v: 1 })).toBe("#FF0000");
		expect(hsvToHex({ h: 120, s: 1, v: 1 })).toBe("#00FF00");
		expect(hsvToHex({ h: 240, s: 1, v: 1 })).toBe("#0000FF");
		expect(hsvToHex({ h: 360, s: 1, v: 1 })).toBe("#FF0000");
		expect(hsvToHex({ h: 200, s: 0, v: 1 })).toBe("#FFFFFF");
	});

	test("hex survives a round trip", () => {
		for (const hex of ["#000000", "#FFFFFF", "#E8F0FE", "#BC86C9", "#2C875E"])
			expect(hsvToHex(hexToHsv(hex))).toBe(hex);
	});

	test("every spot in the area is an allowed color, for every hue", () => {
		for (let h = 0; h <= 360; h += 5)
			for (let x = 0; x <= 1; x += 0.1)
				for (let y = 0; y <= 1; y += 0.1)
					expect(isAllowedBackground(hsvToHex(areaToHsv({ h, x, y })))).toBe(
						true,
					);
	});

	test("the area starts at white and ends right at the contrast limit", () => {
		expect(hsvToHex(areaToHsv({ h: 180, x: 0, y: 0 }))).toBe("#FFFFFF");
		const { h, s, v } = areaToHsv({ h: 180, x: 0.5, y: 1 });
		expect(isAllowedBackground(hsvToHex({ h, s, v: v - 0.01 }))).toBe(false);
	});

	test("an allowed color survives a trip to the area and back", () => {
		for (const hex of ["#FFFFFF", "#E8F0FE", "#BC86C9", "#2C875E", "#FF0000"])
			expect(hsvToHex(areaToHsv(hsvToArea(hexToHsv(hex))))).toBe(hex);
	});
});
