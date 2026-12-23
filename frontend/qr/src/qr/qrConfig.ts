import type { QRCodeSVG } from "qrcode.react";
import type { ComponentProps } from "react";

export type QRPropsSVG = ComponentProps<typeof QRCodeSVG>;

export const QR_LEVEL = "H";
export const QR_FG_COLOR = "#000000";
export const QR_MARGIN = 4;
export const EXPORT_SIZE = 1024;
export const CENTER_IMAGE_RATIO = 0.25;
export const CENTER_IMAGE_ASPECT = 216 / 362;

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
						excavate: true,
					},
	};
}
