import { QRCodeSVG } from "qrcode.react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EXPORT_SIZE, type QrOptions, qrSvgProps } from "./qrConfig";

/** Returns the export SVG (1024 x 1024), or null if the data does not fit in a QR code. */
export function buildQrSvg(options: QrOptions): string | null {
	try {
		// A downloaded SVG file does not open without the xmlns attribute, so add it.
		return renderToStaticMarkup(
			createElement(QRCodeSVG, qrSvgProps(options, EXPORT_SIZE)),
		).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
	} catch {
		return null;
	}
}
