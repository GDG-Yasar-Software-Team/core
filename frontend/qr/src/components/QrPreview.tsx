import { QRCodeSVG } from "qrcode.react";
import { type ReactNode, useState } from "react";
import { type QrOptions, qrSvgProps } from "../qr/qrConfig";
import type { QrStatus } from "../qr/qrStatus";

interface QrPreviewProps {
	status: QrStatus;
	/** Null when there is nothing to draw; with a `ready` status this means the URL is too long. */
	options: QrOptions | null;
}

const PREVIEW_SIZE = 448;

const MESSAGE_CLASS = "max-w-xs px-4 text-center text-base text-black";

function renderQr(options: QrOptions): ReactNode {
	return (
		<QRCodeSVG
			{...qrSvgProps(options, PREVIEW_SIZE)}
			className="h-auto w-full"
		/>
	);
}

function renderMessage(text: string): ReactNode {
	return <p className={MESSAGE_CLASS}>{text}</p>;
}

function QrPreview({ status, options }: QrPreviewProps) {
	// Keep the last drawn QR so it stays visible under the spinner while typing.
	const [lastOptions, setLastOptions] = useState<QrOptions | null>(null);
	if (status.kind === "ready" && options !== null && options !== lastOptions) {
		setLastOptions(options);
	}
	if (status.kind === "empty" && lastOptions !== null) {
		setLastOptions(null);
	}

	let content: ReactNode;
	if (status.kind === "ready" && options !== null) {
		content = renderQr(options);
	} else if (status.kind === "ready") {
		content = renderMessage("This URL is too long for a QR code");
	} else if (status.kind === "invalid") {
		content = renderMessage(
			"Enter a valid web address, like gdgoncampusyu.com",
		);
	} else if (status.kind === "pending") {
		content = (
			<>
				{lastOptions !== null ? (
					<div className="w-full opacity-40">{renderQr(lastOptions)}</div>
				) : (
					renderMessage("Enter a URL to generate a QR code")
				)}
				<div
					role="status"
					aria-label="Updating QR code"
					className="absolute h-8 w-8 animate-spin rounded-full border-4 border-black/20 border-t-black"
				/>
			</>
		);
	} else {
		content = renderMessage("Enter a URL to generate a QR code");
	}

	return (
		<div className="relative flex aspect-square w-full max-w-md items-center justify-center">
			{content}
		</div>
	);
}

export default QrPreview;
