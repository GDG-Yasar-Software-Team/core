type PaletteColor = { name: string; hex: string };

// The page opens with the first color, which has to be white (issue #133).
export const PALETTE: readonly PaletteColor[] = [
	{ name: "White", hex: "#FFFFFF" },
	{ name: "Light Gray", hex: "#F8F9FA" },
	{ name: "Gray", hex: "#F1F3F4" },
	{ name: "Light Blue", hex: "#E8F0FE" },
	{ name: "Light Red", hex: "#FCE8E6" },
	{ name: "Light Green", hex: "#E6F4EA" },
	{ name: "Light Yellow", hex: "#FEF7E0" },
];
