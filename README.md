# THE-HOLLOW-BELOW

A browser-based horror game. The site is static and can be served directly from the repository root.

## Run locally

Open `index.html` in a modern browser, or start a local static server from this directory, for example:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Project layout

- `index.html`, `styles.css` — page and styling
- `game.js`, `game.debug.js` — game builds
- `assets/audio/` — sound and music
- `assets/fonts/` — bundled fonts

A GitHub Actions workflow is configured to publish from the `main` branch and repository root once GitHub Pages is enabled in the repository settings.
