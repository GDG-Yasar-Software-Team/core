import { normalizeUrl } from "./normalizeUrl";

export const INPUT_DEBOUNCE_MS = 300;

export type QrStatus =
	| { kind: "empty" }
	| { kind: "pending" }
	| { kind: "invalid" }
	| { kind: "ready"; url: string };

/**
 * `input` is what is in the field, `settledInput` the debounced value.
 */
export function getQrStatus(input: string, settledInput: string): QrStatus {
	if (input.trim() === "") return { kind: "empty" };
	if (input !== settledInput) return { kind: "pending" };
	const url = normalizeUrl(settledInput);
	return url === null ? { kind: "invalid" } : { kind: "ready", url };
}
