import {
	type KeyboardEvent,
	type PointerEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import { isAllowedBackground } from "../qr/contrast";
import {
	type AreaPoint,
	areaToHsv,
	hexToHsv,
	hsvToArea,
	hsvToHex,
} from "../qr/hsv";

interface ColorPickerProps {
	value: string;
	onChange: (hex: string) => void;
}

const AREA_WIDTH = 184;
const AREA_HEIGHT = 144;
const KEY_STEP = 0.02;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const pointToHex = (point: AreaPoint) => hsvToHex(areaToHsv(point));

/** Paints every allowed color of one hue: paler to the left, brighter to the top. */
function paintArea(canvas: HTMLCanvasElement, h: number): void {
	const context = canvas.getContext("2d");
	if (context === null) return;
	for (let column = 0; column < AREA_WIDTH; column++) {
		const x = column / (AREA_WIDTH - 1);
		const gradient = context.createLinearGradient(0, 0, 0, AREA_HEIGHT);
		gradient.addColorStop(0, pointToHex({ h, x, y: 0 }));
		gradient.addColorStop(1, pointToHex({ h, x, y: 1 }));
		context.fillStyle = gradient;
		context.fillRect(column, 0, 1, AREA_HEIGHT);
	}
}

function ColorPicker({ value, onChange }: ColorPickerProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [picked, setPicked] = useState<AreaPoint>(() =>
		hsvToArea(hexToHsv(value)),
	);
	const [draft, setDraft] = useState<string | null>(null);

	// White and grays have no hue in hex, so keep the picked spot while it still matches.
	const point =
		pointToHex(picked) === value ? picked : hsvToArea(hexToHsv(value));

	useEffect(() => {
		if (canvasRef.current !== null) paintArea(canvasRef.current, point.h);
	}, [point.h]);

	const pick = (next: AreaPoint) => {
		setPicked(next);
		setDraft(null);
		onChange(pointToHex(next));
	};

	const pickAt = (event: PointerEvent<HTMLDivElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		pick({
			h: point.h,
			x: clamp((event.clientX - box.left) / box.width),
			y: clamp((event.clientY - box.top) / box.height),
		});
	};

	const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [-KEY_STEP, 0],
			ArrowRight: [KEY_STEP, 0],
			ArrowUp: [0, -KEY_STEP],
			ArrowDown: [0, KEY_STEP],
		};
		const move = moves[event.key];
		if (move === undefined) return;
		event.preventDefault();
		pick({
			h: point.h,
			x: clamp(point.x + move[0]),
			y: clamp(point.y + move[1]),
		});
	};

	const handleHex = (text: string) => {
		const hex = `#${text.trim().replace(/^#/, "")}`.toUpperCase();
		if (isAllowedBackground(hex)) {
			setPicked(hsvToArea(hexToHsv(hex)));
			onChange(hex);
		}
		setDraft(text);
	};

	const draftHex = draft === null ? "" : `#${draft.trim().replace(/^#/, "")}`;
	const tooDark =
		/^#[0-9a-f]{6}$/i.test(draftHex) && !isAllowedBackground(draftHex);

	return (
		<div className="space-y-3">
			<div
				role="slider"
				tabIndex={0}
				aria-label="Color shade"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round((1 - point.y) * 100)}
				aria-valuetext={value}
				onPointerDown={(event) => {
					event.currentTarget.setPointerCapture(event.pointerId);
					pickAt(event);
				}}
				onPointerMove={(event) => {
					if (event.currentTarget.hasPointerCapture(event.pointerId))
						pickAt(event);
				}}
				onKeyDown={handleKey}
				className="relative h-36 w-full cursor-crosshair touch-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2"
			>
				<canvas
					ref={canvasRef}
					width={AREA_WIDTH}
					height={AREA_HEIGHT}
					className="h-full w-full rounded-md border border-gray-300"
				/>
				<span
					className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gray-900 ring-2 ring-white"
					style={{
						left: `${point.x * 100}%`,
						top: `${point.y * 100}%`,
						backgroundColor: value,
					}}
				/>
			</div>
			<input
				type="range"
				min={0}
				max={360}
				value={Math.round(point.h)}
				onChange={(event) => pick({ ...point, h: Number(event.target.value) })}
				aria-label="Hue"
				className="hue-slider"
			/>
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
					onChange={(event) => handleHex(event.target.value)}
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
		</div>
	);
}

export default ColorPicker;
