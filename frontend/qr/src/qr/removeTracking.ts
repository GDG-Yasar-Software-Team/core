// Parameters that ad and social sites add to links. The page opens the same without them.
const TRACKING_PARAM =
	/^(utm_[^=]*|fbclid|gclid|dclid|gbraid|wbraid|msclkid|ttclid|igsh|igshid|mc_cid|mc_eid)(=|$)/i;

/**
 * Removes tracking parameters, so the QR code gets simpler and easier to scan.
 * Works on the text because URLSearchParams would re-encode the parameters we keep.
 */
export function removeTracking(url: string): string {
	const [, page, query, hash] = url.match(/^([^?#]*)\??([^#]*)(.*)$/) ?? [];
	if (!query) return url;

	const kept = query.split("&").filter((param) => !TRACKING_PARAM.test(param));
	return page + (kept.length > 0 ? `?${kept.join("&")}` : "") + hash;
}
