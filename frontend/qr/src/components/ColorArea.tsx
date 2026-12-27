import {
	type KeyboardEvent,
	type PointerEvent,
	useEffect,
	useRef,
} from "react";
import { type AreaPoint, pointToHex } from "../qr/colorArea";

interface ColorAreaProps {
	point: AreaPoint;
	color: string;
	onPick: (point: AreaPoint) => void;
}

// Size of the drawing in pixels. CSS stretches it to fit the page.
const WIDTH = 184;
const HEIGHT = 144;
const KEY_STEP = 0.02;
const KEY_MOVES: Record<string, [number, number]> = {
	ArrowLeft: [-KEY_STEP, 0],
	ArrowRight: [KEY_STEP, 0],
	ArrowUp: [0, -KEY_STEP],
	ArrowDown: [0, KEY_STEP],
};

/** Keeps the 1rem handle inside the square when the color is at an edge. */
const handleOffset = (n: number) =>
	`clamp(0.5rem, ${n * 100}%, calc(100% - 0.5rem))`;

/** Keeps a position between 0 and 1, for example when the mouse is dragged outside. */
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Paints the square one column at a time. pointToHex gives the brightest allowed color for the
 * top of a column and the darkest allowed one for the bottom. The gradient fills in the rest.
 */
function paint(canvas: HTMLCanvasElement, h: number): void {
	const context = canvas.getContext("2d");
	if (context === null) return;
	for (let column = 0; column < WIDTH; column++) {
		const x = column / (WIDTH - 1);
		const gradient = context.createLinearGradient(0, 0, 0, HEIGHT);
		gradient.addColorStop(0, pointToHex({ h, x, y: 0 }));
		gradient.addColorStop(1, pointToHex({ h, x, y: 1 }));
		context.fillStyle = gradient;
		context.fillRect(column, 0, 1, HEIGHT);
	}
}

/**
 * The big color square with the round handle, one part of the ColorPicker. It picks a shade of
 * the hue chosen on the slider below it: paler to the left, darker to the bottom.
 *
 * Colors that are too dark to scan are left out, so the bottom edge is not black.
 * How that works is explained in qr/colorArea.ts.
 */
function ColorArea({ point, color, onPick }: ColorAreaProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		if (canvasRef.current !== null) paint(canvasRef.current, point.h);
	}, [point.h]);

	const pickAt = (x: number, y: number) =>
		onPick({ h: point.h, x: clamp(x), y: clamp(y) });

	const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		pickAt(
			(event.clientX - box.left) / box.width,
			(event.clientY - box.top) / box.height,
		);
	};

	const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
		const move = KEY_MOVES[event.key];
		if (move === undefined) return;
		event.preventDefault();
		pickAt(point.x + move[0], point.y + move[1]);
	};

	return (
		<div
			role="slider"
			tabIndex={0}
			aria-label="Color shade"
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round((1 - point.y) * 100)}
			aria-valuetext={color}
			onPointerDown={(event) => {
				// Keeps the drag going when the mouse leaves the square.
				event.currentTarget.setPointerCapture(event.pointerId);
				handlePointer(event);
			}}
			onPointerMove={(event) => {
				if (event.currentTarget.hasPointerCapture(event.pointerId))
					handlePointer(event);
			}}
			onKeyDown={handleKey}
			className="relative h-36 w-full cursor-crosshair touch-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2"
		>
			<canvas
				ref={canvasRef}
				width={WIDTH}
				height={HEIGHT}
				className="h-full w-full rounded-md border border-gray-300"
			/>
			<span
				className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gray-900 ring-2 ring-white"
				style={{
					left: handleOffset(point.x),
					top: handleOffset(point.y),
					backgroundColor: color,
				}}
			/>
		</div>
	);
}

export default ColorArea;
