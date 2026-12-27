import { useState } from "react";
import { type AreaPoint, hexToPoint, pointToHex } from "../qr/colorArea";
import ColorArea from "./ColorArea";
import HexInput from "./HexInput";

interface ColorPickerProps {
	value: string;
	onChange: (hex: string) => void;
}

/**
 * Everything below the row of pills, for picking your own color. From top to bottom:
 * the big color square (ColorArea), the rainbow hue slider and the hex field (HexInput).
 */
function ColorPicker({ value, onChange }: ColorPickerProps) {
	const [picked, setPicked] = useState<AreaPoint>(() => hexToPoint(value));

	// White and grays have no hue in hex, so keep the picked spot while it still matches.
	const point = pointToHex(picked) === value ? picked : hexToPoint(value);

	const pick = (next: AreaPoint) => {
		setPicked(next);
		onChange(pointToHex(next));
	};

	return (
		<div className="space-y-3">
			<ColorArea point={point} color={value} onPick={pick} />
			<input
				type="range"
				min={0}
				max={360}
				value={Math.round(point.h)}
				onChange={(event) => pick({ ...point, h: Number(event.target.value) })}
				aria-label="Hue"
				className="hue-slider"
			/>
			<HexInput value={value} onChange={onChange} />
		</div>
	);
}

export default ColorPicker;
