import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFormDetails } from "../hooks/useFormDetails";
import type { FormResponse } from "../types";
import FormSubmissionPage from "./FormSubmissionPage";

vi.mock("../hooks/useFormDetails", () => ({ useFormDetails: vi.fn() }));

const form: FormResponse = {
	id: "example",
	title: "Example form",
	questions: [
		{
			field_id: "answer",
			field_type: "text",
			label: "Your answer",
			required: false,
		},
	],
	is_active: true,
	created_at: "2027-01-01T00:00:00Z",
	view_count: 0,
	submission_count: 0,
};

function renderForm(overrides: Partial<FormResponse> = {}): string {
	vi.mocked(useFormDetails).mockReturnValue({
		form: { ...form, ...overrides },
		isLoading: false,
		error: null,
	});
	return renderToStaticMarkup(
		<MemoryRouter>
			<FormSubmissionPage />
		</MemoryRouter>,
	);
}

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(new Date("2027-01-10T12:00:00Z"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.clearAllMocks();
});

describe("public form availability rendering", () => {
	it.each<[Partial<FormResponse>, string]>([
		[{ is_active: false }, "Bu form şu anda yanıt kabul etmiyor."],
		[{ start_date: "2027-01-11T00:00:00Z" }, "Bu form henüz başlamadı."],
		[{ deadline: "2027-01-09T00:00:00Z" }, "Başvuru süresi sona erdi."],
	])("hides all inputs and submit controls for %j", (overrides, message) => {
		const html = renderForm(overrides);
		expect(html).toContain(message);
		expect(html).not.toContain("<form");
		expect(html).not.toContain("<input");
		expect(html).not.toContain('type="submit"');
	});

	it("keeps forms without dates interactive", () => {
		const html = renderForm();
		expect(html).toContain("<form");
		expect(html).toContain('name="answer"');
		expect(html).toContain('type="submit"');
	});

	it("keeps forms within their active window interactive", () => {
		const html = renderForm({
			start_date: "2027-01-10T11:00:00Z",
			deadline: "2027-01-10T13:00:00Z",
		});
		expect(html).toContain("<form");
		expect(html).toContain('type="submit"');
	});

	it("does not build field validation for an unavailable form", () => {
		const html = renderForm({
			is_active: false,
			questions: [{ ...form.questions[0], validation: { pattern: "[" } }],
		});
		expect(html).toContain("Bu form şu anda yanıt kabul etmiyor.");
		expect(html).not.toContain("<form");
	});
});
