import { normalizeUrl } from "./normalizeUrl";

// How long to wait after the last key press before making the QR code. Pasting skips the wait.
export const INPUT_DEBOUNCE_MS = 300;

type QrStatus =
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
