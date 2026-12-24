# Super Over

A single-player, six-ball cricket game for desktop and touch devices. Choose a full match, a batting or bowling challenge, or practice. The main menu includes interactive control lessons.

## Play locally

Run `python3 -m http.server 8000 --directory dist` from the repository root and visit http://localhost:8000 in a WebGL-enabled browser. No build step is required.

## Development

- `dist/game.js` contains gameplay, rendering, and input handling.
- The HTML and CSS files in `dist/` define the interface.
- See `dist/audio/credits.txt` for audio credits. Check rights before redistributing music or other media.
- `tests/` contains standalone Node.js tests with simulated browser and rendering objects.

Run the tests in Bash with Node.js installed.

```sh
for test in tests/*.cjs; do node "$test" || exit 1; done
```

This copy starts from live version 42. The Sites deployment is managed separately.
