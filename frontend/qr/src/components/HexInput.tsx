import { useState } from "react";
import { isAllowedBackground } from "../qr/contrast";

interface HexInputProps {
	value: string;
	onChange: (hex: string) => void;
}

/** Accepts the hex with or without the leading #. */
const toHex = (text: string) =>
	`#${text.trim().replace(/^#/, "")}`.toUpperCase();

/** The hex field at the bottom of the ColorPicker. Shows "Too dark to scan" for blocked colors. */
function HexInput({ value, onChange }: HexInputProps) {
	// What is being typed, which may not be a usable color yet. Null when not typing.
	const [draft, setDraft] = useState<string | null>(null);

	const handleChange = (text: string) => {
		setDraft(text);
		const hex = toHex(text);
		if (isAllowedBackground(hex)) onChange(hex);
	};

	const hex = toHex(draft ?? value);
	const tooDark = /^#[0-9A-F]{6}$/.test(hex) && !isAllowedBackground(hex);

	return (
		<div className="flex items-center gap-3 text-sm">
			<label htmlFor="hex-input" className="text-gray-600">
				Hex
			</label>
			<input
				id="hex-input"
				type="text"
				autoComplete="off"
				spellCheck={false}
				maxLength={7}
				value={draft ?? value}
				onChange={(event) => handleChange(event.target.value)}
				onBlur={() => setDraft(null)}
				aria-invalid={tooDark}
				aria-describedby={tooDark ? "hex-error" : undefined}
				className="w-28 rounded-md border border-gray-300 px-3 py-2 font-mono text-gray-900 outline-none focus:border-gray-900"
			/>
			{tooDark && (
				<p id="hex-error" className="text-red-700">
					Too dark to scan
				</p>
			)}
		</div>
	);
}

export default HexInput;
