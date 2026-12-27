import { PALETTE } from "../qr/palette";

interface PalettePickerProps {
	value: string;
	onChange: (hex: string) => void;
}

/**
 * The row of 7 ready-made colors (pills) at the top of "Background color". One click picks one.
 * For any other color, there is the ColorPicker below it.
 */
function PalettePicker({ value, onChange }: PalettePickerProps) {
	return (
		<div className="grid auto-cols-fr grid-flow-col gap-2">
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
						className={`flex h-7 items-center justify-center rounded-full border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2 ${
							selected
								? "border-gray-900"
								: "border-gray-300 hover:border-gray-500"
						}`}
					>
						{selected && (
							<svg
								aria-hidden="true"
								viewBox="0 0 16 16"
								className="h-4 w-4 fill-none stroke-gray-900 stroke-2"
							>
								<path d="M3 8.5l3.5 3.5L13 4.5" />
							</svg>
						)}
					</button>
				);
			})}
		</div>
	);
}

export default PalettePicker;
