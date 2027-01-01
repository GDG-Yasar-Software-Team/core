import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { type QrOptions, qrSvgProps } from "../qr/qrConfig";

interface QrPreviewProps {
	/** Null when there is no QR code to draw. */
	options: QrOptions | null;
	/** True while waiting for the user to stop typing. */
	pending: boolean;
}

// Same as max-w-md below (28rem). Only the preview, downloads use EXPORT_SIZE.
const PREVIEW_SIZE = 448;

function QrPreview({ options, pending }: QrPreviewProps) {
	// While typing, keep showing the last QR code (faded) instead of nothing.
	const [shown, setShown] = useState(options);
	if (!pending && options !== shown) setShown(options);

	return (
		<div className="relative flex aspect-square w-full max-w-md items-center justify-center">
			{shown === null ? (
				<p className="max-w-xs px-4 text-center text-base text-black">
					Enter a URL to generate a QR code
				</p>
			) : (
				<QRCodeSVG
					{...qrSvgProps(shown, PREVIEW_SIZE)}
					className={`h-auto w-full ${pending ? "opacity-40" : ""}`}
				/>
			)}
			{pending && (
				<div
					role="status"
					aria-label="Updating QR code"
					className="absolute h-8 w-8 animate-spin rounded-full border-4 border-black/20 border-t-black"
				/>
			)}
		</div>
	);
}

export default QrPreview;
