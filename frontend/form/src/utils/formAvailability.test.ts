import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "./apiClientError";
import { getFormAvailability } from "./formAvailability";
import {
	messageForFormAvailability,
	messageForPublicFormSubmitError,
} from "./publicFormMessages";

const now = Date.parse("2027-01-10T12:00:00Z");

afterEach(() => vi.useRealTimers());

describe("form availability", () => {
	it("blocks inactive forms before checking dates", () => {
		expect(
			getFormAvailability(
				{
					is_active: false,
					start_date: "2027-02-01T00:00:00Z",
					deadline: "2027-01-01T00:00:00Z",
				},
				now,
			),
		).toBe("form_not_active");
	});
	it("blocks a future start", () => {
		expect(
			getFormAvailability(
				{ is_active: true, start_date: "2027-01-10T12:00:00.001Z" },
				now,
			),
		).toBe("form_not_started");
	});
	it("blocks an elapsed deadline", () => {
		expect(
			getFormAvailability(
				{ is_active: true, deadline: "2027-01-10T11:59:59.999Z" },
				now,
			),
		).toBe("form_deadline_passed");
	});
	it("opens at the exact start and deadline boundaries", () => {
		expect(
			getFormAvailability(
				{
					is_active: true,
					start_date: "2027-01-10T12:00:00Z",
					deadline: "2027-01-10T12:00:00Z",
				},
				now,
			),
		).toBe("open");
	});
	it("opens inside the active window", () => {
		expect(
			getFormAvailability(
				{
					is_active: true,
					start_date: "2027-01-10T11:00:00Z",
					deadline: "2027-01-10T13:00:00Z",
				},
				now,
			),
		).toBe("open");
	});
	it("allows missing dates", () => {
		expect(getFormAvailability({ is_active: true }, now)).toBe("open");
	});
	it("allows null dates returned by the API", () => {
		expect(
			getFormAvailability(
				{ is_active: true, start_date: null, deadline: null },
				now,
			),
		).toBe("open");
	});
	it("compares timezone offsets by their absolute instant", () => {
		expect(
			getFormAvailability(
				{
					is_active: true,
					start_date: "2027-01-10T15:00:00+03:00",
					deadline: "2027-01-10T07:00:00-05:00",
				},
				now,
			),
		).toBe("open");
		expect(
			getFormAvailability(
				{ is_active: true, start_date: "2027-01-10T15:01:00+03:00" },
				now,
			),
		).toBe("form_not_started");
		expect(
			getFormAvailability(
				{ is_active: true, deadline: "2027-01-10T06:59:00-05:00" },
				now,
			),
		).toBe("form_deadline_passed");
	});
	it("treats naive API datetimes as UTC like the backend", () => {
		expect(
			getFormAvailability(
				{ is_active: true, start_date: "2027-01-10T12:00:00" },
				now,
			),
		).toBe("open");
		expect(
			getFormAvailability(
				{ is_active: true, start_date: "2027-01-10T12:00:01" },
				now,
			),
		).toBe("form_not_started");
	});
	it("uses the current clock when now is omitted", () => {
		vi.useFakeTimers();
		vi.setSystemTime(now);
		expect(
			getFormAvailability({
				is_active: true,
				deadline: "2027-01-10T11:00:00Z",
			}),
		).toBe("form_deadline_passed");
	});
	it.each([
		"form_not_active",
		"form_not_started",
		"form_deadline_passed",
	] as const)("reuses existing Turkish submit copy for %s", (state) => {
		expect(messageForFormAvailability(state)).toBe(
			messageForPublicFormSubmitError(new ApiClientError(400, { code: state })),
		);
	});
});
