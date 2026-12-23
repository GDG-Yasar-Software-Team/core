# GDG QR Code Generator

Frontend-only QR code generator for GDG on Campus Yaşar University. Runs entirely in the browser, with no backend.

## Development

```bash
bun install
bun dev          # http://localhost:3002
bun run build    # type-check and build
bun run lint     # Biome
bun run test     # unit tests (bun test)
```

From the repo root: `make run-qr-frontend`, `make test-qr-frontend`.

## Scannability test

`bun run test:scan` checks that every palette color still scans. For each color in `PALETTE`, with and without the center image, it renders the QR code (with `@resvg/resvg-js`) at 1024 px and 300 px under five conditions (clean, blur 1 px, blur 2 px, rotate 5°, rotate 10°) and decodes it with five readers: jsQR, ZXing, zbar, OpenCV `QRCodeDetector` and OpenCV `QRCodeDetectorAruco`. Every reader must decode the exact URL. A failure lists every failing combination (color, image, condition, size, reader).

It takes several minutes (OpenCV is slow), so it is not part of `bun run test` or CI. Run it locally: after adding a color to `PALETTE`, or changing the center image size or error correction.

Known failures: OpenCV `QRCodeDetectorAruco` cannot read any palette color, white included, at 300 px with the 2 px blur (14 failing tests). Everything else must pass.

## Custom colors

The seven color circles start as the palette. Downloading a QR code puts its background color first and drops the last one. The list is kept in `localStorage`, and the page opens with the first color.

The color picker allows any background with a contrast of at least 4.5:1 against the black modules (`MIN_CONTRAST` in `src/qr/contrast.ts`). This is a simple rule, not a scan guarantee: custom colors are not covered by the scannability test.
