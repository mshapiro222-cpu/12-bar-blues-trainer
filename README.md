# Mike's 12-Bar Blues Chord-Tone Trainer

A 100% offline, single-file 12-bar blues guitar & bass trainer with sample-accurate Web Audio backing tracks, an interactive SVG fretboard (`0–17` frets), D/G/B interval & note reflex drills (`0–12` frets), and 33 transposable blues phrasing licks & turnarounds with interactive TAB.

## Quick Start (Download & Open)
1. Download **`12BarBluesTrainer.html`** (self-contained — no other files or internet connection required).
2. Open it directly in Chrome, Edge, Samsung Internet, or macOS Safari on Windows PC, Android phone/tablet, or Mac.

## Project Structure & Rebuilding
Source files live in `src/template.html`, `styles.css`, and `js/*.js`. After editing any source file, rebuild the standalone `12BarBluesTrainer.html` on Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

See `CHANGELOG.md` for full version history.
