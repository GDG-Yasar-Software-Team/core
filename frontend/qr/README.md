# GDG QR Code Generator

Frontend-only QR code generator for GDG on Campus Yaşar University. Runs entirely in the browser, with no backend.

## Development

```bash
bun install
bun dev            # http://localhost:3002
bun run build      # type-check and build
bun run lint       # Biome
bun run test       # unit tests (Vitest)
bun run test:scan  # scannability test, see below
```

From the repo root: `make run-qr-frontend`, `make test-qr-frontend`.

## Tracking parameters

The app removes parameters like `utm_source` and `fbclid` from links, because a shorter link makes a simpler QR code. The rest of the link stays as typed. The list is in `src/qr/removeTracking.ts`.

## Scannability test

`bun run test:scan` checks how dark the background color may get. It makes photo-like pictures of the QR code and reads them with jsQR, ZXing, zbar and OpenCV.

The palette and the darkest colors of the picker have to scan in every preset (a dark room, bright light and so on). Each color is its own test, named with its hex and contrast. A failure lists the reader and the preset. The colors and presets are in `src/test/scannability/config.ts`.

If a color fails, raise `MIN_CONTRAST` so the picker no longer offers it. Do not make a preset easier just to get a pass. The test does not notice when `MIN_CONTRAST` is higher than it needs to be.

It takes about half a minute and is not part of `bun run test` or CI. Run it after changing `MIN_CONTRAST`, `PALETTE`, the center image size or the error correction.

The app accepts links up to 1273 characters, but the test only goes up to 200. Long links make a denser code, so print them large.

## Custom colors

The page opens with the first palette color.

The color picker allows any background with a contrast of at least 5.5:1 against the black modules (`MIN_CONTRAST` in `src/qr/contrast.ts`). The limit comes from the scannability test. It is not a guarantee for every phone.
