import { PALETTE } from "../qr/palette";

interface PalettePickerProps {
	value: string;
	onChange: (hex: string) => void;
}

function PalettePicker({ value, onChange }: PalettePickerProps) {
	return (
		<div className="flex flex-wrap gap-3">
			{PALETTE.map(({ name, hex }) => {
				const selected = hex === value;
				return (
					<button
						key={hex}
						type="button"
						aria-label={name}
						aria-pressed={selected}
						title={name}
						onClick={() => onChange(hex)}
						style={{ backgroundColor: hex }}
						className={`h-9 w-9 rounded-full border border-gray-300 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2 ${
							selected
								? "ring-2 ring-gray-900 ring-offset-2"
								: "hover:border-gray-400"
						}`}
					/>
				);
			})}
		</div>
	);
}

export default PalettePicker;
