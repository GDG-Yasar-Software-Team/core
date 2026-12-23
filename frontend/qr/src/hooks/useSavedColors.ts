import { useState } from "react";
import { addColor, loadColors, storeColors } from "../qr/savedColors";

/** The color circles, kept in this browser. The last used color is first. */
export function useSavedColors(): {
	colors: readonly string[];
	saveColor: (hex: string) => void;
} {
	const [colors, setColors] = useState(loadColors);

	const saveColor = (hex: string) => {
		const next = addColor(colors, hex);
		setColors(next);
		storeColors(next);
	};

	return { colors, saveColor };
}
