import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { FormFieldSchema } from "../src/types";
import { buildFormSchema } from "../src/utils/buildFormSchema";
import { isValidRegexPattern } from "../src/utils/regexPattern";

describe("regex pattern syntax", () => {
	for (const pattern of ["", "^[A-Z]+$", "\\[", "^\\d{3}$"]) {
		it(`accepts ${JSON.stringify(pattern)}`, () => {
			assert.equal(isValidRegexPattern(pattern), true);
		});
	}

	for (const pattern of ["[", "(", "*", "\\", "[z-a]"]) {
		it(`rejects ${JSON.stringify(pattern)} without throwing`, () => {
			assert.equal(isValidRegexPattern(pattern), false);
		});
	}
});

const field: FormFieldSchema = {
	field_id: "name",
	field_type: "text",
	label: "Name",
	required: true,
	validation: { pattern: "^[A-Z]+$" },
};

describe("form schema regex validation", () => {
	it("keeps valid pattern constraints", () => {
		const schema = buildFormSchema([field]);
		assert.equal(schema.safeParse({ name: "ALICE" }).success, true);
		assert.equal(schema.safeParse({ name: "Alice" }).success, false);
	});

	it("builds safely for a malformed stored pattern and blocks submission", () => {
		const schema = buildFormSchema([
			{ ...field, validation: { pattern: "[" } },
		]);
		const result = schema.safeParse({ name: "Alice" });
		assert.equal(result.success, false);
		if (!result.success) {
			assert.ok(
				result.error.issues.some(
					(issue) =>
						issue.path[0] === "name" &&
						issue.message.includes("Geçersiz regex"),
				),
			);
		}
	});

	it("does not block submission for a hidden malformed field", () => {
		const schema = buildFormSchema([
			{ ...field, field_id: "show", validation: undefined },
			{
				...field,
				validation: { pattern: "[" },
				condition: { depends_on: "show", values: ["yes"] },
			},
		]);
		assert.equal(schema.safeParse({ show: "no" }).success, true);
		assert.equal(
			schema.safeParse({ show: "yes", name: "Alice" }).success,
			false,
		);
	});

	it("allows empty optional fields with a valid pattern", () => {
		const schema = buildFormSchema([{ ...field, required: false }]);
		assert.equal(schema.safeParse({ name: "" }).success, true);
		assert.equal(schema.safeParse({}).success, true);
	});

	it("keeps required-field validation when no pattern is set", () => {
		const schema = buildFormSchema([{ ...field, validation: undefined }]);
		assert.equal(schema.safeParse({ name: "Alice" }).success, true);
		assert.equal(schema.safeParse({ name: "" }).success, false);
	});
});
