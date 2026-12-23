import { useState } from "react";
import { downloadBlob } from "../export/downloadBlob";
import { svgToPngBlob } from "../export/svgToPngBlob";
import { EXPORT_SIZE } from "../qr/qrConfig";

interface DownloadButtonsProps {
	svg: string | null;
	onDownload: () => void;
}

const BUTTON_CLASS =
	"flex-1 rounded-md bg-gray-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-30";

function DownloadButtons({ svg, onDownload }: DownloadButtonsProps) {
	const [error, setError] = useState<string | null>(null);

	const downloadSvg = () => {
		if (svg === null) return;
		setError(null);
		downloadBlob(
			new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
			"qr-code.svg",
		);
		onDownload();
	};

	const downloadPng = async () => {
		if (svg === null) return;
		setError(null);
		try {
			downloadBlob(await svgToPngBlob(svg, EXPORT_SIZE), "qr-code.png");
			onDownload();
		} catch {
			setError("Could not create the PNG. Try the SVG download instead.");
		}
	};

	return (
		<div className="w-full max-w-xs">
			<div className="flex gap-3">
				<button
					type="button"
					disabled={svg === null}
					onClick={downloadSvg}
					className={BUTTON_CLASS}
				>
					Download SVG
				</button>
				<button
					type="button"
					disabled={svg === null}
					onClick={downloadPng}
					className={BUTTON_CLASS}
				>
					Download PNG
				</button>
			</div>
			{error !== null && (
				<p role="alert" className="mt-2 text-sm text-black">
					{error}
				</p>
			)}
		</div>
	);
}

export default DownloadButtons;
