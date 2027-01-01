import { describe, expect, test } from "vitest";
import { getQrStatus } from "../../qr/qrStatus";

describe("getQrStatus", () => {
	test("empty input is empty", () => {
		expect(getQrStatus("", "")).toEqual({ kind: "empty" });
	});

	test("cleared field shows no stale QR", () => {
		expect(getQrStatus("  ", "x.com")).toEqual({ kind: "empty" });
	});

	test("input differing from settled value is pending", () => {
		expect(getQrStatus("x.com", "x.co")).toEqual({ kind: "pending" });
	});

	test("settled valid input is ready", () => {
		expect(getQrStatus("x.com", "x.com")).toEqual({
			kind: "ready",
			url: "https://x.com",
		});
	});

	test("ready url has no tracking parameters", () => {
		const input = "x.com/?id=1&utm_source=ig";
		expect(getQrStatus(input, input)).toEqual({
			kind: "ready",
			url: "https://x.com/?id=1",
		});
	});

	test("settled invalid input is invalid", () => {
		expect(getQrStatus("hello", "hello")).toEqual({ kind: "invalid" });
	});
});
