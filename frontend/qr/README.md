# GDG QR Code Generator

Frontend-only QR code generator for GDG on Campus Yaşar University. Runs entirely in the browser, with no backend.

## Development

```bash
bun install
bun dev          # http://localhost:3002
bun run build    # type-check and build
bun run lint     # Biome
bun run test     # unit tests (Vitest)
```

From the repo root: `make run-qr-frontend`, `make test-qr-frontend`.

## Scannability test

`bun run test:scan` checks that every palette color still scans. For each color in `PALETTE`, with and without the center image, it renders the QR code (with `@resvg/resvg-js`) at 1024 px and 300 px under eight conditions (clean, blur 1 px, blur 2 px, rotate 5°, rotate 10°, and three combinations of blur and rotation) and decodes it with five readers: jsQR, ZXing, zbar, OpenCV `QRCodeDetector` and OpenCV `QRCodeDetectorAruco`. Every reader must decode the exact URL. A failure lists every failing combination (condition, size, reader).

It also checks a 200-character link at 1024 px. Longer links make a denser code: the app accepts up to 1273 characters, but from about 300 not every reader can read it. Print long links large.

It takes several minutes (OpenCV is slow), so it is not part of `bun run test` or CI. Run it locally: after adding a color to `PALETTE`, or changing the center image size or error correction.

Known failures: all 14 palette tests fail, for every color, white included, so the color is not the cause. Everything else must pass.

- OpenCV `QRCodeDetectorAruco` cannot read the code at 300 px with the 2 px blur and 5° rotation.
- OpenCV `QRCodeDetector` cannot read the code without the center image at 1024 px, rotated 5°, with or without the 1 px blur.

## Custom colors

The page opens with the first palette color.

The color picker allows any background with a contrast of at least 4.5:1 against the black modules (`MIN_CONTRAST` in `src/qr/contrast.ts`). This is a simple rule, not a scan guarantee: custom colors are not covered by the scannability test.
