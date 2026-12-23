import { describe, expect, test } from "bun:test";
import { PALETTE } from "./palette";
import { addColor, parseColors } from "./savedColors";

const PRESETS = PALETTE.map((color) => color.hex);

describe("addColor", () => {
	test("a new color goes first and pushes the last one out", () => {
		expect(addColor(PRESETS, "#706ADE")).toEqual([
			"#706ADE",
			...PRESETS.slice(0, -1),
		]);
	});

	test("a color already in the list moves to the front", () => {
		const colors = addColor(PRESETS, PRESETS[3]);
		expect(colors[0]).toBe(PRESETS[3]);
		expect([...colors].sort()).toEqual([...PRESETS].sort());
	});
});

describe("parseColors", () => {
	test("reads back a stored list", () => {
		const colors = addColor(PRESETS, "#706ADE");
		expect(parseColors(JSON.stringify(colors))).toEqual(colors);
	});

	test("falls back to the presets when the list is missing or broken", () => {
		const tooDark = ["#000000", ...PRESETS.slice(1)];
		const duplicate = [PRESETS[1], ...PRESETS.slice(1)];
		for (const bad of [tooDark, duplicate, [], {}, null, [1, 2]])
			expect(parseColors(JSON.stringify(bad))).toEqual(PRESETS);
		expect(parseColors("not json")).toEqual(PRESETS);
		expect(parseColors(null)).toEqual(PRESETS);
	});
});
