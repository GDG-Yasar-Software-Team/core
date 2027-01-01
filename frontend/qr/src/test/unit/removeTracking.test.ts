import { describe, expect, test } from "vitest";
import { removeTracking } from "../../qr/removeTracking";

const TRACKING = [
	"utm_source",
	"utm_medium",
	"utm_campaign",
	"utm_term",
	"utm_content",
	"utm_id",
	"fbclid",
	"gclid",
	"dclid",
	"gbraid",
	"wbraid",
	"msclkid",
	"ttclid",
	"igsh",
	"igshid",
	"mc_cid",
	"mc_eid",
];

// Every parameter in these links is needed or harmless, so nothing may change.
const UNCHANGED = [
	"https://x.com",
	"https://x.com/?",
	"https://x.com/#about",
	"https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s&list=PL123", // Do not open this one.
	"https://docs.google.com/forms/d/e/abc/viewform?usp=pp_url&entry.123=Ad+Soyad",
	"https://www.google.com/maps/@38.45,27.2,15z?entry=ttu",
	"https://wa.me/905551112233?text=Merhaba%20GDG%21",
	"https://x.com/?q=a%20b+c&flag&empty=&a=1&a=2",
	"https://x.com/?my_utm_source=1&gclid2=2&utm=3&next=fbclid",
	"https://x.com/login?next=https%3A%2F%2Fy.com%2F%3Futm_source%3Dig",
	"https://x.com/#/page?utm_source=ig",
];

describe("removeTracking", () => {
	test.each(TRACKING)("removes %s wherever it is", (name) => {
		const clean = "https://x.com/a?id=1&b=2#top";
		for (const url of [
			`https://x.com/a?${name}=z&id=1&b=2#top`,
			`https://x.com/a?id=1&${name}=z&b=2#top`,
			`https://x.com/a?id=1&b=2&${name}=z#top`,
			`https://x.com/a?id=1&b=2&${name}#top`,
			`https://x.com/a?id=1&b=2&${name.toUpperCase()}=z#top`,
		])
			expect(removeTracking(url)).toBe(clean);
		expect(removeTracking(`https://x.com/a?${name}=z`)).toBe("https://x.com/a");
	});

	test("removes all of them together", () => {
		const query = TRACKING.map((name) => `${name}=z`).join("&");
		expect(removeTracking(`https://x.com/a?${query}#top`)).toBe(
			"https://x.com/a#top",
		);
	});

	test.each(UNCHANGED)("does not change %s", (url) => {
		expect(removeTracking(url)).toBe(url);
	});
});
