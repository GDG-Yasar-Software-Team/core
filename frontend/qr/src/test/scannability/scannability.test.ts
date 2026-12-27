import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, test } from "vitest";
import { buildQrSvg } from "../../qr/buildQrSvg";
import { PALETTE } from "../../qr/palette";
import { closeReaders, getReaders } from "./readers";
import { renderTweaked, TWEAKS } from "./render";

// The download size, and a small one like a code on a poster seen from far away.
const SIZES = [1024, 300];
const MATRIX_URL = "https://www.gdgoncampusyu.com/events";
// 200 characters. Longer links make a denser code, and from about 300 not every reader can read it.
const LONG_URL = `${MATRIX_URL}?id=${"a1B2c3D4e5".repeat(20)}`.slice(0, 200);
const CHECK_URL = "https://www.gdgoncampusyu.com/";
const CENTER_IMAGE = `data:image/png;base64,${readFileSync(
	join(import.meta.dirname, "../../assets/center_image.png"),
).toString("base64")}`;

const CLEAN = TWEAKS[0];

afterAll(closeReaders);

describe("reader self-check", () => {
	test("every reader decodes a clean white QR and returns null on a blank image", async () => {
		const svg = buildQrSvg({
			value: CHECK_URL,
			background: "#FFFFFF",
			centerImageSrc: null,
		});
		expect(svg).not.toBeNull();
		const qr = renderTweaked(svg as string, "#FFFFFF", CLEAN, 1024);
		const blank = {
			data: new Uint8ClampedArray(1024 * 1024 * 4).fill(255),
			width: 1024,
			height: 1024,
		};
		const readers = await getReaders();
		expect(readers.map((r) => r.name)).toHaveLength(5);
		const problems: string[] = [];
		for (const reader of readers) {
			const decoded = await reader.decode(qr);
			if (decoded !== CHECK_URL)
				problems.push(`${reader.name}: expected URL, got ${decoded}`);
			const empty = await reader.decode(blank);
			if (empty !== null)
				problems.push(`${reader.name}: blank image gave ${empty}`);
		}
		expect(problems).toEqual([]);
	});

	test("the center image is actually drawn when it is on", () => {
		const bg = "#FFFFFF";
		const on = buildQrSvg({
			value: CHECK_URL,
			background: bg,
			centerImageSrc: CENTER_IMAGE,
		}) as string;
		const off = buildQrSvg({
			value: CHECK_URL,
			background: bg,
			centerImageSrc: null,
		}) as string;
		// The QR is the same except for the image, so any pixel difference in the
		// centre box comes from the image being drawn (and the excavated modules).
		const imgOn = renderTweaked(on, bg, CLEAN, 1024);
		const imgOff = renderTweaked(off, bg, CLEAN, 1024);
		let differing = 0;
		let nonBackground = 0;
		const middle = Math.round(imgOn.width / 2);
		for (let y = middle - 52; y < middle + 52; y++) {
			for (let x = middle - 52; x < middle + 52; x++) {
				const i = (y * imgOn.width + x) * 4;
				if (
					imgOn.data[i] !== imgOff.data[i] ||
					imgOn.data[i + 1] !== imgOff.data[i + 1] ||
					imgOn.data[i + 2] !== imgOff.data[i + 2]
				)
					differing++;
				if (
					imgOn.data[i] !== 255 ||
					imgOn.data[i + 1] !== 255 ||
					imgOn.data[i + 2] !== 255
				)
					nonBackground++;
			}
		}
		expect(differing).toBeGreaterThan(500);
		expect(nonBackground).toBeGreaterThan(500);
	});
});

/** Scans the code with every tweak, size and reader. Returns the combinations that failed. */
async function findFailures(
	url: string,
	background: string,
	withImage: boolean,
	sizes: number[],
): Promise<string[]> {
	const svg = buildQrSvg({
		value: url,
		background,
		centerImageSrc: withImage ? CENTER_IMAGE : null,
	});
	expect(svg).not.toBeNull();
	const readers = await getReaders();
	const failures: string[] = [];
	for (const tweak of TWEAKS) {
		for (const size of sizes) {
			const image = renderTweaked(svg as string, background, tweak, size);
			for (const reader of readers) {
				const decoded = await reader.decode(image);
				if (decoded !== url)
					failures.push(
						`${tweak.name} | ${size}px | ${reader.name} -> ${decoded === null ? "no decode" : `wrong text: ${decoded}`}`,
					);
			}
		}
	}
	return failures;
}

describe("palette scannability matrix", () => {
	for (const { name, hex } of PALETTE) {
		for (const withImage of [true, false]) {
			test(`${name} ${hex}, center image ${withImage ? "on" : "off"}`, async () => {
				expect(await findFailures(MATRIX_URL, hex, withImage, SIZES)).toEqual(
					[],
				);
			});
		}
	}
});

// Only at the download size: at 300 px, the modules of a long link are too small to survive blur.
describe("long link", () => {
	for (const withImage of [true, false]) {
		test(`200 characters, center image ${withImage ? "on" : "off"}`, async () => {
			expect(
				await findFailures(LONG_URL, "#FFFFFF", withImage, [1024]),
			).toEqual([]);
		});
	}
});
