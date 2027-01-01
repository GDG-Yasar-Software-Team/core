import type { ChangeEvent } from "react";

interface UrlInputProps {
	value: string;
	error: string | null;
	onChange: (value: string, pasted: boolean) => void;
}

function UrlInput({ value, error, onChange }: UrlInputProps) {
	const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
		const { inputType } = event.nativeEvent as InputEvent;
		onChange(event.target.value, inputType === "insertFromPaste");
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
				onChange={handleChange}
				placeholder="gdgoncampusyu.com"
				aria-invalid={error !== null}
				aria-describedby="url-error"
				className={`w-full rounded-md border bg-white px-3 py-2.5 text-base text-gray-900 outline-none focus:ring-1 ${
					error !== null
						? "border-red-700 focus:ring-red-700"
						: "border-gray-300 focus:border-gray-900 focus:ring-gray-900"
				}`}
			/>
			{/* Sits in the gap below the field, so the page does not jump when an error appears. */}
			<p
				id="url-error"
				aria-live="polite"
				className="-mb-5 mt-1.5 min-h-5 text-sm text-red-700"
			>
				{error}
			</p>
		</div>
	);
}

export default UrlInput;
