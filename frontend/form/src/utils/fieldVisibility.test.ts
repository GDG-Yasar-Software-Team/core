import { describe, expect, it } from "vitest";
import type { FormFieldSchema } from "../types";
import { buildFormSchema } from "./buildFormSchema";
import { isQuestionVisible } from "./fieldVisibility";

const team: FormFieldSchema = {
	field_id: "team",
	field_type: "text",
	label: "Team",
	required: true,
};

const details: FormFieldSchema = {
	field_id: "details",
	field_type: "text",
	label: "Details",
	required: true,
	condition: { depends_on: "team", values: ["IT"] },
};

describe("conditional field visibility", () => {
	it.each<[string, string | string[], boolean]>([
		["IT", "IT", true],
		["IT", "it", true],
		["IT", " it ", true],
		["IT", "ıt", false],
		["IT", "İT", false],
		["IT", "HR", false],
		["IT", ["HR", "it"], true],
		["İ", "i", false],
		["İ", "i\u0307", true],
		["Straße", "STRASSE", true],
	])("condition %s with answer %j gives %s", (expected, answer, visible) => {
		const condition = { depends_on: "team", values: [expected] };
		expect(isQuestionVisible({ ...details, condition }, { team: answer })).toBe(
			visible,
		);
	});

	it("requires details for it and accepts the completed form", () => {
		const schema = buildFormSchema([team, details]);
		const result = schema.safeParse({ team: "it" });
		expect(result.error?.issues[0].path).toEqual(["details"]);
		expect(schema.safeParse({ team: "it", details: "Support" }).success).toBe(
			true,
		);
		expect(schema.safeParse({ team: "HR" }).success).toBe(true);
	});
});
