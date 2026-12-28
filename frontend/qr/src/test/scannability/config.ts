/** The main colors and the mixes between them. */
export const COLORS = [
	{ name: "gray", hue: 0 },
	{ name: "red", hue: 0 },
	{ name: "orange", hue: 30 },
	{ name: "yellow", hue: 60 },
	{ name: "green", hue: 120 },
	{ name: "cyan", hue: 180 },
	{ name: "blue", hue: 240 },
	{ name: "purple", hue: 270 },
	{ name: "magenta", hue: 300 },
];

const SHORT_LINK = "https://www.gdgoncampusyu.com/events";
const LONG_LINK = `${SHORT_LINK}?id=`.padEnd(200, "a1B2c3D4e5");

/** One situation the QR code gets scanned in. */
export type Preset = {
	name: string;
	light: "normal" | "dark" | "bright";
	blurPx: number;
	rotateDeg: number;
	logo: boolean;
	link: string;
};

/**
 * Every color has to scan in all of these. If one fails, raise MIN_CONTRAST. Do not make a preset
 * easier just to get a pass.
 */
export const PRESETS: Preset[] = [
	{
		name: "everyday photo",
		light: "normal",
		blurPx: 1,
		rotateDeg: 5,
		logo: true,
		link: SHORT_LINK,
	},
	{
		name: "dark room",
		light: "dark",
		blurPx: 1,
		rotateDeg: 5,
		logo: true,
		link: SHORT_LINK,
	},
	{
		name: "bright light",
		light: "bright",
		blurPx: 2,
		rotateDeg: 5,
		logo: true,
		link: LONG_LINK,
	},
	{
		name: "very tilted",
		light: "normal",
		blurPx: 1,
		rotateDeg: 10,
		logo: true,
		link: SHORT_LINK,
	},
	{
		name: "no logo",
		light: "normal",
		blurPx: 1,
		rotateDeg: 5,
		logo: false,
		link: SHORT_LINK,
	},
	{
		name: "screenshot",
		light: "normal",
		blurPx: 0,
		rotateDeg: 0,
		logo: true,
		link: SHORT_LINK,
	},
];
