import { useMemo, useState } from "react";
import centerImage from "./assets/center_image.png?inline";
import CenterImageToggle from "./components/CenterImageToggle";
import ColorPicker from "./components/ColorPicker";
import DownloadButtons from "./components/DownloadButtons";
import PalettePicker from "./components/PalettePicker";
import QrPreview from "./components/QrPreview";
import UrlInput from "./components/UrlInput";
import { useDebouncedValue } from "./hooks/useDebouncedValue";
import { buildQrSvg } from "./qr/buildQrSvg";
import { PALETTE } from "./qr/palette";
import type { QrOptions } from "./qr/qrConfig";
import { getQrStatus, INPUT_DEBOUNCE_MS } from "./qr/qrStatus";

function App() {
	const [input, setInput] = useState("");
	const [background, setBackground] = useState(PALETTE[0].hex);
	const [showCenterImage, setShowCenterImage] = useState(true);
	const [debounced, setDebounced] = useDebouncedValue(input, INPUT_DEBOUNCE_MS);

	const status = getQrStatus(input, debounced);
	const readyUrl = status.kind === "ready" ? status.url : null;

	const options = useMemo<QrOptions | null>(
		() =>
			readyUrl === null
				? null
				: {
						value: readyUrl,
						background,
						centerImageSrc: showCenterImage ? centerImage : null,
					},
		[readyUrl, background, showCenterImage],
	);
	const svg = useMemo(
		() => (options === null ? null : buildQrSvg(options)),
		[options],
	);

	let urlError: string | null = null;
	if (status.kind === "invalid")
		urlError = "Enter a valid web address, like gdgoncampusyu.com";
	else if (status.kind === "ready" && svg === null)
		urlError = "This URL is too long for a QR code";

	return (
		<main className="min-h-screen bg-white md:grid md:grid-cols-[minmax(20rem,28rem)_1fr]">
			<h1 className="sr-only">QR code generator</h1>
			<section
				aria-label="Settings"
				className="space-y-8 px-6 py-8 md:self-center md:px-10"
			>
				<UrlInput
					value={input}
					error={urlError}
					onChange={(text, pasted) => {
						setInput(text);
						if (pasted) setDebounced(text);
					}}
				/>
				<fieldset>
					<legend className="mb-2 text-sm font-medium text-gray-900">
						Background color
					</legend>
					<div className="space-y-4">
						<PalettePicker value={background} onChange={setBackground} />
						<ColorPicker value={background} onChange={setBackground} />
					</div>
				</fieldset>
				<CenterImageToggle
					checked={showCenterImage}
					onChange={setShowCenterImage}
				/>
			</section>
			<section
				aria-label="QR code"
				className="flex flex-col items-center justify-center gap-6 border-t border-gray-200 px-6 py-10 md:border-l md:border-t-0"
				style={{ backgroundColor: background }}
			>
				<QrPreview
					options={svg === null ? null : options}
					pending={status.kind === "pending"}
				/>
				<DownloadButtons svg={svg} />
			</section>
		</main>
	);
}

export default App;
