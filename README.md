# Our Christmas Tree ♡

An interactive 3D personal Christmas gift and live-customization showcase powered by **Three.js (r170)**, **Web Audio**, and **FastAPI**.

## Features

- **3D Interactive Christmas Tree**: Multi-tiered pine tree with a glowing 5-pointed star apex, 18 distinct 3D ornaments (`redBauble`, `goldBauble`, `heart`, `bell`, `snowflake`), 4 themed gift boxes (`wine`, `emerald`, `gold`, `cream`), a rustic wooden signpost, a wax-sealed foreground love letter envelope, snowfall, and golden sparkle particles.
- **Vietnamese Gift Experience**: Initialized from `data/default_config.json` (`version: 1`) preserving every default Vietnamese message, memory tag, date label, and four-paragraph love letter with configurable typewriter reveal.
- **Built-in & Custom Audio**: Polyphonic Web Audio music-box rendition of *Silent Night* plus support for custom uploaded or remote audio tracks.
- **Live Customization & Atomic Persistence**: Edit welcome texts, signpost/quote, star, ornaments, gifts, love letter, background presets/uploads, and music via the in-app Customization Drawer or REST API (`/api/config`, `/api/upload`, `/api/config/reset`).

## Project Structure

- `DESIGN_AND_CONTENT_SPEC.md` — Full 3D, schema, API, and Vietnamese content specification.
- `app/` — FastAPI backend (`main.py`, `models.py`, `storage.py`, `routes.py`).
- `data/default_config.json` — Immutable verbatim reference configuration (`version: 1`).
- `static/` — Front-end HTML/CSS/JS and vendored Three.js r170 (`static/vendor/three/`).
- `uploads/` — Uploaded custom background images and audio files served at `/uploads/*`.
- `scripts/build.py` — Build and integrity verification script.
- `tests/` — Backend API and Playwright headless Chrome E2E verification suite.

## Setup & Build

Requires Python 3.12+ and [`uv`](https://docs.astral.sh/uv/) (`~/.local/bin/uv`). No Node.js or external runtime CDN is required.

```bash
~/.local/bin/uv sync --all-extras
~/.local/bin/uv run python scripts/build.py
```

## Running the Server

```bash
~/.local/bin/uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Then open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser.

## Verification

```bash
~/.local/bin/uv run python scripts/build.py
~/.local/bin/uv run pytest -v
```
