import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { buildQrSvg } from "../../qr/buildQrSvg";
import { PALETTE } from "../../qr/palette";
import { qrSvgProps } from "../../qr/qrConfig";

const IMAGE = `data:image/png;base64,${readFileSync(new URL("../../assets/center_image.png", import.meta.url)).toString("base64")}`;
const URL_A = "https://www.gdgoncampusyu.com/";

function options(
	value = URL_A,
	background = "#FFFFFF",
	centerImageSrc: string | null = IMAGE,
) {
	return { value, background, centerImageSrc };
}

describe("buildQrSvg", () => {
	test("root has 1024 size and xmlns", () => {
		const svg = buildQrSvg(options());
		expect(svg).not.toBeNull();
		const root = (svg as string).slice(0, (svg as string).indexOf(">"));
		expect(root).toContain('width="1024"');
		expect(root).toContain('height="1024"');
		expect(root).toContain('xmlns="http://www.w3.org/2000/svg"');
	});

	test("uses black foreground and each palette background", () => {
		for (const { hex } of PALETTE) {
			const svg = buildQrSvg(options(URL_A, hex)) as string;
			expect(svg).toContain('fill="#000000"');
			expect(svg).toContain(`fill="${hex}"`);
		}
	});

	test("embeds the center image when given", () => {
		const svg = buildQrSvg(options()) as string;
		expect(svg).toContain('href="data:image/png;base64,');
		// qrcode.react scales the image into viewBox units (modules), so 25% of the
		// QR size shows up as 25% of the viewBox width, not as width="256".
		const viewBox = Number(/viewBox="0 0 (\d+) /.exec(svg)?.[1]);
		const imageWidth = Number(/<image[^>]*\swidth="([\d.]+)"/.exec(svg)?.[1]);
		expect(imageWidth / viewBox).toBeCloseTo(0.25, 2);
	});

	test("image settings are 256 px wide at 1024 with excavate", () => {
		const image = qrSvgProps(options(), 1024).imageSettings;
		expect(image?.width).toBe(256);
		expect(image?.height).toBe(Math.round(256 * (216 / 362)));
		expect(image?.excavate).toBe(true);
	});

	test("has no image when off", () => {
		expect(buildQrSvg(options(URL_A, "#FFFFFF", null))).not.toContain("<image");
	});

	test("different value gives different svg", () => {
		expect(buildQrSvg(options(URL_A))).not.toBe(
			buildQrSvg(options("https://www.gdgoncampusyu.com/events")),
		);
	});

	test("too long data returns null", () => {
		expect(
			buildQrSvg(options(`https://x.com/?q=${"a".repeat(3000)}`)),
		).toBeNull();
	});
});
