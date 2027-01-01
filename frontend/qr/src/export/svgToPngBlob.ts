/** Draws the SVG on a new size x size canvas (no devicePixelRatio scaling) and returns a PNG. */
export async function svgToPngBlob(svg: string, size: number): Promise<Blob> {
	const svgUrl = URL.createObjectURL(
		new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
	);
	try {
		const image = new Image();
		image.width = size;
		image.height = size;
		await new Promise<void>((resolve, reject) => {
			image.onload = () => resolve();
			image.onerror = () => reject(new Error("Could not load the QR SVG"));
			image.src = svgUrl;
		});

		const canvas = document.createElement("canvas");
		canvas.width = size;
		canvas.height = size;
		const context = canvas.getContext("2d");
		if (context === null) throw new Error("Canvas is not supported");
		context.drawImage(image, 0, 0, size, size);

		return await new Promise<Blob>((resolve, reject) => {
			canvas.toBlob((blob) => {
				if (blob === null) reject(new Error("Could not create the PNG"));
				else resolve(blob);
			}, "image/png");
		});
	} finally {
		URL.revokeObjectURL(svgUrl);
	}
}
