import { describe, expect, test } from "vitest";
import { normalizeUrl } from "../../qr/normalizeUrl";

describe("normalizeUrl", () => {
	test("keeps http and https URLs, trimmed", () => {
		expect(normalizeUrl("https://gdgoncampusyu.com/events")).toBe(
			"https://gdgoncampusyu.com/events",
		);
		expect(normalizeUrl("  http://x.com/a?b=1 ")).toBe("http://x.com/a?b=1");
		expect(normalizeUrl("HTTPS://X.com")).toBe("HTTPS://X.com");
	});
	test("adds https:// when there is no scheme", () => {
		expect(normalizeUrl("gdgoncampusyu.com")).toBe("https://gdgoncampusyu.com");
		expect(normalizeUrl("www.x.com/path")).toBe("https://www.x.com/path");
		expect(normalizeUrl("gdgoncampusyu.com:8080/x")).toBe(
			"https://gdgoncampusyu.com:8080/x",
		);
		expect(normalizeUrl("192.168.1.10")).toBe("https://192.168.1.10");
	});
	test("rejects empty input", () => {
		expect(normalizeUrl("")).toBeNull();
		expect(normalizeUrl("   ")).toBeNull();
	});
	test("rejects text that is not a web address", () => {
		for (const t of [
			"hello",
			"gdg on campus",
			"https://exa mple.com",
			"localhost:3000",
			"https://",
			"x.",
		]) {
			expect(normalizeUrl(t)).toBeNull();
		}
	});
	test("rejects other schemes", () => {
		for (const t of [
			"javascript:alert(1)",
			"mailto:a@b.com",
			"ftp://x.com",
			"data:text/html,hi",
			"file:///etc/passwd",
		]) {
			expect(normalizeUrl(t)).toBeNull();
		}
	});
});
