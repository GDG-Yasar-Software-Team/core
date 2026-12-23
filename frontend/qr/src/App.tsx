import { useMemo, useState } from "react";
import centerImage from "./assets/center_image.png?inline";
import CenterImageToggle from "./components/CenterImageToggle";
import ColorPicker from "./components/ColorPicker";
import DownloadButtons from "./components/DownloadButtons";
import PalettePicker from "./components/PalettePicker";
import QrPreview from "./components/QrPreview";
import UrlInput from "./components/UrlInput";
import { useDebouncedValue } from "./hooks/useDebouncedValue";
import { useSavedColors } from "./hooks/useSavedColors";
import { buildQrSvg } from "./qr/buildQrSvg";
import type { QrOptions } from "./qr/qrConfig";
import { getQrStatus, INPUT_DEBOUNCE_MS } from "./qr/qrStatus";

function App() {
	const [input, setInput] = useState("");
	const { colors, saveColor } = useSavedColors();
	const [background, setBackground] = useState(colors[0]);
	const [showCenterImage, setShowCenterImage] = useState(true);
	const { debounced, flush } = useDebouncedValue(input, INPUT_DEBOUNCE_MS);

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
	// `ready` with no SVG means the URL is too long for a QR code.
	const previewOptions = svg === null ? null : options;

	return (
		<main className="min-h-screen bg-white md:grid md:grid-cols-[minmax(20rem,28rem)_1fr]">
			<h1 className="sr-only">QR code generator</h1>
			<section
				aria-label="Settings"
				className="space-y-8 px-6 py-8 md:self-center md:px-10"
			>
				<UrlInput
					value={input}
					onChange={setInput}
					onPaste={(text) => {
						setInput(text);
						flush(text);
					}}
					invalid={status.kind === "invalid"}
				/>
				<fieldset className="space-y-4">
					<legend className="mb-2 text-sm font-medium text-gray-900">
						Background color
					</legend>
					<PalettePicker
						colors={colors}
						value={background}
						onChange={setBackground}
					/>
					<ColorPicker value={background} onChange={setBackground} />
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
				<QrPreview status={status} options={previewOptions} />
				<DownloadButtons svg={svg} onDownload={() => saveColor(background)} />
			</section>
		</main>
	);
}

export default App;
