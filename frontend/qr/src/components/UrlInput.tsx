import type { ClipboardEvent } from "react";

interface UrlInputProps {
	value: string;
	onChange: (value: string) => void;
	onPaste: (pastedText: string) => void;
	invalid: boolean;
}

function UrlInput({ value, onChange, onPaste, invalid }: UrlInputProps) {
	const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
		const pasted = event.clipboardData.getData("text");
		const field = event.currentTarget;
		const start = field.selectionStart ?? value.length;
		const end = field.selectionEnd ?? value.length;
		const next = value.slice(0, start) + pasted + value.slice(end);
		onChange(next);
		onPaste(next);
	};

	return (
		<div>
			<label
				htmlFor="url-input"
				className="mb-2 block text-sm font-medium text-gray-900"
			>
				Website URL
			</label>
			<input
				id="url-input"
				type="text"
				inputMode="url"
				autoComplete="off"
				autoCapitalize="off"
				spellCheck={false}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				onPaste={handlePaste}
				placeholder="gdgoncampusyu.com"
				aria-invalid={invalid}
				className={`w-full rounded-md border bg-white px-3 py-2.5 text-base text-gray-900 outline-none focus:ring-1 ${
					invalid
						? "border-google-red focus:ring-google-red"
						: "border-gray-300 focus:border-gray-900 focus:ring-gray-900"
				}`}
			/>
		</div>
	);
}

export default UrlInput;
