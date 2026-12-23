const HTTP_PREFIX = /^https?:\/\//i;
// A scheme that is not followed by a port number ("localhost:3000" is not a scheme).
const OTHER_SCHEME = /^[a-z][a-z0-9+.-]*:(?!\d)/i;
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

function hasValidHost(hostname: string): boolean {
	if (IPV4.test(hostname)) return true;
	const labels = hostname.split(".");
	return labels.length > 1 && labels[labels.length - 1] !== "";
}

/** Returns the exact string to encode in the QR code, or null for empty/invalid input. */
export function normalizeUrl(input: string): string | null {
	const text = input.trim();
	if (text === "" || /\s/.test(text)) return null;

	let candidate: string;
	if (HTTP_PREFIX.test(text)) {
		candidate = text;
	} else if (OTHER_SCHEME.test(text)) {
		return null;
	} else {
		candidate = `https://${text}`;
	}

	let url: URL;
	try {
		url = new URL(candidate);
	} catch {
		return null;
	}
	if (url.protocol !== "http:" && url.protocol !== "https:") return null;
	if (!hasValidHost(url.hostname)) return null;
	return candidate;
}
