const HTTP_PREFIX = /^https?:\/\//i;
// Matches "mailto:" or "ftp:", but not a port number like "example.com:8080".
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
		// People often type "gdgoncampusyu.com", so add the missing https:// instead of rejecting it.
		candidate = `https://${text}`;
	}

	let url: URL;
	try {
		url = new URL(candidate);
	} catch {
		return null;
	}
	if (!hasValidHost(url.hostname)) return null;
	return candidate;
}
