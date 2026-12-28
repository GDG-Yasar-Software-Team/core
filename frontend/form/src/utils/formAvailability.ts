export type FormAvailability =
	| "open"
	| "form_not_active"
	| "form_not_started"
	| "form_deadline_passed";

interface AvailabilityForm {
	is_active: boolean;
	start_date?: string | null;
	deadline?: string | null;
}

function parseApiDate(value: string): number {
	// The backend treats timezone-naive MongoDB datetimes as UTC.
	const withTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)
		? value
		: `${value}Z`;
	return Date.parse(withTimezone);
}

/** Mirror backend availability order and inclusive date boundaries. */
export function getFormAvailability(
	form: AvailabilityForm,
	now: number = Date.now(),
): FormAvailability {
	if (!form.is_active) return "form_not_active";
	if (form.start_date && parseApiDate(form.start_date) > now) {
		return "form_not_started";
	}
	if (form.deadline && parseApiDate(form.deadline) < now) {
		return "form_deadline_passed";
	}
	return "open";
}
