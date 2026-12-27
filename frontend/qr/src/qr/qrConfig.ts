import type { QRCodeSVG } from "qrcode.react";
import type { ComponentProps } from "react";

type QRPropsSVG = ComponentProps<typeof QRCodeSVG>;

// These values come from issue #133 and its plan.

// Highest error correction: the code still scans with about 30% of it covered (by the logo).
const QR_LEVEL = "H";
const QR_FG_COLOR = "#000000";
// Empty border around the code, in modules (the small squares). 4 is the QR standard.
const QR_MARGIN = 4;
// Required size of the downloaded PNG, in pixels (1024 x 1024).
export const EXPORT_SIZE = 1024;
// Logo width compared to the QR width. A bigger logo hides more of the code.
const CENTER_IMAGE_RATIO = 0.25;
// Height / width of center_image.png in pixels, so the logo is not stretched.
const CENTER_IMAGE_ASPECT = 216 / 362;

export type QrOptions = {
	value: string;
	background: string;
	/** Data URI of the center image; null = image off. */
	centerImageSrc: string | null;
};

export function qrSvgProps(options: QrOptions, size: number): QRPropsSVG {
	const width = Math.round(size * CENTER_IMAGE_RATIO);
	return {
		value: options.value,
		size,
		level: QR_LEVEL,
		fgColor: QR_FG_COLOR,
		bgColor: options.background,
		marginSize: QR_MARGIN,
		imageSettings:
			options.centerImageSrc === null
				? undefined
				: {
						src: options.centerImageSrc,
						width,
						height: Math.round(width * CENTER_IMAGE_ASPECT),
						// Leaves out the modules behind the logo, so they do not show through.
						excavate: true,
					},
	};
}
