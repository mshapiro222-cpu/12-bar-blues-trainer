# 12-Bar Blues Chord-Tone Trainer — Master Version Log

**Workspace:** `c:\Users\Michael\OneDrive\Documents\Gemini Antigravity\Qwen4-35B-A3B Config\GuitarChordTrainer`  
**Current Live Version:** **v17** (universal single self-contained `12BarBluesTrainer.html` at workspace root)  
**Architecture Standard:** 100% offline universal single-file HTML (`12BarBluesTrainer.html`, built from modular source files via `build.ps1` with zero server and zero external CDN dependencies; works natively on Windows PC, Android Chrome/Samsung Internet, and macOS Safari), right-handed TAB fretboard orientation (`e → B → G → D → A → E`, nut on left `0 → 17`), sample-accurate Web Audio lookahead scheduler (`25ms` tick, `140ms` lookahead).

---

## Version Snapshots & Backups

Every release is snapshotted into its own standalone folder before the next version is built, so any earlier version can be opened directly in Chrome/Edge at any time:

| Version | Date | Location | Highlights |
| :--- | :--- | :--- | :--- |
| **v1** | Dec 8, 2026 | `v1-backup/index.html` | Initial 12-Bar Blues prototype (`A, E, G`; Standard & Quick-Change; All Chord Tones & Guide Tones; Beat-4 Lookahead; D/G/B Reflex Drill). |
| **v2** | Dec 8, 2026 | `v2-backup/index.html` | Chord-aware `Blues Targets` (Choice B), 7 Major & Minor Blues styles (`Smooth 13/9`, `Gritty #9`, 3 Minor Blues forms), `Extensions` opt-in toggle, 3-way Lookahead (`Off \| Beat 3 \| Beat 4`, default Off), clearer Ghost Pentatonic dots. |
| **v3** | Dec 8, 2026 | `v3-backup/index.html` | 7 Keys (`A, E, G, B, C, D, Bb`), true Straight-8th blues-rock groove fix, 1-bar Stick Count-In (default Off), 4-way String Focus (`All \| D-G-B \| D-G-B-e \| G-B-e`), `♪ Hear Chord` audition button (`C`), and on-demand `Focus Prompt` practice constraints. |
| **v4** | Dec 8, 2026 | `v4-backup/index.html` | Persistent SVG fretboard + `pointerdown` hitboxes & in-place bar-grid updates (zero dropped clicks during chord changes), 4-second `♪ Hear Chord` sustain, and comfortable top breathing room below browser bookmarks bar. |
| **v5** | Dec 8, 2026 | `v5-backup/index.html` | **Tab 3 (`Blues Phrasing & Turnarounds`)** with 23 transposable licks across 5 categories & 7 keys, interactive 6-line SVG TAB with live playhead & note pills, articulated Web Audio bends/curls/slides/vibrato (`Lick Only \| Lick + Band \| Band Only`), `Hide Others` string filter toggle (default On), and `36px` top padding. |
| **v6** | Dec 8, 2026 | `v6-backup/index.html` | Singing electric-guitar ADSR sustain & fuller note ring in Tab 3, 3-way **Lead Tone** selector (`Warm Amp \| Clean \| Rhodes`, lead-only), live **Lick Vol** slider (`0%–150%`), **10 new turnarounds** (16 total in Turnarounds / 33 licks overall), and clearly separated clickable top-right Mode Tab buttons. |
| **v7** | Dec 8, 2026 | `v7-backup/12BarBluesTrainer.html` | Extended **0–17 fret** neck (with softened `0.968` taper, 17th-fret inlay/marker, and **`12–17`** Position Clamp preset) plus an opt-in, pixel-aligned **4-String Bass Fretboard (`G – D – A – E`)** toggled outside/below the guitar box (default Off) with `Fretted Box \| Open Low` positioning, bright yellow live note highlight, dim bar-path dots, 1-line bass formula readout, and automatic `Intervals \| Notes` sync. |
| **v8** | Dec 8, 2026 | `v8-backup/12BarBluesTrainer.html` | **Universal single self-contained offline HTML** (`build.ps1` + `src/template.html`) for Windows PC, Android (Galaxy Tablet / S25 Ultra), and macOS Safari with zero desktop regression: **Screen Wake Lock** while playing/drilling, touch-friendly 2-tap **`Loop Range`** bar picker, **`touch-action: manipulation`** + **`@media (pointer: coarse)`** thumb targets, landscape full-neck mobile framing (`min-width: 760px`), **auto-centered fret-zone scroll** on narrow screens, and a portrait-only collapsible **`Controls ▴`** bar. |
| **v9** | Dec 8, 2026 | `v9-backup/12BarBluesTrainer.html` | Personalized title (**`Mike's 12-Bar Blues Chord-Tone Trainer`**), Tab 2 renamed to **`Interval & Note Drill`** with a natural full-width **`0–12` fret** neck (Tabs 1 & 3 stay `0–17`), and an **automatic phone-landscape playing layout** (`@media (max-height: 540px) and (pointer: coarse)`) that auto-collapses controls and fits **all 12 chords (2×6 grid) + the full `0–17` fretboard simultaneously** on Android/iPhone sideways screens with zero effect on Windows PC or Galaxy Tablet. |
| **v10** | Dec 8, 2026 | `v10-backup/12BarBluesTrainer.html` | **Major feature release:** Touch-to-play disabled on Guitar & Bass fretboards, `♪ Hear Chord` +20% volume, global `⌨ Shortcuts` popover, overhauled **Tab 2 (`Drills`)** with 4 focused drills (`One Note (All 6)`, `Interval Shapes`, `Find by Ear`, mobile-portrait `Interval Ear Quiz`), and **Tab 4 (`Scales & Arpeggios`)** with 12 keys, 12 scales/modes, 14 arpeggios (incl. Minor-Pentatonic-anchored `Dom 7 Blues`), Box 1–5 with adjacent `+ Prev`/`+ Next`, 3-string sets, and `Ghost Scale`. |
| **v11** | Dec 8, 2026 | `v11-backup/12BarBluesTrainer.html` | **Pure-Code Studio DSP Audio Upgrade:** Upgraded Web Audio backing band & guitar tone with zero external sample bloat (~+4 KB): **2-Op FM Rhodes** (bell tine + warm body + gentle tremolo + subtle chord roll), **Smooth Vintage Bass** (soft `20ms` attack, warm `480 Hz → 200 Hz` lowpass), **Upgraded DSP Drums** (6-oscillator metallic bronze hi-hat, dual-shell + shaped wire snare, beater-click kick), **Subtle Wood-Room Reverb** (`0.38s` procedural ConvolverNode) routed through a loudness-matched `0.75×` groove bus, and **Karplus-Strong Physical-Modeled Clean Guitar** for fretboard clicks, Drills, `Interval Ear Quiz`, `Find by Ear`, and `♪ Play Scale / ♪ Play Arp` (Tab 3 singing bend/vibrato lead voices preserved). |
| **v12** | Dec 9, 2026 | `v12-backup/12BarBluesTrainer.html` | **Audio Hardening, Desktop/Mobile Fixes, Tab 3 `Echo` Mode & `Chord-Tone Ear Quiz`:** Added Web Audio scheduler stall/resync guard + `visibilitychange` AudioContext resume, replaceable transport buses for instant clean `Stop`, transparent master safety limiter (`DynamicsCompressorNode`), output-latency visual compensation, sample-accurate Web Audio clock for `One Note` metronome & `Play Scale / Play Arp` sweeps, `Straight ↔ Shuffle` offbeat remapping in Tab 3, smooth `updateDroneRoot` glide, Tab 3/4 backing independence from Tab 1 mix mutes, clash-free Vamp bass/chord intervals (`Sus4`, `Aug`, `Dim/Dim7`, `Maj/Maj7/Maj9`, `Harmonic Minor`), desktop hotkey focus fix (Space/hotkeys work after sliders/checkboxes/selects), phone-landscape Bass Fretboard CSS fix, **Tab 3 `Echo` (Call & Response) audio mode**, and **Tab 2 `Chord-Tone Ear Quiz`** (degree identification over sustained `I7` / `i7` harmony). |
| **v13** | Dec 9, 2026 | `v13-backup/12BarBluesTrainer.html` | **Drills Pacing & Manual Modes, Register-Balanced Chord-Tone Quiz, 3-Foot Ergonomics & Audit Bug Fixes:** Replaced `One Note` BPM slider with 4 plain-English speeds (`Very Slow 7s`, `Slow 5s`, `Fast 3s`, `Very Fast 1s`), `All 6 \| D–G–B` string focus, `Auto \| Manual` mode, and `Note Pause` dropdown (`Off / 3s / 5s / 10s / 15s / 20s`); upgraded `Interval Shapes` & `Find by Ear` with `Auto \| Manual` mode + `30s / 20s / 15s / 10s` presets + optional yellow **String Hint** (`Prefer D–G–B \| Pure Random`) in `Find by Ear`; normalized **Chord-Tone Ear Quiz** bass (`D2–Db3`), Rhodes (`Eb3–D4`), and target guitar (`E4–Eb5`, strictly ≥ 2 semitones above chord top) across all 12 keys and made it the Tab 2 default; added Desktop **Focus View (`F`)**, larger 12-bar grid/beat dots/fretboard labels, full Tab 2 keyboard shortcuts (`Space` replay, `R` reveal, `N`/`Enter` next, `1–9` quiz answers), Karplus-Strong PCM buffer cache, and fixed all verified v12 bugs (16th-note feel guard, Tab 4 sharp/flat spelling, Extensions auto-enable, Tab 3 key-change feel sync, dual-osc vibrato, Tab 3 extension coloring, Straight-8th bass approach/walk sync, skip race & replay timer). |
| **v14** | Dec 9, 2026 | `v14-backup/12BarBluesTrainer.html` | **Drills Audio & Pacing Refinements:** Added **`♪ Together`** (simultaneous chord + note) and **`♪ Hear Note`** (solo target note) buttons to `Chord-Tone Ear Quiz`; upgraded `One Note` with compact 5-option `Speed` dropdown (+ `Fast 1.5s`), **`Up & Back`** default direction, and fractional `Note Pause` options (`0.75s`, `1.5s`) with live mid-pause adjustment; added `7s` and `4s` think times to `Interval Shapes`; defaulted `Find by Ear` to **`All 12`** notes + **`Yellow String` hint checked** with `20s / 15s / 10s / 5s` think times. |
| **v15** | Dec 17, 2026 | `v15-backup/12BarBluesTrainer.html` | **Tab 1 Fretboard Highlighting & Visual `Extensions (9/13)` Overlay:** Renamed and unlocked **`Extensions (9/13)`** on `Classic 12-Bar` and `Quick-Change` (strictly visual fretboard overlay; Rhodes/bass voicings untouched; disabled in `Guide Tones Only` and `Minor — Modal`); styled sweet `9`/`13` as **hollow gold outline rings** overriding Ghost Pentatonic dots while preserving distinct solid magenta styling for altered `#9`/`b9` chords (`gritty`, `minor_modern`, `minor_jazz`); added **V7 Dimming (`Blues Targets` mode only)** at ~`0.42` opacity; added dynamic `· 9: <note> · 13: <note>` status readout across all 7 keys and updated chord-aware `#voiceLeadHint` prompts. |
| **v16** | Dec 17, 2026 | `v16-backup/12BarBluesTrainer.html` | **Higher-Contrast Ghost Pentatonic Dots & Collapsible `Band & Mix` Studio Drawer:** Darkened unmarked Ghost Pentatonic dots to an opaque charcoal-gray (`#333c4a` fill, `#9ca3af` stroke) for stronger contrast against the blue fretboard clamp; switched default bass to a smoother **`Relaxed Upright`** tone; added a clutter-free collapsible **`Band & Mix ▾`** drawer in Tab 1 with live-updating **Keys/Synth tones** (`FM Rhodes`, `Wurlitzer EP`, `Acoustic Piano`, `Warm Jazz Organ`, `Warm Synth Pad`), **Keys rhythm styles** (`Classic Comp`, `Whole-Note Pad`, `Backbeat Chop`, `Sparse Blues`, `Syncopated Stabs`), **Bass tones** (`Relaxed Upright`, `Vintage P-Bass`, `Deep Finger / Sub`, `Muted Flatwound`), **Bass playing styles** (`Walking Groove`, `Root–5th Two-Feel`, `Steady Roots`, `Boogie Shuffle`), **Drum kits** (`Studio Kit`, `Jazz Brushes`, `Tight Dry Kit`, `Rimshot Lounge`), and independent **0–150% volume sliders** for Keys, Bass, Drums, and Click. |
| **v17** *(current)* | Dec 17, 2026 | `12BarBluesTrainer.html` | **Single-Row Zero-Jump Status Strip:** Locked Tab 1's `.status-strip` (`NOW PLAYING`, beat dots, `NEXT BAR` + voice-leading hint) to a strict single non-wrapping row on desktop with tuned compact typography (`0.78rem` tone readout, `0.77rem` hint, `28px` beat dots) and graceful ellipsis + hover tooltip fallback on narrow windows, eliminating vertical fretboard jumping across chord changes. |

---

## v17 — December 17, 2026 *(Current)*

### Fixed
- **Zero-Jump Single-Row `.status-strip` (`styles.css`, `js/theory.js`, `js/app.js`):**
  - Locked `.status-strip`, `.now-chord`, and `.next-chord` to `flex-wrap: nowrap` on desktop (`> 960px`) with tuned typography (`0.78rem` `#currentToneSummary`, `0.77rem` `#voiceLeadHint`, `28px` beat dots) and tightened voice-leading separator spacing (`" | "`), so every bar in all 7 keys and all 7 styles (including `Extensions (9/13)` ON and `V7` hints) fits on **one consistent row with 0.0px vertical fretboard movement**.
  - Added graceful `text-overflow: ellipsis` + dynamic `title` tooltip on `#voiceLeadHint` if the browser window is resized narrow, while preserving responsive wrapping below `960px` and compact phone-landscape framing.

---

## v16 — December 17, 2026

### Changed & Added
- **Higher-Contrast Ghost Pentatonic Dots (`js/fretboard.js`, `styles.css`):**
  - Updated unmarked Ghost Pentatonic markers from translucent slate (`rgba(148, 163, 184, 0.36)`) to opaque darker charcoal gray (`#333c4a` fill, `#9ca3af` `1.8px` stroke, `r: 8.5`, `opacity: 0.96` in clamp) so they stand out cleanly against the blue clamp background without competing with chord tones or gold `9/13` rings.
- **Zero-Clutter Collapsible `Band & Mix` Drawer (`src/template.html`, `styles.css`, `js/app.js`, `js/audio.js`):**
  - Added a single compact **`Band & Mix ▾`** button next to `Click` (collapsed by default) that expands a 3-column live mixer drawer with `Reset Defaults`:
    - **Keys / Synth:** 5 sounds (`FM Rhodes`, `Wurlitzer EP`, `Acoustic Piano`, `Warm Jazz Organ` [clean drawbar sines, zero crackle], `Warm Synth Pad`), 5 rhythm styles (`Classic Comp`, `Whole-Note Pad`, `Backbeat Chop (2 & 4)`, `Sparse Blues (1 & 3)`, `Syncopated Stabs`), and live `0–150%` volume slider.
    - **Bass:** Switched default tone to **`Relaxed Upright`** (softer `34ms` attack, warm `320 Hz → 145 Hz` lowpass, un-punchy acoustic feel), plus `Vintage P-Bass`, `Deep Finger / Sub`, and `Muted Flatwound`; 4 playing styles (`Walking Groove`, `Root–5th Two-Feel`, `Steady Roots`, `Boogie Shuffle`); and live `0–150%` volume slider.
    - **Drums & Click:** 4 drum kits (`Studio Kit`, `Jazz Brushes (Soft)`, `Tight Dry Kit`, `Rimshot Lounge`) plus independent `0–150%` volume sliders for Drums and Click.

---

## v15 — December 17, 2026

### Changed & Added
- **Unlocked & Renamed `Extensions (9/13)` (`src/template.html`, `js/theory.js`, `js/app.js`):**
  - Renamed `#extChip` / `#chkExtensions` from `Extensions (9/13/#9)` to **`Extensions (9/13)`** with tooltip noting that gritty `#9` / `b3` tension is handled naturally by Ghost Pentatonic (plus a matching `9 & 13 Color` Focus Prompt entry).
  - Enabled `Extensions (9/13)` on **`Classic 12-Bar`** (`classic`) and **`Quick-Change`** (`quick`) in addition to extended styles, strictly as a **visual fretboard overlay** (zero changes to `buildVoicing()` or backing-track audio).
  - Disabled `#chkExtensions` automatically in **`Guide Tones Only`** mode (and `Minor — Modal`), including via the `G` keyboard shortcut.
- **Visual Hierarchy, Hollow Gold Rings & V7 Dimming (`styles.css`, `js/theory.js`, `js/fretboard.js`):**
  - Added dynamic `getVisualExtensions(chord)` across all 7 keys (`A, E, G, B, C, D, Bb`) with textbook sharp/flat enharmonic spelling for every dominant chord (`7`/`9`/`13`).
  - Rendered sweet `9` and `13` extensions as **hollow gold outline rings** (`r: 12`, dark `#222119` interior, `#facc15` stroke, bold `#fde047` text) that override gray Ghost Pentatonic dots when sharing a fret (e.g., `E` on B-5 over `D7`).
  - Updated `#legExt` to a hollow gold ring labeled **`Extensions (9/13)`** directly after `3rd (Flavor / Pickup)`, and added a conditional `#legExtAlt` (`Altered (#9 / b9)`) solid magenta legend item for styles containing `7#9` / `7b9` chords (`gritty`, `minor_modern`, `minor_jazz`) so altered extensions remain visually distinct.
  - Added **V7 Dimming Rule (`Blues Targets` mode only):** On `V7` / `V9` bars, `9` and `13` gold rings render dimmed (`opacity: 0.42` in clamp, `0.06` outside clamp) so the eye stays anchored to the gritty V7 chord tones and minor-pentatonic pocket.
- **Dynamic Status Strip & Voice-Leading Prompts (`js/theory.js`, `js/app.js`):**
  - Appends `· 9: <note> · 13: <note>` (or altered `· #9: <note>` / `· b9: <note>`) dynamically to `#currentToneSummary` whenever `Extensions (9/13)` is active.
  - Updated `getVoiceLeadingHint()` in `Blues Targets` mode for steady `I7`, steady `IV7`, and `V7` bars (including appending `· 9/13 dimmed on V7` on V7 changes when extensions are on).

---

## v14 — December 9, 2026

### Changed & Added
- **`Chord-Tone Ear Quiz` Audio Buttons (`src/template.html`, `js/audio.js`, `js/app.js`):**
  - Added **`♪ Together`** (plays backing chord and target guitar note simultaneously) and **`♪ Hear Note`** (plays target guitar note alone) alongside **`♪ Chord → Note`** (sequential) and **`♪ Hear [Chord]`**.
- **`One Note` Speed Dropdown, Default Direction & Live Fractional `Note Pause` (`src/template.html`, `js/audio.js`, `js/app.js`):**
  - Converted `Speed` to a compact 5-option dropdown: `Very Slow (7s)`, `Slow (5s)` *(default)*, `Medium (3s)`, **`Fast (1.5s)`**, `Very Fast (1s)`.
  - Made **`Up & Back`** the default direction.
  - Added **`0.75s`** and **`1.5s`** options to `Note Pause` with fractional-second Web Audio clock steps, and added `pullMetronomeSoon()` so changing `Note Pause` live mid-run (even during an active pause) applies immediately without pressing Stop.
- **`Interval Shapes` Think Times (`src/template.html`, `js/app.js`):**
  - Added **`7s`** and **`4s`** presets (`30s · 20s · 15s · 10s default · 7s · 4s`).
- **`Find by Ear` Defaults & Think Times (`src/template.html`, `js/app.js`):**
  - Defaulted **Note Pool** to **`All 12`** and **`Yellow String` (`String Hint`)** to **checked** (with `Prefer D–G–B` enabled).
  - Updated Think Time presets: removed `30s` and added **`5s`** (`20s · 15s · 10s default · 5s`).

---

## v13 — December 9, 2026 *(Archived in `v13-backup/`)*

### Drill Overhauls & Register Normalization
- **`One Note` Pacing, String Focus, Manual Mode & Note Pause (`src/template.html`, `js/audio.js`, `js/app.js`):**
  - Replaced BPM slider/terminology with 4 exact-second speed presets: `Very Slow (7s)`, `Slow (5s)` *(default)*, `Fast (3s)`, `Very Fast (1s)`.
  - Added `All 6 | D–G–B` string focus toggle, `Auto | Manual` mode (default `Auto`; `Manual` finishes the current note's strings and waits for `Next Note →` / `N` / `Enter`), and `Note Pause` dropdown (`Off (0s)`, `3s`, `5s`, `10s` *(default)*, `15s`, `20s`) with live countdown and 2-second entry cue.
- **`Interval Shapes` & `Find by Ear` Pacing, Manual Mode & Yellow String Hint (`src/template.html`, `js/app.js`):**
  - Replaced think-time sliders with `Auto | Manual` mode + 4 slower presets (`30s`, `20s`, `15s`, `10s`, with `10s` fastest).
  - Added `♪ Replay Root` to `Interval Shapes`; in Manual mode, `Space` replays pitch without advancing, `R` reveals, and `N` / `Enter` advances.
  - Added optional **String Hint (`Yellow String`)** toggle to `Find by Ear` with `Prefer D–G–B | Pure Random` bias while hunting; all exact-octave positions still reveal at the end (with the hinted string spot highlighted in amber).
- **Chord-Tone Ear Quiz Register Balance & Tab 2 Default (`js/theory.js`, `js/app.js`, `src/template.html`):**
  - Normalized all 12 keys (`I7` & `i7`) so every bass root sits in `D2–Db3` (`MIDI 38–49`), every 4-note Rhodes voicing folds smoothly into `Eb3–D4` (`MIDI 51–62`, eliminating the muddy `A7` octave cliff), and every target guitar pitch sits in `E4–Eb5` (`MIDI 64–75`), guaranteed at least 2 semitones above the highest chord note.
  - Made `Chord-Tone Quiz` the default drill when opening Tab 2.

### 3-Foot Ergonomics & Bug Fixes
- **Desktop Focus View (`F`) & Larger Visual Targets (`src/template.html`, `styles.css`, `js/fretboard.js`, `js/app.js`):**
  - Added `Focus (F)` button & `F` shortcut on desktop to collapse top controls (keeping a quick `▶ Play` button visible), enlarged desktop 12-bar grid cells (`42px`), beat dots (`34px`), loop-range left accent border, and fretboard dot radii/labels (`+1px`) while preserving the `36px` top padding.
  - Added Tab 2 keyboard shortcuts (`1–9` quiz answers, `N`/`Enter` next, `R` reveal, `Space` replay in Manual mode) documented in `⌨ Shortcuts`.
- **Verified v12 Bug Fixes (`js/theory.js`, `js/licks.js`, `js/audio.js`, `js/fretboard.js`, `js/app.js`, `styles.css`):**
  - Prevented `getEffectiveEventBeat()` from swinging straight licks containing 16th-note subdivisions (`cliche_page_b5_cascade`).
  - Fixed Tab 4 enharmonic sharp/flat spelling across all 12 keys (`shouldUseFlatsForScaleOrArp`).
  - Auto-enabled `Extensions` checkbox when switching to extended Tab 1 blues styles (`Smooth`, `Gritty`, `Minor Modern/Jazz`).
  - Preserved user-selected Shuffle/Straight feel on Tab 3 key changes (`loadSelectedLick(false)`).
  - Connected Tab 3 lead vibrato LFO to both `osc1` and `osc2` (scaled by `harmonicMult`) to eliminate detune beating.
  - Classified Tab 3 chord extensions (`9`, `13`, `#9`, `b9`) with magenta coloring instead of neutral passing gray.
  - Fixed Straight-8th bass fretboard open-E approach fixup and ported all 8 bass walk types into `buildBarBassPlan`.
  - Added Karplus-Strong PCM buffer cache (`ksCache`) in `audio.js` to prevent synchronous frame spikes during `Play Scale / Play Arp`.
  - Added `onEpoch` race guard in `One Note`, reset auto-repeat timer on manual `Find by Ear` Replay, cached `buildScalesFretboardPayload()`, and removed dead `state.drillKey` & unused `.drill-banner`/`.fretboard-tip` CSS.
- **Explicit Policy Update (`HANDOFF.md`):** Documented that touch-to-play on mobile Guitar/Bass fretboards is **intentionally OFF** (non-negotiable).

---

## v12 — December 9, 2026 *(Archived in `v12-backup/`)*

### Added
- **Tab 3 `Echo` (Call & Response) Audio Mode (`src/template.html`, `styles.css`, `js/audio.js`, `js/app.js`):**
  - Added `Echo` between `Lick + Band` and `Band Only` (also included in the `M` hotkey cycle).
  - Alternates `LISTEN (CALL)` (Lick + Band) → `YOUR TURN (ECHO)` (Band Only with emerald status pill & TAB border highlight); runs 1 Call + 1 Response when Loop is off, or alternates continuously when Loop is on.
- **Tab 2 `Chord-Tone Ear Quiz` (`src/template.html`, `styles.css`, `js/theory.js`, `js/audio.js`, `js/app.js`):**
  - New 5th drill pill (`Chord-Tone Quiz`) that plays a sustained **FM Rhodes + Bass `I7` or `i7` chord** followed by a single clean guitar tone above it and asks you to identify its harmonic degree (`Core 4` chord tones or `Blues Palette (8)`).
  - Includes all 12 fixed keys + `Random Key`, `♪ Hear Chord`, automatic over-the-chord melodic **Resolution**, post-answer **A/B Compare**, live `0–12` fretboard shape reveal, and session score.

### Fixed & Hardened
- **Web Audio Engine Hardening (`js/audio.js`, `js/app.js`):**
  - Added a scheduler stall/resync guard in `_scheduler()` plus `AudioContext.resume()` on `visibilitychange` so Android timer throttling or background tabs never trigger a burst of past-timestamped beats or silent playback.
  - Added replaceable transport buses with an `18ms` fade-out on `Stop` so already-scheduled groove or lick notes stop cleanly without cutting off standalone audition notes.
  - Added a transparent master `DynamicsCompressorNode` safety limiter before `ctx.destination` to prevent digital clipping on hot lick double-stops or overlapping chords.
  - Added `outputLatency`/`baseLatency` visual timing offset to `_scheduleUiTimeout()` so beat dots, chord switches, and TAB playheads stay synced with heard audio.
  - Moved Tab 2 `One Note (All 6)` metronome and Tab 4 `♪ Play Scale / ♪ Play Arp` sweeps onto the sample-accurate Web Audio clock (eliminating `setInterval`/`setTimeout` audio jitter).
  - Fixed `updateDroneRoot()` frequency glide by anchoring with `cancelScheduledValues` + `setValueAtTime` before `exponentialRampToValueAtTime`.
  - Remapped swung `.67` lick offbeats ↔ straight `.5` offbeats in both audio (`js/audio.js`) and SVG TAB (`js/app.js`) when toggling `Shuffle | Straight` in Tab 3 (while preserving true triplets and 16ths).
  - Decoupled Tab 3 Lick Band and Tab 4 Vamp from Tab 1's backing mix mute checkboxes so muting Keys/Bass/Drums in Tab 1 never silently mutes other tabs.
- **Theory, Desktop & Mobile Polish (`js/theory.js`, `js/licks.js`, `js/app.js`, `styles.css`):**
  - Fixed desktop hotkey focus bug so `Space` and single-key shortcuts continue working right after adjusting range sliders, clicking checkboxes, or choosing from `<select>` dropdowns.
  - Fixed phone-landscape horizontal overflow when the Bass Fretboard is enabled (`#bassFretboardHost svg { min-width: 0 }`).
  - Fixed Vamp bass/chord interval clashes for `Sus4`, `Aug`, `Dim`/`Dim7`, `Maj`/`Maj7`/`Maj9`, and `Harmonic Minor` (now vamps a pure minor triad with clash-free bass walk).
  - Updated stale `"23 curated"` comment in `js/licks.js` to `33`.

---

## v11 — December 8, 2026 *(Archived in `v11-backup/`)*

### Changed & Upgraded
- **2-Op FM Rhodes Backing Keys (`js/audio.js`):** Replaced basic triangle e-piano with a warm 2-operator FM Rhodes featuring bell-tine transient (`7×`), subtle 7ms chord roll, gentle `4.5 Hz` tremolo, and subtle room reverb send.
- **Smooth Vintage Blues Bass (`js/audio.js`):** Soft `20ms` attack, warm `480 Hz → 200 Hz` lowpass envelope, and light sawtooth body blend (`0.10`) so bass supports the groove smoothly without harsh pluck punch.
- **Upgraded DSP Drums (`js/audio.js`):** Replaced white-noise hi-hat with a **6-oscillator metallic FM bronze hi-hat**, upgraded snare to dual-shell resonance + shaped snare-wire rattle, and added beater transient to kick.
- **Calibrated Loudness & Room Glue (`js/audio.js`):** Added a `0.38s` procedural warm wood-room ConvolverNode (`14%` wet) and routed the backing band through a `-2.5 dB` (`0.75×`) trim bus matching v10's overall baseline loudness (preserving the +20% `♪ Hear Chord` audition level).
- **Karplus-Strong Clean Guitar (`js/audio.js`):** Physical-modeled vibrating string synthesis (fractional-delay exact pitch, pick-position comb notch, woody `195 Hz` body resonance) powering Fretboard clicks, Tab 2 Drills (`One Note`, `Interval Shapes`, `Find by Ear`, `Interval Ear Quiz`), and Tab 4 `♪ Play Scale / ♪ Play Arp`. Tab 3 `Blues Phrasing` lead voices (`Warm Amp | Clean | Rhodes`) remain untouched for smooth bends, curls, slides, and vibrato.

---

## v10 — December 8, 2026 *(Archived in `v10-backup/`)*

### Changed & Added
- **Disable Touch-to-Play on Fretboards (`js/fretboard.js`, `js/app.js`):**
  - Both Guitar (`FretboardView`) and Bass (`BassFretboardView`) ignore `ev.pointerType === "touch"` (no stray notes, no `preventDefault()` scroll hijack on Android/iOS), while desktop mouse clicks stay instant.
  - Tab 3 SVG TAB notes use `click` on touch so scrolling over TAB doesn't trigger stray notes.
- **`♪ Hear Chord` Button Only — +20% Volume (`js/audio.js`):**
  - Boosted `playChordAudition()` gain by +20% only; all backing groove/mix levels remain untouched.
- **Global `⌨ Shortcuts` Popover (`src/template.html`, `styles.css`, `js/app.js`):**
  - Replaced `#fretboardTip` text line with a compact **`⌨ Shortcuts`** pill at the top-right of the fretboard header; opens on hover, click, or `?` showing only shortcuts for the active tab (auto-hidden on touch devices).
- **Tab 2 Overhaul — Renamed to `Drills` (`src/template.html`, `styles.css`, `js/theory.js`, `js/audio.js`, `js/fretboard.js`, `js/app.js`):**
  - Removed old `Chord Tones` and `Any Note Name` quizzes; separated the always-visible 4-way Drill Switcher and active Drill/Quiz stage outside collapsible settings for effortless mobile portrait use.
  - **`One Note (All 6 Strings)`:** Metronome fretboard warmup (`35–100 BPM`, default `50 BPM`), `Circle of 4ths | Random | Single Note`, `Naturals (7) | All 12`, `Up (E→e) | Up & Back`, `Show Guide | Flash on Beat | Hidden`, toggleable **Reference Note** ear-check, 2-beat `Next up` breather, frets `1–12`.
  - **`Interval Shapes`:** Orange Root anchor (`E & A` or `E–A–D–G`) + Root audio cue, `Blues Core` or `All Intervals`, `10.0s` default think timer (`2.0s–15.0s`), reveals closest playable shapes & plays `Root → Target`.
  - **`Find by Ear`:** Plays a clean guitar tone (`Naturals` or `All 12`), optional 2.5s auto-repeat + `♪ Replay`, `10.0s` default timer or manual `Next` / `Reveal`, reveals Note Name + exact-octave spots on frets `0–12`.
  - **`Interval Ear Quiz`:** 4 progressive levels (`Core 3`, `Blues`, `Major`, `All 12`), single **Root Context** dropdown (all 12 fixed roots + `Random Root`), `Harmonic | Melodic | Both` (identical durations inside `Both`), `Direction: Up | Down | Mixed` (`Down` = `Target → Root`), `Span: 1 Oct | +1 Oct | Mixed` (compound intervals anchored on Low E `0–11`), automatic melodic **Resolution**, post-answer **A/B Compare**, live fretboard shape flash, and session score.
- **New Tab 4 — `Scales & Arpeggios` (`src/template.html`, `styles.css`, `js/theory.js`, `js/audio.js`, `js/fretboard.js`, `js/app.js`):**
  - `View: Scales | Arpeggios` switch covering all **12 keys**, **12 scales & modes** (Pentatonic, Blues, all 7 Major Modes with Natural-Minor-based minor-mode phrasing, Harmonic Minor), and **14 arpeggios** (Major/Minor/Sus4/Dim/Aug triads, Dom 7, **`Dom 7 Blues (1 b3 3 5 b7)`**, Maj 7, Min 7, m7b5, Dim 7, Dom/Maj/Min 9).
  - Exact in-position **Box 1–5** (relative minor box alignment across major/minor + dual-octave open-string support) with `Hide Out` and strict-adjacent **`+ Prev` / `+ Next`** checkboxes (never repeats disconnected octaves).
  - Arpeggio **3-String Sets** (`All 6 | G-B-e | D-G-B | A-D-G | E-A-D`) + **`Ghost Scale`** dashed pentatonic overlay.
  - 2-line info card with color-coded Note+Interval pills & plain-English formula/parent-scale description (line 2 auto-hides in Phone Landscape).
  - Seamless live `Vamp` (all 12 keys & chord qualities) / `Drone` (Root+5th pad) backing that stays running while switching boxes or scales, plus `♪ Play Scale / ♪ Play Arp` ascending & descending sweep with live fretboard spotlight ring.

---

## v9 — December 8, 2026 *(Archived in `v9-backup/`)*

### Changed & Added
- **Personalized Title:** Updated app heading and browser `<title>` to **`Mike's 12-Bar Blues Chord-Tone Trainer`**.
- **Tab 2 Renamed & Focused `0–12` Fret Neck (`src/template.html`, `js/fretboard.js`, `js/app.js`):**
  - Renamed Tab 2 button from `D / G / B Reflex Drill` to **`Interval & Note Drill`**.
  - Added `FretboardView.setMaxFret(n)` so Tab 2 renders a spacious, naturally tapered **`0–12` fret** neck across the full fretboard width (with inlays at frets 3, 5, 7, 9, and double-dot 12), while Tabs 1 and 3 keep the full `0–17` neck.
- **Automatic Phone-Landscape Playing Layout (`styles.css`, `js/app.js`):**
  - Scoped strictly to `@media (max-height: 540px) and (pointer: coarse)` so Windows PC desktops (`pointer: fine`) and Galaxy Tablets (`height > 540px`) are completely unaffected.
  - Auto-collapses controls on entering phone landscape (via `matchMedia` listener on load & rotation) and restores expanded controls when rotating back; quick `▶ Play` appears neatly beside `Controls ▾` whenever controls are collapsed.
  - Fits the single top row (`Controls ▾`, `▶ Play`, 3 Mode Tabs), slim 1-line chord/beat status + `Loop Range` + `Focus Prompt`, **2×6 12-bar chord grid**, and **full `0–17` fretboard** all on screen together inside ~340–350px usable phone-landscape height.
  - Touch tablets (`@media (pointer: coarse)`) also get the optional `Controls ▴` toggle (expanded by default) without affecting mouse desktops.

---

## v8 — December 8, 2026 *(Archived in `v8-backup/`)*

### Added & Improved
- **Single Self-Contained Universal `12BarBluesTrainer.html` (`src/template.html`, `build.ps1`):**
  - Clean modular source files (`src/template.html`, `styles.css`, `js/{theory,licks,audio,fretboard,app}.js`) remain easy to edit, while `build.ps1` compiles everything cleanly into one standalone UTF-8 `12BarBluesTrainer.html` with zero external `<link>` or `<script src>` dependencies.
  - Copy just that single file to any Windows PC, Android phone/tablet, or Mac — works 100% offline in Chrome, Edge, Samsung Internet, or Safari.
- **Touch-Friendly 2-Tap `Loop Range` Button:**
  - Compact `Loop Range` button placed directly beside `Focus Prompt` in the bar-grid header (zero extra vertical rows).
  - Flow: tap **`Loop Range`** → changes to active **`Pick Start Bar…`** → tap start bar → **`Pick End Bar…`** → tap end bar → loops `[min..max]` cleanly and reveals `Clear Bar Loop`. Tap `Loop Range` again (or press `Esc`) to cancel. Desktop `Shift-click` continues working identically.
- **Screen Wake Lock API (`navigator.wakeLock`):**
  - Automatically keeps phone/tablet displays awake during Jam playback, Tab 3 Lick playback, and D/G/B Reflex Drills, re-acquires on tab return (`visibilitychange`), and releases immediately on Stop. Safely guarded with `try/catch` so unsupported environments fail silently without prompts or errors.
- **Snappy Touch Taps & Touch-Only Target Sizing (`styles.css`):**
  - Added `touch-action: manipulation` across buttons, bar cells, toggle chips, and fretboard/TAB SVGs to eliminate mobile double-tap zoom delay on rapid taps.
  - Added `@media (pointer: coarse)` sizing (`min-height: 36px` buttons/chips/selects, `42px` bar cells) that activates **only** on touchscreens — zero visual change on Windows mouse desktops.
- **Smart Mobile/Tablet Framing & Auto-Center Fret Scroll:**
  - Inside `@media (max-width: 960px)`: sets `#fretboardHost svg, #bassFretboardHost svg { min-width: 760px; }` and `#tabSvgHost svg { min-width: 740px; }` so S25 Ultra landscape and Galaxy Tablets show the entire `0–17` neck without sideways scrolling, with smooth touch scroll on narrow screens.
  - Added `scrollFretboardToClamp()` in `js/app.js`, which runs **only** when the fretboard container is horizontally scrollable (complete no-op on desktop) to automatically center the active Position Clamp zone (`4–8`, `7–11`, `12–17`, etc.) on portrait phones.
  - Added a portrait-only (`<= 680px`) **`Controls ▴` + quick `▶ Play`** bar (`display: none` above `680px`) so phone users can collapse the top controls and keep the 12-bar grid + fretboard cleanly in view.

---

## v7 — December 8, 2026 *(Archived in `v7-backup/`)*

### Added & Changed
- **Extended Neck to Fret 17 (`0–17`):**
  - Updated `MAX_FRET` to `17` across guitar and bass fretboards, custom Min/Max fret dropdowns, and `Full` clamp preset.
  - Softened fret taper slightly (`0.962` → `0.968`) and added the 17th-fret inlay dot and bold marker so upper frets stay spacious and readable from 3 feet away.
  - Added a 1-click **`12–17`** Position Clamp preset right beside `10–14` for upper-octave soloing.
- **Opt-In 4-String Bass Fretboard (`G – D – A – E`, default OFF):**
  - Controlled by a clean **`Show Bass Fretboard (G – D – A – E)`** checkbox placed **outside and directly underneath** the guitar fretboard box (zero extra height/clutter when Off).
  - Shares the exact `1220px` width, nut position, and `0–17` tapered fret coordinates as the guitar neck so every fret aligns pixel-for-pixel vertically.
  - **Live Yellow Highlight (`#fde047`) + Dim Bar Path:** Shows the current bar's bass pattern softly underneath and illuminates the exact sounding bass note in bright yellow — synced to both **Shuffle** (4 walking beats) and **Straight** (6 eighth-note pocket hits) across both Tab 1 and Tab 3 (even if Bass is muted in Backing Mix, so you can play along on a real bass).
  - **`Fretted Box | Open Low` Toggle:** Switchable live on the fly between movable low-to-mid bass boxes (never above fret 10) and open-string `0–5` blues bass positioning.
  - **1-Line Bass Formula Readout + `Intervals | Notes` Sync:** Displays the active bar's bass steps (`1: A (R)`, `2: C# (3)`, `3: E (5)`, `4: C# (→D)`) and follows your existing `Labels: Intervals | Notes` toggle automatically. Clicking any bass fret auditions that bass pitch.
- **Chrome GPU Tile-Seam Fix (Fret 7 Clipping):** Restricted `.fretboard-wrap` `overflow-x: auto` to narrow screens (`<= 960px`), added `overflow: visible; shape-rendering: geometricPrecision` on both SVGs, and shifted `padLeft` (`78 → 64`) on both necks so Fret 7's larger circles stay well clear of the SVG 50% midpoint across zoom levels.
- **Entry File Renamed:** Renamed main launch file from `index.html` to **`12BarBluesTrainer.html`** going forward (earlier backups `v1-backup/` … `v6-backup/` preserved untouched as `index.html`).

---

## v6 — December 8, 2026 *(Archived in `v6-backup/`)*

### Improved & Added
- **Singing Electric-Guitar Sustain (`js/audio.js`):** Replaced the instant plucked Attack-Decay envelope on Tab 3 lick playback with a warm singing **ADSR envelope** (holding ~68% → 54% body across 86% of the note duration with an 85ms smooth release tail and `1.12x` legato ring) so bends, quarter-step curls, and vibrato sing and connect naturally instead of sounding staccato.
- **3-Way `Lead Tone` Selector (`Warm Amp | Clean | Rhodes`) in Tab 3:** Affects **only** the Tab 3 lead voice (backing band and Tabs 1/2 stay untouched):
  - **`Warm Amp` (default):** Soft-clip tube saturation (`WaveShaperNode`) + guitar cabinet mid-warmth (`1050 Hz`) + cabinet lowpass roll-off (`2950 → 1850 Hz`).
  - **`Clean`:** Smooth zero-grit hollowbody blend (`triangle` + `sine`).
  - **`Rhodes`:** Warm electric-piano bell lead voice with continuous pitch bends.
- **Live `Lick Vol` Slider (`0%–150%`, default `100%`) in Tab 3:** Adjusts lead lick volume relative to the backing rhythm track in real time.
- **10 New Classic Turnarounds (`js/licks.js` — 16 Turnarounds total, 33 licks overall):**
  - *Ascending Chromatic Climb*, *Chicago / T-Bone Harmonic 6ths Walkdown*, *Delta / Robert Johnson Inner-Voice Split*, *SRV Boogie Shuffle Walk-Up*, *B.B. King Bend-and-Stop*, *Page / Rock-Blues Double-Stop Bend*, *Jump-Blues V9 Horn-Section Stab*, *Jazz-Blues Chromatic Enclosure*, *Funk-Blues Syncopated Straight*, and *Gritty b5 Blue-Note Crunch*. All auto-transpose cleanly inside frets `1–15` across all 7 keys.
- **Clearer Top-Right Mode Tab Buttons (`styles.css`):** Styled `12-Bar Jam & Target`, `D / G / B Reflex Drill`, and `Blues Phrasing & Turnarounds` as 3 distinct gap-separated clickable buttons with visible surfaces, borders, readable text, and crisp hover states.

---

## v5 — December 8, 2026 *(Archived in `v5-backup/`)*

### Added
- **Tab 3 — `Blues Phrasing & Turnarounds` (`js/licks.js`, `js/audio.js`, `js/fretboard.js`, `js/app.js`):**
  - **23 curated blues phrasing cells across 5 categories:** `I7 Openings` (4), `I7 → IV7` (4), `IV7 → I7` (4), `Turnarounds` for Bars 11–12 → Bar 1 (6), and `Rock-Blues Clichés` (5 Hendrix/SRV/Page inspiration licks).
  - **Auto-transposes across all 7 keys (`A, E, G, B, C, D, Bb`)** cleanly inside frets `1–15` using movable root anchors.
  - **3 Playback Modes (`M` hotkey):** `Lick Only` (naked), `Lick + Band` (over automatic 2-bar or 4-bar chord context, with breathing bar on turnarounds), and `Band Only` (your turn).
  - **Articulated Web Audio Guitar Voice:** Smooth continuous pitch bends (`7b9`), quarter-step `b3` curls (`5^`), slides (`/6`), legato hammer-ons/pull-offs (`h6`, `p5`), double-stops, and delayed vocal vibrato (`~`).
  - **Interactive 6-Line SVG TAB + Synced Fretboard:** Beat counts above `e|`, Tab-1 chord-tone colors on landing notes, live bright active note pill + subtle vertical column playhead bar, click-any-note or `←`/`→` note stepping while paused, `65% | 80% | 100%` speed presets + BPM slider, `Loop`, optional 1-bar `Count-In` (default Off), `[` / `]` lick cycling, and a quiet 1-line TAB symbol key.
- **`Hide Others` String Filter Toggle (Tab 1):** Compact checkbox next to `Strings` (`checked` by default, auto-disabled while `All` is selected). Completely hides notes on unselected strings when `D-G-B`, `D-G-B-e`, or `G-B-e` is active; unchecking restores the softly dimmed view.

### Changed
- **Top Window Spacing (`styles.css`):** Increased `.app-shell` top padding from `28px` to **`36px`**.

---

## v4 — December 8, 2026 *(Archived in `v4-backup/`)*

### Improved & Fixed
- **Zero Dropped Fretboard & Bar Clicks During Playback (`js/fretboard.js`, `js/app.js`):**
  - Replaced full-SVG teardown (`innerHTML = ""`) on every beat with a **persistent `<svg>`** whose wood neck, fret wires, and 96 click hitboxes stay permanently mounted while only the dynamic markers layer updates when state actually changes.
  - Switched fret audition from `click` (waits for `mouseup`) to **`pointerdown`** for instant, low-latency tapping even right across a beat or chord change.
  - Updated the 12-bar grid to toggle `.current` / `.in-loop` classes in place during playback instead of rebuilding all 12 bar buttons on every beat.
- **4-Second `♪ Hear Chord` Sustain (`js/audio.js`):** Extended `playChordAudition()` from ~2.3s to **4.0 seconds** (Rhodes `4.0s`, bass root `3.4s`) for unhurried ear-training against your guitar.
- **Top Window Spacing (`styles.css`):** Increased `.app-shell` top padding from `12px` to **`28px`** so the app sits comfortably lower below Chrome's bookmarks toolbar.

---

## v3 — December 8, 2026 *(Archived in `v3-backup/`)*

### Added
- **4 Additional Blues Keys (`B`, `C`, `D`, `Bb`)** alongside `A, E, G` (7 keys total) across all 7 Major & Minor Blues styles and the D/G/B Reflex Drill, complete with enharmonically accurate chord spellings and ergonomic default position clamps (`A: 4–8`, `E: 0–4`, `G: 2–6`, `B: 6–10`, `C: 7–11`, `D: 9–13`, `Bb: 5–9`).
- **True Straight-8th Blues-Rock Groove (`js/audio.js`):** Fixed the `Straight` feel so it no longer sounds half-swung. Replaced shuffle piano pushes and jazz walking bass with grounded straight Rhodes comping, a straight-8th blues-rock bass pocket (`1, & of 2, 3, & of 3, 4, & of 4`), and straight-8th drums with a locked `& of 3` kick push. (`Shuffle` remains unchanged.)
- **1-Bar Count-In (`Count-In` checkbox, default OFF):** Plays 4 crisp wooden stick clicks (`1 – 2 – 3 – 4`) with an amber `COUNT-IN` badge and beat dots once before playback begins, then drops cleanly into Beat 1 on the exact sample-accurate clock.
- **String Focus Filter (`All | D-G-B | D-G-B-e | G-B-e`):** Dims unselected strings and their markers on the fretboard in Jam Mode so you can isolate your target string groups while soloing over full 12-bar changes.
- **`♪ Hear Chord` Audition Button (`C` hotkey):** Small button inside the `NOW PLAYING` bar that rings a warm ~2.3s Rhodes + bass voicing of the selected bar on demand (ideal for paused ear-training against your guitar).
- **On-Demand `Focus Prompt` Constraints:** Small `Focus Prompt` button in the bar-grid header (hidden by default — zero extra height until clicked). Opens a slim 1-line teacher constraint strip tailored to Major vs. Minor Blues with `↻ Next` and `✕` controls.

### Kept Intentionally Simple
- **No `localStorage` persistence:** Always opens cleanly on defaults.
- **No Auto-Hide or progress-tracking dashboards** (deferred by user choice).

---

## v2 — December 8, 2026 *(Archived in `v2-backup/`)*

### Changed & Added
- **Strictly Blues Focus:** Replaced the 2-button `Form` toggle with a single grouped **`Blues Style`** dropdown containing 7 12-bar blues progressions:
  - *Major Blues:* `Classic 12-Bar (I7 · IV7 · V7)`, `Quick-Change (IV7 in Bar 2)`, `Smooth Blues (I13 · IV9 · V9)`, `Gritty Blues (I7 · IV9 · V7#9)`.
  - *Minor Blues:* `Minor — Modern (i7 · iv7 · bVI7 · V7#9)` *(using `F7` / `C7` / `Eb7` on Bar 9)*, `Minor — Jazz / iiø–V (Bar 4 I7 · iiø7 · V7b9)`, `Minor — Modal (i7 · iv7 · v7)`.
- **3-Button `Fretboard Focus` (`Blues Targets` default, Choice B — Chord-Aware):**
  - Solid amber **`R`** and solid cyan **`b7`** as primary Beat-1 landing targets; smaller solid lavender **`5` / `b5`** anchor.
  - Emerald **`3` / `b3`** adapts by blues chord function: **hollow dashed** on Major-blues `I7`/`I13` & `V7`/`V9`/`V7#9` and Minor-blues `V7#9`/`V7b9` & Bar-4 `I7` (flavor / passing / leading tone); **smaller solid** on Major-blues `IV7`/`IV9` (key's 6th); **full solid** on all minor/half-diminished `b3`s and Minor-blues `bVI7` (where the `3rd` is the key tonic).
  - Kept `All Chord Tones` and `Guide Tones Only` intact.
- **`Extensions (9/13/#9)` Checkbox (default OFF):** Opt-in orchid marker for chord extensions (`9`, `13`, `#9`, `b9`), automatically enabled only on styles containing extended chords.
- **3-Way `Lookahead` Control (`Off | Beat 3 | Beat 4`, default OFF):** Replaced the Beat-4-only checkbox; `Beat 3` gives 2 full beats of runway (Beats 3–4), uses a calmer dashed rose ring, and targets real blues landings (`R` & `b7`, plus solid `b3`/`3`) in `Blues Targets` mode.
- **Clearer Ghost Minor Pentatonic:** Upgraded from faint hollow outlines to a more solid, higher-contrast slate gray (`r=8`, `rgba(148, 163, 184, 0.36)`).
- **Chord-Quality-Aware Audio:** Upgraded Rhodes voicings for `9`, `13`, `7#9`, `7b9`, `m7`, and `m7b5`, and updated the walking bassline to follow minor 3rds and `b5` properly.
- **Single-Screen Vertical Fit:** Trimmed panel padding/gaps so the entire UI including fret numbers `0–15` fits cleanly on 1440×980 without scrolling.

---

## v1 — December 8, 2026 *(Archived in `v1-backup/`)*

### Initial Prototype
- Single-screen offline dark-studio 12-Bar Blues Chord-Tone Trainer (`index.html`, `styles.css`, `js/theory.js`, `js/audio.js`, `js/fretboard.js`, `js/app.js`).
- **Mode 1 (12-Bar Jam & Target):** Keys `A, E, G`; Standard & Quick-Change 12-bar forms; Shuffle & Straight feels (`55–150 BPM`); lookahead Web Audio Rhodes/bass/drums/click engine; clickable 12-bar grid with Shift-click range looping; Position Clamp (`0–15` presets + custom dropdowns); `All Chord Tones` & `Guide Tones Only`; `Intervals` / `Notes`; `Ghost Minor Pentatonic`; `Beat-4 Lookahead`; `Hide Neck (Ear Mode)`; click-any-fret guitar pitch audition.
- **Mode 2 (D / G / B Reflex Drill):** Timed reflex trainer targeting only strings `D`, `G`, and `B` with Chord Tone or Any Note Name prompts and automatic visual + audio reveal.
