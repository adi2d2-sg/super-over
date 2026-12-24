# Super Over

A single-player, six-ball cricket game for desktop and touch devices. Choose a full match, a batting or bowling challenge, or practice. The main menu includes interactive control lessons.

## Game design

[Read the design document](docs/DESIGN.md) · [Illustrated PDF](docs/Super-Over-Design.pdf)

The release 42 record explains match rules, input, timing, scoring and presentation. Chapters 22 and 23 cover unreleased 3D models and shot animation, and [docs/SHOTS.md](docs/SHOTS.md) maps swipes to shots. It also traces major decisions to source commits and separates shipped features from experiments.

## Play locally

Run `python3 -m http.server 8000 --directory dist` from the repository root and visit http://localhost:8000 in a WebGL-enabled browser. No build step is required.

## Development

- `dist/game.js` contains gameplay, rendering, and input handling.
- The HTML and CSS files in `dist/` define the interface.
- Optional 3D models live in `dist/assets/`. See [docs/ASSETS.md](docs/ASSETS.md) for the manifest format, budget and credits.
- See `dist/audio/credits.txt` for audio credits. Check rights before redistributing music or other media.
- `docs/Super-Over-Design.pdf` is built from `docs/DESIGN.md` by `tools/build_design_pdf.py`. Edit the Markdown, then rebuild.
- `tests/` contains standalone Node.js tests with simulated browser and rendering objects.

Run the tests in Bash with Node.js installed.

```sh
for test in tests/*.cjs; do node "$test" || exit 1; done
```

This copy starts from live version 42. The Sites deployment is managed separately.
