import { describe, expect, test } from "vitest";
import { hexToHsv, hsvToHex } from "../../qr/hsv";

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
});
