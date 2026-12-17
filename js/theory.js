(function () {
  "use strict";

  const GCT = (window.GCT = window.GCT || {});

  // Standard right-handed TAB string order: index 0 = high e (top), index 5 = low E (bottom)
  const STRINGS = [
    { index: 0, label: "e", fullName: "high e", openMidi: 64, pc: 4, gauge: 1.4 },
    { index: 1, label: "B", fullName: "B", openMidi: 59, pc: 11, gauge: 1.8 },
    { index: 2, label: "G", fullName: "G", openMidi: 55, pc: 7, gauge: 2.3 },
    { index: 3, label: "D", fullName: "D", openMidi: 50, pc: 2, gauge: 2.9 },
    { index: 4, label: "A", fullName: "A", openMidi: 45, pc: 9, gauge: 3.6 },
    { index: 5, label: "E", fullName: "low E", openMidi: 40, pc: 4, gauge: 4.3 },
  ];

  // Standard 4-string bass TAB order: index 0 = G (top), index 3 = E (bottom)
  const BASS_STRINGS = [
    { index: 0, label: "G", openMidi: 43, pc: 7, gauge: 2.8 },
    { index: 1, label: "D", openMidi: 38, pc: 2, gauge: 3.6 },
    { index: 2, label: "A", openMidi: 33, pc: 9, gauge: 4.4 },
    { index: 3, label: "E", openMidi: 28, pc: 4, gauge: 5.3 },
  ];

  // Natural low-to-mid movable fretted bass boxes per key (never above fret 10)
  const BASS_BOXES = {
    E: { min: 0, max: 4 },
    G: { min: 2, max: 6 },
    A: { min: 4, max: 8 },
    Bb: { min: 5, max: 9 },
    B: { min: 6, max: 10 },
    C: { min: 2, max: 6 },
    D: { min: 3, max: 7 },
  };

  const MAX_FRET = 17;

  const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

  function normPc(pc) {
    return ((pc % 12) + 12) % 12;
  }

  function pcToName(pc, preferFlats) {
    return (preferFlats ? FLAT_NAMES : SHARP_NAMES)[normPc(pc)];
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function getFretMidi(stringIndex, fret) {
    return STRINGS[stringIndex].openMidi + fret;
  }

  function getBassFretMidi(stringIndex, fret) {
    return BASS_STRINGS[stringIndex].openMidi + fret;
  }

  // Picks the most ergonomic 4-string bass (stringIndex, fret) for a pitch class
  // within either "box" (key's natural movable low-mid box) or "open" (0..5 open-friendly).
  function pickBassRootSpot(rootPc, keyName, bassPosMode) {
    const pc = normPc(rootPc);
    const isOpen = bassPosMode === "open";
    const box = isOpen ? { min: 0, max: 5 } : (BASS_BOXES[keyName] || BASS_BOXES.A);
    const allowedStrings = isOpen ? [3, 2, 1] : [3, 2, 1];
    let best = null;
    let bestScore = Infinity;

    for (const sIdx of allowedStrings) {
      const openMidi = BASS_STRINGS[sIdx].openMidi;
      for (let f = 0; f <= MAX_FRET; f++) {
        const midi = openMidi + f;
        if (midi % 12 !== pc) continue;
        let score = 0;
        if (isOpen) {
          if (f > 5) score += 20 + (f - 5) * 4;
          if (f === 0) score -= 2.5; // Favor open E0 / A0 / D0 in Open Low mode
          score += (3 - sIdx) * 1.6 + f * 0.4; // Prefer lower strings & lower frets
        } else {
          if (f < box.min) score += (box.min - f) * 5;
          else if (f > box.max) score += (f - box.max) * 5;
          if (f === 0 && box.min > 0) score += 4; // Keep fretted box closed when movable
          score += (3 - sIdx) * 1.4 + Math.abs(f - (box.min + 1)) * 0.35;
        }
        if (score < bestScore) {
          bestScore = score;
          best = { stringIndex: sIdx, fret: f, midi };
        }
      }
    }
    return best || { stringIndex: 3, fret: 5, midi: 33 };
  }

  // Maps a specific bass MIDI pitch (or pitch class if out of range) near the active box/anchor
  function pickBassNoteSpot(targetMidi, keyName, bassPosMode, anchorSpot) {
    const pc = normPc(targetMidi);
    const isOpen = bassPosMode === "open";
    const box = isOpen ? { min: 0, max: 5 } : (BASS_BOXES[keyName] || BASS_BOXES.A);

    // First look for exact MIDI match, falling back to +/- 12 if outside 4-string range
    const candidates = [];
    for (const s of BASS_STRINGS) {
      for (let f = 0; f <= MAX_FRET; f++) {
        const m = s.openMidi + f;
        if (m === targetMidi) {
          candidates.push({ stringIndex: s.index, fret: f, midi: m, exact: true });
        }
      }
    }
    if (candidates.length === 0) {
      for (const s of BASS_STRINGS) {
        for (let f = 0; f <= MAX_FRET; f++) {
          const m = s.openMidi + f;
          if (m % 12 === pc) {
            candidates.push({ stringIndex: s.index, fret: f, midi: m, exact: false });
          }
        }
      }
    }

    let best = candidates[0] || { stringIndex: 3, fret: 0, midi: 28 };
    let bestScore = Infinity;
    for (const c of candidates) {
      let score = c.exact ? 0 : Math.abs(c.midi - targetMidi) * 0.8;
      if (isOpen) {
        if (c.fret > 5) score += 12 + (c.fret - 5) * 3;
        if (c.fret === 0) score -= 1.8;
      } else {
        if (c.fret < box.min) score += (box.min - c.fret) * 4.5;
        else if (c.fret > box.max) score += (c.fret - box.max) * 4.5;
        if (c.fret === 0 && box.min > 0) score += 3.5;
      }
      if (anchorSpot) {
        score += Math.abs(c.fret - anchorSpot.fret) * 0.6;
        if (c.stringIndex === anchorSpot.stringIndex && Math.abs(c.fret - anchorSpot.fret) <= 2) {
          score -= 0.7; // Slight preference for smooth same-string half-step slides
        }
      }
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  // Builds the exact bassline plan for a bar (matching audio.js Shuffle & Straight grooves 1:1)
  function buildBarBassPlan(barObj, nextBarObj, feel, keyName, bassPosMode) {
    if (!barObj || !barObj.chord) return { chordName: "", steps: [] };
    const keyCfg = BLUES_KEYS[keyName] || BLUES_KEYS.A;
    const chord = barObj.chord;
    const nextChord = nextBarObj ? nextBarObj.chord : chord;
    const walkType = chord.bassWalk || "dom";
    let thirdStep = 4;
    let fifthStep = 7;
    let steadyFourthStep = 9;
    let straightBeat4Step = 10;
    let thirdRole = "3";
    let fifthRole = "5";
    let fourthRole = "6";
    let straightBeat4Role = "b7";

    if (walkType === "maj") {
      thirdStep = 4; fifthStep = 7; steadyFourthStep = 9; straightBeat4Step = 9;
      thirdRole = "3"; fifthRole = "5"; fourthRole = "6"; straightBeat4Role = "6";
    } else if (walkType === "sus4") {
      thirdStep = 5; fifthStep = 7; steadyFourthStep = 5; straightBeat4Step = 5;
      thirdRole = "4"; fifthRole = "5"; fourthRole = "4"; straightBeat4Role = "4";
    } else if (walkType === "aug") {
      thirdStep = 4; fifthStep = 8; steadyFourthStep = 12; straightBeat4Step = 4;
      thirdRole = "3"; fifthRole = "#5"; fourthRole = "R"; straightBeat4Role = "3";
    } else if (walkType === "min") {
      thirdStep = 3; fifthStep = 7; steadyFourthStep = 10; straightBeat4Step = 3;
      thirdRole = "b3"; fifthRole = "5"; fourthRole = "b7"; straightBeat4Role = "b3";
    } else if (walkType === "min_triad") {
      thirdStep = 3; fifthStep = 7; steadyFourthStep = 12; straightBeat4Step = 3;
      thirdRole = "b3"; fifthRole = "5"; fourthRole = "R"; straightBeat4Role = "b3";
    } else if (walkType === "halfdim") {
      thirdStep = 3; fifthStep = 6; steadyFourthStep = 10; straightBeat4Step = 3;
      thirdRole = "b3"; fifthRole = "b5"; fourthRole = "b7"; straightBeat4Role = "b3";
    } else if (walkType === "dim") {
      thirdStep = 3; fifthStep = 6; steadyFourthStep = 9; straightBeat4Step = 9;
      thirdRole = "b3"; fifthRole = "b5"; fourthRole = "bb7"; straightBeat4Role = "bb7";
    }

    const rootSpot = pickBassRootSpot(chord.rootPc, keyName, bassPosMode);
    const nextRootSpot = pickBassRootSpot(nextChord.rootPc, keyName, bassPosMode);

    // Match audio.js's exact pitch-class approach direction
    const audioRoot = chord.bassRoot;
    const audioNextRoot = nextChord.bassRoot;
    const chordChanges = audioNextRoot !== audioRoot;
    const approachDir = audioNextRoot > audioRoot ? -1 : 1; // matches nextRoot - 1 or nextRoot + 1
    const approachPc = normPc(nextChord.rootPc + approachDir);
    const approachTargetMidi = Math.max(28, nextRootSpot.midi + approachDir);

    function noteNameForPc(pc, role) {
      const found = chord.tones ? chord.tones.find((t) => t.pc === normPc(pc)) : null;
      if (found && role !== "app") return found.note;
      return pcToName(pc, keyCfg.preferFlats);
    }

    function makeStep(beatLabel, targetMidi, role, isApproach, anchor) {
      const spot = pickBassNoteSpot(targetMidi, keyName, bassPosMode, anchor || rootSpot);
      const pc = normPc(spot.midi);
      const note = noteNameForPc(pc, role);
      const nextNote = nextChord.tones && nextChord.tones[0] ? nextChord.tones[0].note : pcToName(nextChord.rootPc, keyCfg.preferFlats);
      const desc = isApproach ? `${note} (→${nextNote})` : `${note} (${role})`;
      return {
        beatLabel,
        pc,
        note,
        role,
        desc,
        isApproach: Boolean(isApproach),
        stringIndex: spot.stringIndex,
        fret: spot.fret,
        midi: spot.midi,
      };
    }

    function fixApproachStep(step) {
      if (chordChanges && step.pc !== approachPc) {
        const fixed = pickBassNoteSpot(28 + ((approachPc - 4 + 12) % 12), keyName, bassPosMode, nextRootSpot);
        step.stringIndex = fixed.stringIndex;
        step.fret = fixed.fret;
        step.midi = fixed.midi;
        step.pc = approachPc;
        step.note = pcToName(approachPc, keyCfg.preferFlats);
        const nextNote = nextChord.tones && nextChord.tones[0] ? nextChord.tones[0].note : pcToName(nextChord.rootPc, keyCfg.preferFlats);
        step.desc = `${step.note} (→${nextNote})`;
      }
      return step;
    }

    const rMidi = rootSpot.midi;

    if (feel === "shuffle") {
      const s0 = makeStep("1", rMidi, "R", false, rootSpot);
      const s1 = makeStep("2", rMidi + thirdStep, thirdRole, false, rootSpot);
      const s2 = makeStep("3", rMidi + fifthStep, fifthRole, false, s1);
      const s3 = chordChanges
        ? fixApproachStep(makeStep("4", approachTargetMidi, "app", true, nextRootSpot))
        : makeStep("4", rMidi + steadyFourthStep, fourthRole, false, s2);
      return { chordName: chord.name, steps: [s0, s1, s2, s3] };
    } else {
      // Straight-8th pocket (6 hits: 1, &2, 3, &3, 4, &4)
      const s0 = makeStep("1", rMidi, "R", false, rootSpot);
      const s1 = makeStep("2&", rMidi, "R", false, rootSpot);
      const s2 = makeStep("3", rMidi + fifthStep, fifthRole, false, rootSpot);
      const s3 = makeStep("3&", rMidi, "R", false, rootSpot);
      const s4 = makeStep("4", rMidi + straightBeat4Step, straightBeat4Role, false, s2);
      const s5 = chordChanges
        ? fixApproachStep(makeStep("4&", approachTargetMidi, "app", true, nextRootSpot))
        : makeStep("4&", rMidi + fifthStep, fifthRole, false, s4);
      return { chordName: chord.name, steps: [s0, s1, s2, s3, s4, s5] };
    }
  }

  // Smooth bass root in C2..B2 (MIDI 36..47)
  function bassRootForPc(pc) {
    return 36 + normPc(pc);
  }

  // Build warm, clash-free mid-register Rhodes voicings (~MIDI 48..70)
  function buildVoicing(rootPc, quality) {
    const pc = normPc(rootPc);
    if (quality === "13") {
      // Classic b7 - R - 3 - 13 shell (all 7 keys sit warmly in MIDI 48..69)
      const base = pc >= 2 ? 36 + pc : 48 + pc;
      return [base + 10, base + 12, base + 16, base + 21];
    }

    // Center base root in A2..Ab3 (45..56) so stacked intervals sit warmly in mid register
    const r = pc >= 9 ? 36 + pc : 48 + pc;

    if (quality === "7") {
      return [r + 4, r + 7, r + 10, r + 12];
    }
    if (quality === "9") {
      return [r + 4, r + 7, r + 10, r + 14];
    }
    if (quality === "7#9") {
      // Hendrix voicing: R - 3 - b7 - #9 (#9 always an octave+ above 3)
      return [r, r + 4, r + 10, r + 15];
    }
    if (quality === "7b9") {
      // Diminished upper structure: 3 - 5 - b7 - b9
      return [r + 4, r + 7, r + 10, r + 13];
    }
    if (quality === "m7") {
      return [r + 3, r + 7, r + 10, r + 12];
    }
    if (quality === "m7b5") {
      return [r + 3, r + 6, r + 10, r + 12];
    }
    return [r, r + 4, r + 7, r + 10];
  }

  function makeChord(name, rootPc, quality, bassWalk, coreSpecs, extSpecs) {
    const tones = coreSpecs.map(([offset, role, note]) => ({
      pc: normPc(rootPc + offset),
      role,
      note,
      isExtension: false,
    }));
    const extensions = (extSpecs || []).map(([offset, role, note]) => ({
      pc: normPc(rootPc + offset),
      role,
      note,
      isExtension: true,
    }));
    return {
      name,
      rootPc: normPc(rootPc),
      quality,
      isMinor: quality === "m7" || quality === "m7b5",
      bassWalk, // "dom" | "min" | "halfdim"
      tones,
      extensions,
      voicing: buildVoicing(rootPc, quality),
      bassRoot: bassRootForPc(rootPc),
    };
  }

  // Musically accurate chord library covering Major & Minor Blues in A, E, G, B, C, D, Bb
  const CHORDS = {
    // --- A chords ---
    A7: makeChord("A7", 9, "7", "dom", [
      [0, "R", "A"], [4, "3", "C#"], [7, "5", "E"], [10, "b7", "G"],
    ]),
    A9: makeChord("A9", 9, "9", "dom", [
      [0, "R", "A"], [4, "3", "C#"], [7, "5", "E"], [10, "b7", "G"],
    ], [[2, "9", "B"]]),
    A13: makeChord("A13", 9, "13", "dom", [
      [0, "R", "A"], [4, "3", "C#"], [7, "5", "E"], [10, "b7", "G"],
    ], [[9, "13", "F#"]]),
    "A7#9": makeChord("A7#9", 9, "7#9", "dom", [
      [0, "R", "A"], [4, "3", "C#"], [7, "5", "E"], [10, "b7", "G"],
    ], [[3, "#9", "C"]]),
    "A7b9": makeChord("A7b9", 9, "7b9", "dom", [
      [0, "R", "A"], [4, "3", "C#"], [7, "5", "E"], [10, "b7", "G"],
    ], [[1, "b9", "Bb"]]),
    Am7: makeChord("Am7", 9, "m7", "min", [
      [0, "R", "A"], [3, "b3", "C"], [7, "5", "E"], [10, "b7", "G"],
    ]),
    Am7b5: makeChord("Am7b5", 9, "m7b5", "halfdim", [
      [0, "R", "A"], [3, "b3", "C"], [6, "b5", "Eb"], [10, "b7", "G"],
    ]),

    // --- Bb chords ---
    Bb7: makeChord("Bb7", 10, "7", "dom", [
      [0, "R", "Bb"], [4, "3", "D"], [7, "5", "F"], [10, "b7", "Ab"],
    ]),
    Bb13: makeChord("Bb13", 10, "13", "dom", [
      [0, "R", "Bb"], [4, "3", "D"], [7, "5", "F"], [10, "b7", "Ab"],
    ], [[9, "13", "G"]]),
    Bbm7: makeChord("Bbm7", 10, "m7", "min", [
      [0, "R", "Bb"], [3, "b3", "Db"], [7, "5", "F"], [10, "b7", "Ab"],
    ]),

    // --- B chords ---
    B7: makeChord("B7", 11, "7", "dom", [
      [0, "R", "B"], [4, "3", "D#"], [7, "5", "F#"], [10, "b7", "A"],
    ]),
    B9: makeChord("B9", 11, "9", "dom", [
      [0, "R", "B"], [4, "3", "D#"], [7, "5", "F#"], [10, "b7", "A"],
    ], [[2, "9", "C#"]]),
    B13: makeChord("B13", 11, "13", "dom", [
      [0, "R", "B"], [4, "3", "D#"], [7, "5", "F#"], [10, "b7", "A"],
    ], [[9, "13", "G#"]]),
    "B7#9": makeChord("B7#9", 11, "7#9", "dom", [
      [0, "R", "B"], [4, "3", "D#"], [7, "5", "F#"], [10, "b7", "A"],
    ], [[3, "#9", "D"]]),
    "B7b9": makeChord("B7b9", 11, "7b9", "dom", [
      [0, "R", "B"], [4, "3", "D#"], [7, "5", "F#"], [10, "b7", "A"],
    ], [[1, "b9", "C"]]),
    Bm7: makeChord("Bm7", 11, "m7", "min", [
      [0, "R", "B"], [3, "b3", "D"], [7, "5", "F#"], [10, "b7", "A"],
    ]),
    Bm7b5: makeChord("Bm7b5", 11, "m7b5", "halfdim", [
      [0, "R", "B"], [3, "b3", "D"], [6, "b5", "F"], [10, "b7", "A"],
    ]),

    // --- C / C# chords ---
    C7: makeChord("C7", 0, "7", "dom", [
      [0, "R", "C"], [4, "3", "E"], [7, "5", "G"], [10, "b7", "Bb"],
    ]),
    C9: makeChord("C9", 0, "9", "dom", [
      [0, "R", "C"], [4, "3", "E"], [7, "5", "G"], [10, "b7", "Bb"],
    ], [[2, "9", "D"]]),
    C13: makeChord("C13", 0, "13", "dom", [
      [0, "R", "C"], [4, "3", "E"], [7, "5", "G"], [10, "b7", "Bb"],
    ], [[9, "13", "A"]]),
    Cm7: makeChord("Cm7", 0, "m7", "min", [
      [0, "R", "C"], [3, "b3", "Eb"], [7, "5", "G"], [10, "b7", "Bb"],
    ]),
    Cm7b5: makeChord("Cm7b5", 0, "m7b5", "halfdim", [
      [0, "R", "C"], [3, "b3", "Eb"], [6, "b5", "Gb"], [10, "b7", "Bb"],
    ]),
    "C#m7b5": makeChord("C#m7b5", 1, "m7b5", "halfdim", [
      [0, "R", "C#"], [3, "b3", "E"], [6, "b5", "G"], [10, "b7", "B"],
    ]),

    // --- D chords ---
    D7: makeChord("D7", 2, "7", "dom", [
      [0, "R", "D"], [4, "3", "F#"], [7, "5", "A"], [10, "b7", "C"],
    ]),
    D9: makeChord("D9", 2, "9", "dom", [
      [0, "R", "D"], [4, "3", "F#"], [7, "5", "A"], [10, "b7", "C"],
    ], [[2, "9", "E"]]),
    D13: makeChord("D13", 2, "13", "dom", [
      [0, "R", "D"], [4, "3", "F#"], [7, "5", "A"], [10, "b7", "C"],
    ], [[9, "13", "B"]]),
    "D7#9": makeChord("D7#9", 2, "7#9", "dom", [
      [0, "R", "D"], [4, "3", "F#"], [7, "5", "A"], [10, "b7", "C"],
    ], [[3, "#9", "F"]]),
    "D7b9": makeChord("D7b9", 2, "7b9", "dom", [
      [0, "R", "D"], [4, "3", "F#"], [7, "5", "A"], [10, "b7", "C"],
    ], [[1, "b9", "Eb"]]),
    Dm7: makeChord("Dm7", 2, "m7", "min", [
      [0, "R", "D"], [3, "b3", "F"], [7, "5", "A"], [10, "b7", "C"],
    ]),
    Dm7b5: makeChord("Dm7b5", 2, "m7b5", "halfdim", [
      [0, "R", "D"], [3, "b3", "F"], [6, "b5", "Ab"], [10, "b7", "C"],
    ]),

    // --- Eb chords ---
    Eb7: makeChord("Eb7", 3, "7", "dom", [
      [0, "R", "Eb"], [4, "3", "G"], [7, "5", "Bb"], [10, "b7", "Db"],
    ]),
    Eb9: makeChord("Eb9", 3, "9", "dom", [
      [0, "R", "Eb"], [4, "3", "G"], [7, "5", "Bb"], [10, "b7", "Db"],
    ], [[2, "9", "F"]]),
    Ebm7: makeChord("Ebm7", 3, "m7", "min", [
      [0, "R", "Eb"], [3, "b3", "Gb"], [7, "5", "Bb"], [10, "b7", "Db"],
    ]),

    // --- E chords ---
    E7: makeChord("E7", 4, "7", "dom", [
      [0, "R", "E"], [4, "3", "G#"], [7, "5", "B"], [10, "b7", "D"],
    ]),
    E9: makeChord("E9", 4, "9", "dom", [
      [0, "R", "E"], [4, "3", "G#"], [7, "5", "B"], [10, "b7", "D"],
    ], [[2, "9", "F#"]]),
    E13: makeChord("E13", 4, "13", "dom", [
      [0, "R", "E"], [4, "3", "G#"], [7, "5", "B"], [10, "b7", "D"],
    ], [[9, "13", "C#"]]),
    "E7#9": makeChord("E7#9", 4, "7#9", "dom", [
      [0, "R", "E"], [4, "3", "G#"], [7, "5", "B"], [10, "b7", "D"],
    ], [[3, "#9", "G"]]),
    "E7b9": makeChord("E7b9", 4, "7b9", "dom", [
      [0, "R", "E"], [4, "3", "G#"], [7, "5", "B"], [10, "b7", "D"],
    ], [[1, "b9", "F"]]),
    Em7: makeChord("Em7", 4, "m7", "min", [
      [0, "R", "E"], [3, "b3", "G"], [7, "5", "B"], [10, "b7", "D"],
    ]),
    Em7b5: makeChord("Em7b5", 4, "m7b5", "halfdim", [
      [0, "R", "E"], [3, "b3", "G"], [6, "b5", "Bb"], [10, "b7", "D"],
    ]),

    // --- F chords ---
    F7: makeChord("F7", 5, "7", "dom", [
      [0, "R", "F"], [4, "3", "A"], [7, "5", "C"], [10, "b7", "Eb"],
    ]),
    F9: makeChord("F9", 5, "9", "dom", [
      [0, "R", "F"], [4, "3", "A"], [7, "5", "C"], [10, "b7", "Eb"],
    ], [[2, "9", "G"]]),
    "F7#9": makeChord("F7#9", 5, "7#9", "dom", [
      [0, "R", "F"], [4, "3", "A"], [7, "5", "C"], [10, "b7", "Eb"],
    ], [[3, "#9", "Ab"]]),
    "F7b9": makeChord("F7b9", 5, "7b9", "dom", [
      [0, "R", "F"], [4, "3", "A"], [7, "5", "C"], [10, "b7", "Eb"],
    ], [[1, "b9", "Gb"]]),
    Fm7: makeChord("Fm7", 5, "m7", "min", [
      [0, "R", "F"], [3, "b3", "Ab"], [7, "5", "C"], [10, "b7", "Eb"],
    ]),

    // --- F# / Gb chords ---
    "F#7": makeChord("F#7", 6, "7", "dom", [
      [0, "R", "F#"], [4, "3", "A#"], [7, "5", "C#"], [10, "b7", "E"],
    ]),
    "F#9": makeChord("F#9", 6, "9", "dom", [
      [0, "R", "F#"], [4, "3", "A#"], [7, "5", "C#"], [10, "b7", "E"],
    ], [[2, "9", "G#"]]),
    "F#7#9": makeChord("F#7#9", 6, "7#9", "dom", [
      [0, "R", "F#"], [4, "3", "A#"], [7, "5", "C#"], [10, "b7", "E"],
    ], [[3, "#9", "A"]]),
    "F#7b9": makeChord("F#7b9", 6, "7b9", "dom", [
      [0, "R", "F#"], [4, "3", "A#"], [7, "5", "C#"], [10, "b7", "E"],
    ], [[1, "b9", "G"]]),
    "F#m7": makeChord("F#m7", 6, "m7", "min", [
      [0, "R", "F#"], [3, "b3", "A"], [7, "5", "C#"], [10, "b7", "E"],
    ]),
    "F#m7b5": makeChord("F#m7b5", 6, "m7b5", "halfdim", [
      [0, "R", "F#"], [3, "b3", "A"], [6, "b5", "C"], [10, "b7", "E"],
    ]),
    Gb7: makeChord("Gb7", 6, "7", "dom", [
      [0, "R", "Gb"], [4, "3", "Bb"], [7, "5", "Db"], [10, "b7", "E"],
    ]),

    // --- G / Ab chords ---
    G7: makeChord("G7", 7, "7", "dom", [
      [0, "R", "G"], [4, "3", "B"], [7, "5", "D"], [10, "b7", "F"],
    ]),
    G9: makeChord("G9", 7, "9", "dom", [
      [0, "R", "G"], [4, "3", "B"], [7, "5", "D"], [10, "b7", "F"],
    ], [[2, "9", "A"]]),
    G13: makeChord("G13", 7, "13", "dom", [
      [0, "R", "G"], [4, "3", "B"], [7, "5", "D"], [10, "b7", "F"],
    ], [[9, "13", "E"]]),
    "G7#9": makeChord("G7#9", 7, "7#9", "dom", [
      [0, "R", "G"], [4, "3", "B"], [7, "5", "D"], [10, "b7", "F"],
    ], [[3, "#9", "Bb"]]),
    "G7b9": makeChord("G7b9", 7, "7b9", "dom", [
      [0, "R", "G"], [4, "3", "B"], [7, "5", "D"], [10, "b7", "F"],
    ], [[1, "b9", "Ab"]]),
    Gm7: makeChord("Gm7", 7, "m7", "min", [
      [0, "R", "G"], [3, "b3", "Bb"], [7, "5", "D"], [10, "b7", "F"],
    ]),
    Ab7: makeChord("Ab7", 8, "7", "dom", [
      [0, "R", "Ab"], [4, "3", "C"], [7, "5", "Eb"], [10, "b7", "Gb"],
    ]),
  };

  const BLUES_KEYS = {
    A: {
      key: "A",
      rootPc: 9,
      preferFlats: false,
      defaultClamp: { min: 4, max: 8 },
      I: "A7", IV: "D7", V: "E7",
      chords: {
        I7: "A7", I13: "A13", IV7: "D7", IV9: "D9", V7: "E7", V9: "E9",
        "V7#9": "E7#9", "V7b9": "E7b9",
        i7: "Am7", iv7: "Dm7", v7: "Em7", bVI7: "F7", "iiø7": "Bm7b5",
      },
    },
    E: {
      key: "E",
      rootPc: 4,
      preferFlats: false,
      defaultClamp: { min: 0, max: 4 },
      I: "E7", IV: "A7", V: "B7",
      chords: {
        I7: "E7", I13: "E13", IV7: "A7", IV9: "A9", V7: "B7", V9: "B9",
        "V7#9": "B7#9", "V7b9": "B7b9",
        i7: "Em7", iv7: "Am7", v7: "Bm7", bVI7: "C7", "iiø7": "F#m7b5",
      },
    },
    G: {
      key: "G",
      rootPc: 7,
      preferFlats: true,
      defaultClamp: { min: 2, max: 6 },
      I: "G7", IV: "C7", V: "D7",
      chords: {
        I7: "G7", I13: "G13", IV7: "C7", IV9: "C9", V7: "D7", V9: "D9",
        "V7#9": "D7#9", "V7b9": "D7b9",
        i7: "Gm7", iv7: "Cm7", v7: "Dm7", bVI7: "Eb7", "iiø7": "Am7b5",
      },
    },
    B: {
      key: "B",
      rootPc: 11,
      preferFlats: false,
      defaultClamp: { min: 6, max: 10 },
      I: "B7", IV: "E7", V: "F#7",
      chords: {
        I7: "B7", I13: "B13", IV7: "E7", IV9: "E9", V7: "F#7", V9: "F#9",
        "V7#9": "F#7#9", "V7b9": "F#7b9",
        i7: "Bm7", iv7: "Em7", v7: "F#m7", bVI7: "G7", "iiø7": "C#m7b5",
      },
    },
    C: {
      key: "C",
      rootPc: 0,
      preferFlats: true,
      defaultClamp: { min: 7, max: 11 },
      I: "C7", IV: "F7", V: "G7",
      chords: {
        I7: "C7", I13: "C13", IV7: "F7", IV9: "F9", V7: "G7", V9: "G9",
        "V7#9": "G7#9", "V7b9": "G7b9",
        i7: "Cm7", iv7: "Fm7", v7: "Gm7", bVI7: "Ab7", "iiø7": "Dm7b5",
      },
    },
    D: {
      key: "D",
      rootPc: 2,
      preferFlats: false,
      defaultClamp: { min: 9, max: 13 },
      I: "D7", IV: "G7", V: "A7",
      chords: {
        I7: "D7", I13: "D13", IV7: "G7", IV9: "G9", V7: "A7", V9: "A9",
        "V7#9": "A7#9", "V7b9": "A7b9",
        i7: "Dm7", iv7: "Gm7", v7: "Am7", bVI7: "Bb7", "iiø7": "Em7b5",
      },
    },
    Bb: {
      key: "Bb",
      rootPc: 10,
      preferFlats: true,
      defaultClamp: { min: 5, max: 9 },
      I: "Bb7", IV: "Eb7", V: "F7",
      chords: {
        I7: "Bb7", I13: "Bb13", IV7: "Eb7", IV9: "Eb9", V7: "F7", V9: "F9",
        "V7#9": "F7#9", "V7b9": "F7b9",
        i7: "Bbm7", iv7: "Ebm7", v7: "Fm7", bVI7: "Gb7", "iiø7": "Cm7b5",
      },
    },
  };

  const BLUES_STYLES = {
    classic: {
      id: "classic",
      label: "Classic 12-Bar (I7 · IV7 · V7)",
      isMinor: false,
      hasExtensions: false,
      bars: ["I7", "I7", "I7", "I7", "IV7", "IV7", "I7", "I7", "V7", "IV7", "I7", "V7"],
    },
    quick: {
      id: "quick",
      label: "Quick-Change (IV7 in Bar 2)",
      isMinor: false,
      hasExtensions: false,
      bars: ["I7", "IV7", "I7", "I7", "IV7", "IV7", "I7", "I7", "V7", "IV7", "I7", "V7"],
    },
    smooth: {
      id: "smooth",
      label: "Smooth Blues (I13 · IV9 · V9)",
      isMinor: false,
      hasExtensions: true,
      bars: ["I13", "I13", "I13", "I13", "IV9", "IV9", "I13", "I13", "V9", "IV9", "I13", "V9"],
    },
    gritty: {
      id: "gritty",
      label: "Gritty Blues (I7 · IV9 · V7#9)",
      isMinor: false,
      hasExtensions: true,
      bars: ["I7", "I7", "I7", "I7", "IV9", "IV9", "I7", "I7", "V7#9", "IV9", "I7", "V7#9"],
    },
    minor_modern: {
      id: "minor_modern",
      label: "Minor — Modern (i7 · iv7 · bVI7 · V7#9)",
      isMinor: true,
      hasExtensions: true,
      bars: ["i7", "i7", "i7", "i7", "iv7", "iv7", "i7", "i7", "bVI7", "V7#9", "i7", "V7#9"],
    },
    minor_jazz: {
      id: "minor_jazz",
      label: "Minor — Jazz / iiø–V (Bar 4 I7 · iiø7 · V7b9)",
      isMinor: true,
      hasExtensions: true,
      bars: ["i7", "i7", "i7", "I7", "iv7", "iv7", "i7", "i7", "iiø7", "V7b9", "i7", "V7#9"],
    },
    minor_modal: {
      id: "minor_modal",
      label: "Minor — Modal (i7 · iv7 · v7)",
      isMinor: true,
      hasExtensions: false,
      bars: ["i7", "i7", "i7", "i7", "iv7", "iv7", "i7", "i7", "v7", "iv7", "i7", "v7"],
    },
  };

  // Curated blues-teacher practice constraints (shown on demand via Focus Prompt button)
  const FOCUS_PROMPTS = [
    {
      tag: "Voice Leading",
      text: "Hit the current chord's 3rd on the '& of 4' pickup right before a chord change, resolving by half-step on Beat 1.",
      mode: "major",
    },
    {
      tag: "Call & Response",
      text: "Play a clear phrase in Bars 1–2, then leave Bars 3–4 completely silent to let the harmony breathe.",
      mode: "both",
    },
    {
      tag: "Space & Entry",
      text: "Leave Beats 1 and 2 empty on every bar — enter on Beat 3 and land cleanly on Beat 1 of the next chord.",
      mode: "both",
    },
    {
      tag: "B.B. King Economy",
      text: "Limit every phrase to 3–4 notes max, then hold your landing chord tone with vibrato.",
      mode: "both",
    },
    {
      tag: "Single-String G",
      text: "Solo exclusively on the G string for one full 12-bar chorus — follow the chord tones horizontally.",
      mode: "both",
    },
    {
      tag: "Single-String B",
      text: "Solo exclusively on the B string for one full 12-bar chorus — zero string crossings.",
      mode: "both",
    },
    {
      tag: "IV Chord Lock",
      text: "When Bar 5 (IV chord) hits, land squarely on its b7 with NO bend — let it ring straight and consonant.",
      mode: "major",
    },
    {
      tag: "V Chord Spotlight",
      text: "When Bar 9 (V chord) hits, target the 5th (lavender — the 9th of the key) or the b7 instead of pentatonic autopilot.",
      mode: "both",
    },
    {
      tag: "Microtonal Curl",
      text: "Over I7, curl the ghost b3 a quarter-step toward the hollow 3rd and resolve — never camp on a bare straight 3rd.",
      mode: "major",
    },
    {
      tag: "Harmonic Minor Bite",
      text: "Over the V7 turnaround in Minor Blues, touch the hollow 3rd (leading tone) and resolve it half-step up to the Root on Bar 1.",
      mode: "minor",
    },
    {
      tag: "Minor iv Color",
      text: "When Bar 5 (iv7) hits in Minor Blues, highlight the emerald b3 (outside minor pentatonic) right on Beat 1.",
      mode: "minor",
    },
    {
      tag: "D → B Resolution",
      text: "Start every phrase on the D string and resolve your final landing note on either the G or B string.",
      mode: "both",
    },
    {
      tag: "Turnaround Loop",
      text: "Shift-click Bars 9–12 and nail every single Beat-1 landing across the 4-bar turnaround before playing the full 12 bars.",
      mode: "both",
    },
    {
      tag: "Ear Check",
      text: "Play one chorus looking at the neck, then press H (Hide Neck) and try to nail the exact same Beat-1 landings by ear.",
      mode: "both",
    },
    {
      tag: "9 & 13 Color",
      text: "Turn on Extensions (9/13) for sweet gold Mixolydian color rings (dimmed on V7). Gritty #9 / b3 tension lives naturally in Ghost Pentatonic.",
      mode: "major",
    },
  ];

  // Choice B (Chord-aware) styling for the 3rd/b3 in "Blues Targets" mode
  function getThirdStyleForRoman(roman) {
    if (roman === "i7" || roman === "iv7" || roman === "v7" || roman === "iiø7" || roman === "bVI7") {
      return "solid";
    }
    if (roman === "IV7" || roman === "IV9") {
      return "solid-sm";
    }
    return "hollow";
  }

  function getProgression(keyName, styleId) {
    const k = BLUES_KEYS[keyName] || BLUES_KEYS.A;
    const style = BLUES_STYLES[styleId] || BLUES_STYLES.classic;

    return style.bars.map((roman, idx) => {
      const chordName = k.chords[roman];
      return {
        bar: idx + 1,
        roman,
        chordName,
        chord: CHORDS[chordName],
        thirdStyle: getThirdStyleForRoman(roman),
      };
    });
  }

  function getMinorPentatonicSet(keyName) {
    const root = (BLUES_KEYS[keyName] || BLUES_KEYS.A).rootPc;
    const intervals = [0, 3, 5, 7, 10];
    return new Set(intervals.map((iv) => (root + iv) % 12));
  }

  function getChordToneInfo(chord, pc) {
    const norm = normPc(pc);
    return chord.tones.find((t) => t.pc === norm) || null;
  }

  // Visual fretboard extensions (strictly visual — does NOT alter chord.voicing audio)
  // Dominant 7 / 9 / 13 chords get dynamic sweet 9 (+2) & 13 (+9) gold rings across all 7 keys.
  // Altered 7#9 / 7b9 chords preserve their distinct #9 / b9 altered extension styling.
  function getVisualExtensions(chord) {
    if (!chord) return [];
    if (chord.quality === "7" || chord.quality === "9" || chord.quality === "13") {
      const useFlats = chord.name.includes("b") || chord.rootPc === 5;
      const pc9 = normPc(chord.rootPc + 2);
      const pc13 = normPc(chord.rootPc + 9);
      return [
        { pc: pc9, role: "9", note: pcToName(pc9, useFlats), isExtension: true, kind: "sweet" },
        { pc: pc13, role: "13", note: pcToName(pc13, useFlats), isExtension: true, kind: "sweet" },
      ];
    }
    if ((chord.quality === "7#9" || chord.quality === "7b9") && chord.extensions && chord.extensions.length > 0) {
      return chord.extensions.map((e) => ({ ...e, kind: "altered" }));
    }
    return [];
  }

  function getExtensionToneInfo(chord, pc) {
    const list = getVisualExtensions(chord);
    if (list.length === 0) return null;
    const norm = normPc(pc);
    return list.find((t) => t.pc === norm) || null;
  }

  function getLandingRoles(barObj, focus) {
    if (!barObj || !barObj.chord) return new Set(["R", "b7"]);
    if (focus === "blues") {
      if (barObj.thirdStyle === "solid") {
        return new Set(["R", "b3", "3", "b7"]);
      }
      return new Set(["R", "b7"]);
    }
    return new Set(["3", "b3", "b7"]);
  }

  function getVoiceLeadingHint(currBar, nextBar, focus, showExtensions) {
    if (!currBar || !nextBar) return "";
    const currChord = currBar.chord;
    const nextChord = nextBar.chord;
    const extOn = Boolean(showExtensions && focus !== "guide");
    const isV7Sweet = currBar.roman === "V7" || currBar.roman === "V9";

    if (currChord.name === nextChord.name) {
      if (focus === "blues") {
        if (isV7Sweet) {
          return extOn
            ? "Stay gritty (R, b7, ghost #9) · dim 9 & 13 are optional color"
            : "Stay gritty (R, b7, ghost #9) · touch 3 with care";
        }
        if (currBar.thirdStyle === "hollow") {
          return extOn
            ? "Land on R, b7 & 5 · touch 3 with care · 9 & 13 add color"
            : "Land on R, b7 & 5 · touch 3 with care (ghost b3 = #9 grit)";
        }
        if (currBar.thirdStyle === "solid-sm") {
          return extOn
            ? "Land on R, 3, 5 & b7 · 9 & 13 complete the box"
            : "Land on R, b7 & 3 · 3rd (6th of key) adds lift";
        }
        return "All 4 chord tones (R, b3, 5, b7) land cleanly";
      }
      return "Hold steady — phrase around 3rd & b7";
    }

    if (focus === "blues") {
      const nextLandingRoles = getLandingRoles(nextBar, "blues");
      const nextTargets = nextChord.tones.filter((t) => nextLandingRoles.has(t.role));
      const moves = [];

      const currOrder = [...currChord.tones].sort((a, b) => {
        const rank = { "3": 0, b3: 1, b5: 2, b7: 3, R: 4, "5": 5 };
        return (rank[a.role] ?? 9) - (rank[b.role] ?? 9);
      });

      const seen = new Set();
      for (const ct of currOrder) {
        for (const nt of nextTargets) {
          const diff = ((nt.pc - ct.pc + 18) % 12) - 6;
          if (Math.abs(diff) === 1) {
            const key = `${ct.note}->${nt.note}`;
            if (!seen.has(key)) {
              seen.add(key);
              const arrow = diff > 0 ? "+1st" : "-1st";
              moves.push(`${ct.note}(${ct.role}) → ${nt.note}(${nt.role}) [${arrow}]`);
            }
          }
        }
        if (moves.length >= 2) break;
      }

      const baseHint =
        moves.length > 0
          ? moves.slice(0, 2).join("  |  ")
          : `Land on ${nextTargets.map((g) => `${g.note}(${g.role})`).join(" or ")}`;
      return extOn && isV7Sweet ? `${baseHint} · 9/13 dimmed on V7` : baseHint;
    }

    const currGuides = currChord.tones.filter((t) => t.role === "3" || t.role === "b3" || t.role === "b7");
    const nextGuides = nextChord.tones.filter((t) => t.role === "3" || t.role === "b3" || t.role === "b7");
    const moves = [];

    for (const cg of currGuides) {
      let best = null;
      let bestDist = 99;
      for (const ng of nextGuides) {
        const diff = ((ng.pc - cg.pc + 18) % 12) - 6;
        const abs = Math.abs(diff);
        if (abs < bestDist) {
          bestDist = abs;
          best = { ng, diff };
        }
      }
      if (best && bestDist <= 2) {
        const arrow = best.diff === 0 ? "stays" : best.diff > 0 ? `+${best.diff}st` : `${best.diff}st`;
        moves.push(`${cg.note}(${cg.role}) → ${best.ng.note}(${best.ng.role}) [${arrow}]`);
      }
    }

    if (moves.length === 0) {
      return `Target ${nextGuides.map((g) => `${g.note}(${g.role})`).join(" & ")}`;
    }
    return moves.join("  |  ");
  }

  // ===== v10: ALL 12 KEYS, SCALES, ARPEGGIOS, BOX 1-5 MATH & DRILLS DATA =====
  const ALL_12_KEYS = {
    A:    { pc: 9,  flats: false },
    Bb:   { pc: 10, flats: true  },
    B:    { pc: 11, flats: false },
    C:    { pc: 0,  flats: false },
    Db:   { pc: 1,  flats: true  },
    D:    { pc: 2,  flats: false },
    Eb:   { pc: 3,  flats: true  },
    E:    { pc: 4,  flats: false },
    F:    { pc: 5,  flats: true  },
    "F#": { pc: 6,  flats: false },
    G:    { pc: 7,  flats: false },
    Ab:   { pc: 8,  flats: true  },
  };
  const MAJOR_KEY_NAMES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

  // Exact 2-note-per-string Minor Pentatonic box offsets from low-E root fret (TAB order 0=e..5=E)
  const PENT_BOXES = {
    1: { span: [0, 3],  s: [[0, 3],   [0, 3],   [0, 2],  [0, 2],  [0, 2],   [0, 3]]   },
    2: { span: [2, 5],  s: [[3, 5],   [3, 5],   [2, 4],  [2, 5],  [2, 5],   [3, 5]]   },
    3: { span: [4, 8],  s: [[5, 7],   [5, 8],   [4, 7],  [5, 7],  [5, 7],   [5, 7]]   },
    4: { span: [7, 10], s: [[7, 10],  [8, 10],  [7, 9],  [7, 9],  [7, 10],  [7, 10]]  },
    5: { span: [9, 12], s: [[10, 12], [10, 12], [9, 12], [9, 12], [10, 12], [10, 12]] },
  };

  const SCALES = {
    minor_pent: {
      name: "Minor Pentatonic", family: "minor", vampSuffix: "7", vampQuality: "7", preferFlats: true,
      intervals: [[0, "R"], [3, "b3"], [5, "4"], [7, "5"], [10, "b7"]], added: [],
      desc: () => "5-note foundation of blues & rock (1 b3 4 5 b7) — 2 notes per string in every box.",
      rel: (kpc) => `Shares boxes & notes with ${MAJOR_KEY_NAMES[(kpc + 3) % 12]} Major Pentatonic`,
    },
    blues: {
      name: "Blues Scale", family: "minor", vampSuffix: "7", vampQuality: "7", preferFlats: true,
      intervals: [[0, "R"], [3, "b3"], [5, "4"], [6, "b5"], [7, "5"], [10, "b7"]], added: [6],
      desc: (n) => `Minor Pentatonic with the gritty flat-5 blue note (${n(6)}) — pass through b5 into 4 or 5.`,
      rel: (kpc) => `Same 5 boxes as ${MAJOR_KEY_NAMES[kpc]} Minor Pentatonic + b5`,
    },
    major_pent: {
      name: "Major Pentatonic", family: "major", vampSuffix: "7", vampQuality: "7", preferFlats: false,
      intervals: [[0, "R"], [2, "2"], [4, "3"], [7, "5"], [9, "6"]], added: [],
      desc: () => "Sweet, melodic 5-note scale (1 2 3 5 6) — classic B.B. King, Allman Brothers & country-blues sound.",
      rel: (kpc) => `Exact same 5 boxes as ${MAJOR_KEY_NAMES[(kpc + 9) % 12]} Minor Pentatonic`,
    },
    major_blues: {
      name: "Major Blues", family: "major", vampSuffix: "7", vampQuality: "7", preferFlats: false,
      intervals: [[0, "R"], [2, "2"], [3, "b3"], [4, "3"], [7, "5"], [9, "6"]], added: [3],
      desc: (n) => `Major Pentatonic + sliding minor 3rd (${n(3)}) resolving up into the sweet Major 3rd (${n(4)}).`,
      rel: (kpc) => `Exact same notes & boxes as ${MAJOR_KEY_NAMES[(kpc + 9) % 12]} Blues Scale`,
    },
    ionian: {
      name: "Ionian (Major)", family: "major", vampSuffix: "maj7", vampQuality: "maj7", preferFlats: false,
      intervals: [[0, "R"], [2, "2"], [4, "3"], [5, "4"], [7, "5"], [9, "6"], [11, "7"]], added: [5, 11],
      desc: (n) => `1st mode of Major (1 2 3 4 5 6 7) — standard Major scale (Major Pentatonic + 4 ${n(5)} & 7 ${n(11)}).`,
      rel: (kpc) => `Relative minor: ${MAJOR_KEY_NAMES[(kpc + 9) % 12]} Natural Minor`,
    },
    dorian: {
      name: "Dorian", family: "minor", vampSuffix: "m7", vampQuality: "m7", preferFlats: false,
      intervals: [[0, "R"], [2, "2"], [3, "b3"], [5, "4"], [7, "5"], [9, "6"], [10, "b7"]], added: [2, 9],
      desc: (n) => `2nd mode of Major (1 2 b3 4 5 6 b7) — Natural Minor with a raised 6 (${n(9)}) for a brighter, soulful minor sound.`,
      rel: (kpc) => `Same notes as ${MAJOR_KEY_NAMES[(kpc + 10) % 12]} Major`,
    },
    phrygian: {
      name: "Phrygian", family: "minor", vampSuffix: "m7", vampQuality: "m7", preferFlats: true,
      intervals: [[0, "R"], [1, "b2"], [3, "b3"], [5, "4"], [7, "5"], [8, "b6"], [10, "b7"]], added: [1, 8],
      desc: (n) => `3rd mode of Major (1 b2 b3 4 5 b6 b7) — Natural Minor with a flat b2 (${n(1)}) for dark Spanish/metal tension.`,
      rel: (kpc) => `Same notes as ${MAJOR_KEY_NAMES[(kpc + 8) % 12]} Major`,
    },
    lydian: {
      name: "Lydian", family: "major", vampSuffix: "maj7", vampQuality: "maj7", preferFlats: false,
      intervals: [[0, "R"], [2, "2"], [4, "3"], [6, "#4"], [7, "5"], [9, "6"], [11, "7"]], added: [6, 11],
      desc: (n) => `4th mode of Major (1 2 3 #4 5 6 7) — Major scale with a raised #4 (${n(6)}) for a bright, floating sound.`,
      rel: (kpc) => `Same notes as ${MAJOR_KEY_NAMES[(kpc + 7) % 12]} Major`,
    },
    mixolydian: {
      name: "Mixolydian", family: "major", vampSuffix: "7", vampQuality: "7", preferFlats: false,
      intervals: [[0, "R"], [2, "2"], [4, "3"], [5, "4"], [7, "5"], [9, "6"], [10, "b7"]], added: [5, 10],
      desc: (n) => `5th mode of Major (1 2 3 4 5 6 b7) — Major scale with a flat b7 (${n(10)}) for blues-rock dominant jams.`,
      rel: (kpc) => `Same notes as ${MAJOR_KEY_NAMES[(kpc + 5) % 12]} Major`,
    },
    aeolian: {
      name: "Aeolian (Natural Minor)", family: "minor", vampSuffix: "m7", vampQuality: "m7", preferFlats: true,
      intervals: [[0, "R"], [2, "2"], [3, "b3"], [5, "4"], [7, "5"], [8, "b6"], [10, "b7"]], added: [2, 8],
      desc: (n) => `6th mode of Major (1 2 b3 4 5 b6 b7) — standard Natural Minor (Minor Pentatonic + 2 ${n(2)} & b6 ${n(8)}).`,
      rel: (kpc) => `Same notes as ${MAJOR_KEY_NAMES[(kpc + 3) % 12]} Major`,
    },
    locrian: {
      name: "Locrian", family: "minor", vampSuffix: "m7b5", vampQuality: "m7b5", preferFlats: true,
      intervals: [[0, "R"], [1, "b2"], [3, "b3"], [5, "4"], [6, "b5"], [8, "b6"], [10, "b7"]], added: [1, 6, 8],
      desc: (n) => `7th mode of Major (1 b2 b3 4 b5 b6 b7) — Natural Minor with a flat b2 (${n(1)}) & b5 (${n(6)}) for half-diminished tension.`,
      rel: (kpc) => `Same notes as ${MAJOR_KEY_NAMES[(kpc + 1) % 12]} Major`,
    },
    harmonic_minor: {
      name: "Harmonic Minor", family: "minor", vampSuffix: "m", vampQuality: "min", preferFlats: true,
      intervals: [[0, "R"], [2, "2"], [3, "b3"], [5, "4"], [7, "5"], [8, "b6"], [11, "7"]], added: [2, 8, 11],
      desc: (n) => `Natural Minor with a dramatic raised Major 7th (${n(11)}) creating a strong pull back to the root.`,
      rel: (kpc) => `Natural Minor (${MAJOR_KEY_NAMES[kpc]}m) with raised 7th`,
    },
  };

  const ARPEGGIOS = {
    maj_triad: {
      name: "Major Triad", family: "major", vampSuffix: "", vampQuality: "maj", preferFlats: false,
      intervals: [[0, "R"], [4, "3"], [7, "5"]], added: [],
      desc: () => "Bright 3-note core of Major harmony (1 3 5) — try G-B-e or D-G-B string sets to see every triad inversion up the neck.",
      rel: (kpc) => `Lives inside ${MAJOR_KEY_NAMES[kpc]} Major Pentatonic`,
    },
    min_triad: {
      name: "Minor Triad", family: "minor", vampSuffix: "m", vampQuality: "min", preferFlats: true,
      intervals: [[0, "R"], [3, "b3"], [7, "5"]], added: [],
      desc: () => "Dark 3-note core of Minor harmony (1 b3 5) — use 3-string sets (G-B-e / D-G-B) to lock in movable minor triads.",
      rel: (kpc) => `Lives inside ${MAJOR_KEY_NAMES[kpc]} Minor Pentatonic`,
    },
    sus4: {
      name: "Sus4", family: "major", vampSuffix: "sus4", vampQuality: "sus4", preferFlats: false,
      intervals: [[0, "R"], [5, "4"], [7, "5"]], added: [5],
      desc: (n) => `Suspended triad replacing the 3rd with the 4th (${n(5)}) — creates an open, airy tension that wants to resolve down to the 3rd.`,
      rel: () => "Classic rock/pop open voicing (1 4 5)",
    },
    dim_triad: {
      name: "Diminished Triad", family: "minor", vampSuffix: "dim", vampQuality: "dim", preferFlats: true,
      intervals: [[0, "R"], [3, "b3"], [6, "b5"]], added: [6],
      desc: (n) => `Stacked minor 3rds (1 b3 b5) — tight, tense passing triad built around the flat-5 (${n(6)}).`,
      rel: () => "Symmetrical minor-3rd tension",
    },
    aug_triad: {
      name: "Augmented Triad", family: "major", vampSuffix: "aug", vampQuality: "aug", preferFlats: false,
      intervals: [[0, "R"], [4, "3"], [8, "#5"]], added: [8],
      desc: (n) => `Stacked major 3rds (1 3 #5) — dreamy, floating turnaround sound with raised #5 (${n(8)}); repeats every 4 frets!`,
      rel: () => "Symmetrical every 4 frets",
    },
    dom7: {
      name: "Dominant 7", family: "major", vampSuffix: "7", vampQuality: "7", preferFlats: false,
      intervals: [[0, "R"], [4, "3"], [7, "5"], [10, "b7"]], added: [],
      desc: () => "The essential blues chord arpeggio (1 3 5 b7) — Major triad plus bluesy b7; outlines I7, IV7, and V7 changes cleanly.",
      rel: (kpc) => `Outlines ${MAJOR_KEY_NAMES[kpc]} Mixolydian`,
    },
    dom7_blues: {
      name: "Dom 7 Blues", family: "minor", vampSuffix: "7", vampQuality: "7", preferFlats: false,
      intervals: [[0, "R"], [3, "b3"], [4, "3"], [7, "5"], [10, "b7"]], added: [3],
      desc: (n) => `Hybrid blues arpeggio (1 b3 3 5 b7) — anchored to your Minor Pentatonic boxes with the Major 3rd (${n(4)}) right next to the passing b3 (${n(3)}).`,
      rel: (kpc) => `Lives inside ${MAJOR_KEY_NAMES[kpc]} Minor Pentatonic boxes + Major 3rd`,
    },
    maj7: {
      name: "Major 7", family: "major", vampSuffix: "maj7", vampQuality: "maj7", preferFlats: false,
      intervals: [[0, "R"], [4, "3"], [7, "5"], [11, "7"]], added: [],
      desc: () => "Smooth, lush jazz/soul Major chord arpeggio (1 3 5 7) — Major triad topped with a sweet Major 7th.",
      rel: (kpc) => `Outlines ${MAJOR_KEY_NAMES[kpc]} Major (Ionian)`,
    },
    min7: {
      name: "Minor 7", family: "minor", vampSuffix: "m7", vampQuality: "m7", preferFlats: true,
      intervals: [[0, "R"], [3, "b3"], [7, "5"], [10, "b7"]], added: [],
      desc: () => "Smooth minor blues & soul arpeggio (1 b3 5 b7) — literally 4 of the 5 notes in your Minor Pentatonic boxes!",
      rel: (kpc) => `Lives right inside ${MAJOR_KEY_NAMES[kpc]} Minor Pentatonic`,
    },
    m7b5: {
      name: "Half-Dim (m7b5)", family: "minor", vampSuffix: "m7b5", vampQuality: "m7b5", preferFlats: true,
      intervals: [[0, "R"], [3, "b3"], [6, "b5"], [10, "b7"]], added: [6],
      desc: (n) => `Minor 7 with a lowered flat-5 (${n(6)}) (1 b3 b5 b7) — classic minor ii–V–i and blues turnaround tension chord.`,
      rel: (kpc) => `Outlines ${MAJOR_KEY_NAMES[kpc]} Locrian`,
    },
    dim7: {
      name: "Diminished 7", family: "minor", vampSuffix: "dim7", vampQuality: "dim7", preferFlats: true,
      intervals: [[0, "R"], [3, "b3"], [6, "b5"], [9, "bb7"]], added: [6],
      desc: () => "Four stacked minor 3rds (1 b3 b5 bb7) — totally symmetrical shape that repeats every 3 frets up the entire neck.",
      rel: () => "Repeats identically every 3 frets",
    },
    dom9: {
      name: "Dominant 9", family: "major", vampSuffix: "9", vampQuality: "9", preferFlats: false,
      intervals: [[0, "R"], [4, "3"], [7, "5"], [10, "b7"], [2, "9"]], added: [2],
      desc: (n) => `Funky, Texas-blues & T-Bone Walker dominant arpeggio (1 3 5 b7 9) — Dominant 7 + sweet 9th (${n(2)}).`,
      rel: () => "Classic blues/funk upgrade over Dom 7",
    },
    maj9: {
      name: "Major 9", family: "major", vampSuffix: "maj9", vampQuality: "maj9", preferFlats: false,
      intervals: [[0, "R"], [4, "3"], [7, "5"], [11, "7"], [2, "9"]], added: [2],
      desc: (n) => `Warm, shimmering neo-soul & jazz arpeggio (1 3 5 7 9) — Major 7 + bright 9th (${n(2)}).`,
      rel: () => "Rich extension over Major 7",
    },
    min9: {
      name: "Minor 9", family: "minor", vampSuffix: "m9", vampQuality: "m9", preferFlats: true,
      intervals: [[0, "R"], [3, "b3"], [7, "5"], [10, "b7"], [2, "9"]], added: [2],
      desc: (n) => `Lush, expressive minor-blues & soul arpeggio (1 b3 5 b7 9) — Minor 7 + moody 9th (${n(2)}).`,
      rel: (kpc) => `Lives inside ${MAJOR_KEY_NAMES[kpc]} Dorian & Natural Minor`,
    },
  };

  function computeBoxInstances(keyPc, item, boxNum, isArp) {
    const anchorMinorPc = item.family === "major" ? (keyPc + 9) % 12 : keyPc;
    const baseE = (anchorMinorPc - 4 + 12) % 12;
    const tmpl = PENT_BOXES[boxNum];
    if (!tmpl) return [];
    const noteSet = new Set(item.intervals.map(([semi]) => (keyPc + semi) % 12));
    const isPurePent = !isArp && item.intervals.length === 5;
    const isBlues6 = !isArp && item.intervals.length === 6;

    const instances = [];
    for (const octShift of [-12, 0, 12]) {
      const bMin = baseE + tmpl.span[0] + octShift;
      const bMax = baseE + tmpl.span[1] + octShift;
      if (bMin < 0 || bMax > MAX_FRET) continue;

      const chosen = new Set();
      let minUsed = bMin;
      let maxUsed = bMax;

      if (isPurePent || isBlues6) {
        STRINGS.forEach((s) => {
          const f1 = baseE + tmpl.s[s.index][0] + octShift;
          const f2 = baseE + tmpl.s[s.index][1] + octShift;
          chosen.add(`${s.index}:${f1}`);
          chosen.add(`${s.index}:${f2}`);
          if (isBlues6) {
            const bluePc = (keyPc + item.added[0]) % 12;
            for (let f = Math.max(bMin, f1 - 1); f <= Math.min(bMax, f2 + 1); f++) {
              if ((s.openMidi + f) % 12 === bluePc) chosen.add(`${s.index}:${f}`);
            }
          }
        });
      } else {
        const lowMidi = STRINGS[5].openMidi + baseE + tmpl.s[5][0] + octShift;
        const highMidi = STRINGS[0].openMidi + baseE + tmpl.s[0][1] + octShift;
        const center = (bMin + bMax) / 2;

        for (let midi = lowMidi; midi <= highMidi; midi++) {
          if (!noteSet.has(midi % 12)) continue;
          let best = null;
          for (const s of STRINGS) {
            const f = midi - s.openMidi;
            if (f < 0 || f > MAX_FRET) continue;
            const fLow = baseE + tmpl.s[s.index][0] + octShift;
            const fHigh = baseE + tmpl.s[s.index][1] + octShift;
            if (f < bMin - 1 || f > bMax + 1) continue;
            const insideCore = f >= fLow && f <= fHigh ? 0 : 1;
            const insideSpan = f >= bMin && f <= bMax ? 0 : 1;
            const dist = Math.abs(f - center);
            const score = insideCore * 2 + insideSpan * 3 + dist;
            if (!best || score < best.score) best = { sIdx: s.index, f, score };
          }
          if (best) {
            chosen.add(`${best.sIdx}:${best.f}`);
            if (best.f < minUsed) minUsed = best.f;
            if (best.f > maxUsed) maxUsed = best.f;
          }
        }
      }
      instances.push({ boxNum, minF: minUsed, maxF: maxUsed, notes: chosen });
    }
    return instances;
  }

  function buildVampBarObj(keyName, quality) {
    const k = ALL_12_KEYS[keyName] || ALL_12_KEYS.A;
    const pc = k.pc;
    const r = pc >= 9 ? 36 + pc : 48 + pc;
    let voicing;
    let bassWalk = "dom";
    if (quality === "maj7") {
      voicing = [r + 4, r + 7, r + 11, r + 12];
      bassWalk = "maj";
    } else if (quality === "maj") {
      voicing = [r, r + 4, r + 7, r + 12];
      bassWalk = "maj";
    } else if (quality === "maj9") {
      voicing = [r + 4, r + 7, r + 11, r + 14];
      bassWalk = "maj";
    } else if (quality === "sus4") {
      voicing = [r, r + 5, r + 7, r + 12];
      bassWalk = "sus4";
    } else if (quality === "aug") {
      voicing = [r, r + 4, r + 8, r + 12];
      bassWalk = "aug";
    } else if (quality === "min") {
      voicing = [r, r + 3, r + 7, r + 12];
      bassWalk = "min_triad";
    } else if (quality === "m7") {
      voicing = [r + 3, r + 7, r + 10, r + 12];
      bassWalk = "min";
    } else if (quality === "m9") {
      voicing = [r + 3, r + 7, r + 10, r + 14];
      bassWalk = "min";
    } else if (quality === "m7b5") {
      voicing = [r + 3, r + 6, r + 10, r + 12];
      bassWalk = "halfdim";
    } else if (quality === "dim") {
      voicing = [r, r + 3, r + 6, r + 12];
      bassWalk = "dim";
    } else if (quality === "dim7") {
      voicing = [r + 3, r + 6, r + 9, r + 12];
      bassWalk = "dim";
    } else if (quality === "9") {
      voicing = [r + 4, r + 7, r + 10, r + 14];
      bassWalk = "dom";
    } else {
      voicing = [r + 4, r + 7, r + 10, r + 12];
      bassWalk = "dom";
    }
    return {
      bar: 1,
      roman: "Vamp",
      chordName: `${keyName}${quality === "maj" ? "" : quality}`,
      chord: {
        name: `${keyName}${quality === "maj" ? "" : quality}`,
        rootPc: pc,
        quality,
        bassWalk,
        voicing,
        bassRoot: bassRootForPc(pc),
      },
    };
  }

  // Tab 2 Drills Constants
  const CIRCLE_4_ALL = ["C", "F", "Bb", "Eb", "Ab", "Db", "Gb", "B", "E", "A", "D", "G"];
  const CIRCLE_4_NAT = ["C", "F", "B", "E", "A", "D", "G"];
  const DRILL_NOTE_PC = {
    C: 0, Db: 1, "C#": 1, D: 2, Eb: 3, "D#": 3, E: 4, F: 5,
    Gb: 6, "F#": 6, G: 7, Ab: 8, "G#": 8, A: 9, Bb: 10, "A#": 10, B: 11,
  };
  const DRILL_INTERVALS = {
    1:  { semi: 1,  sym: "b2",  name: "Minor 2nd",   res: [1, 0] },
    2:  { semi: 2,  sym: "2",   name: "Major 2nd",   res: [2, 0] },
    3:  { semi: 3,  sym: "b3",  name: "Minor 3rd",   res: [3, 0] },
    4:  { semi: 4,  sym: "M3",  name: "Major 3rd",   res: [4, 2, 0] },
    5:  { semi: 5,  sym: "4",   name: "Perfect 4th", res: [5, 4, 0] },
    6:  { semi: 6,  sym: "b5",  name: "Tritone",     res: [6, 7, 0] },
    7:  { semi: 7,  sym: "5",   name: "Perfect 5th", res: [7, 0] },
    8:  { semi: 8,  sym: "b6",  name: "Minor 6th",   res: [8, 7, 0] },
    9:  { semi: 9,  sym: "6",   name: "Major 6th",   res: [9, 7, 0] },
    10: { semi: 10, sym: "b7",  name: "Minor 7th",   res: [10, 0] },
    11: { semi: 11, sym: "M7",  name: "Major 7th",   res: [11, 12] },
    12: { semi: 12, sym: "Oct", name: "Octave",      res: [12, 0] },
  };
  const EQ_LEVELS = {
    lv1: [3, 4, 7],
    lv2: [3, 4, 5, 7, 10, 12],
    lv3: [2, 4, 5, 7, 9, 11, 12],
    lv4: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  };
  const QUIZ_ROOTS = {
    D:  { midi: 50, stringIndex: 4, fret: 5, name: "D" },
    Eb: { midi: 51, stringIndex: 4, fret: 6, name: "Eb" },
    E:  { midi: 52, stringIndex: 4, fret: 7, name: "E" },
    F:  { midi: 53, stringIndex: 3, fret: 3, name: "F" },
    Gb: { midi: 54, stringIndex: 3, fret: 4, name: "Gb" },
    G:  { midi: 55, stringIndex: 3, fret: 5, name: "G" },
    Ab: { midi: 56, stringIndex: 3, fret: 6, name: "Ab" },
    A:  { midi: 57, stringIndex: 3, fret: 7, name: "A" },
    Bb: { midi: 58, stringIndex: 3, fret: 8, name: "Bb" },
    B:  { midi: 59, stringIndex: 2, fret: 4, name: "B" },
    C:  { midi: 60, stringIndex: 2, fret: 5, name: "C" },
    Db: { midi: 61, stringIndex: 2, fret: 6, name: "Db" },
  };
  const QUIZ_ROOTS_LOW = {
    E:  { midi: 40, stringIndex: 5, fret: 0,  name: "E" },
    F:  { midi: 41, stringIndex: 5, fret: 1,  name: "F" },
    Gb: { midi: 42, stringIndex: 5, fret: 2,  name: "Gb" },
    G:  { midi: 43, stringIndex: 5, fret: 3,  name: "G" },
    Ab: { midi: 44, stringIndex: 5, fret: 4,  name: "Ab" },
    A:  { midi: 45, stringIndex: 5, fret: 5,  name: "A" },
    Bb: { midi: 46, stringIndex: 5, fret: 6,  name: "Bb" },
    B:  { midi: 47, stringIndex: 5, fret: 7,  name: "B" },
    C:  { midi: 48, stringIndex: 5, fret: 8,  name: "C" },
    Db: { midi: 49, stringIndex: 5, fret: 9,  name: "Db" },
    D:  { midi: 50, stringIndex: 5, fret: 10, name: "D" },
    Eb: { midi: 51, stringIndex: 5, fret: 11, name: "Eb" },
  };

  // v13: Key-signature-accurate sharp/flat spelling for Tab 4 Scales & Arpeggios across all 12 keys
  function shouldUseFlatsForScaleOrArp(keyName, itemId, item) {
    const k = ALL_12_KEYS[keyName];
    if (k && k.flats) return true; // Bb, Db, Eb, F, Ab
    if (keyName === "F#" || keyName === "B") return false;
    if (keyName === "C") {
      return !new Set(["ionian", "lydian", "major_pent", "maj_triad", "sus4", "aug_triad", "maj7", "maj9"]).has(itemId);
    }
    if (keyName === "G") {
      return item.family === "minor" || itemId === "major_blues";
    }
    if (keyName === "D") {
      return item.family === "minor" && itemId !== "dom7_blues";
    }
    if (keyName === "A") {
      return new Set(["blues", "phrygian", "locrian", "dim_triad", "m7b5", "dim7"]).has(itemId);
    }
    if (keyName === "E") {
      return new Set(["blues", "locrian", "dim_triad", "m7b5", "dim7"]).has(itemId);
    }
    return Boolean(item.preferFlats);
  }

  // v13: Register-normalized Chord-Tone Ear Quiz chord builder across all 12 keys:
  // - Bass root always sits warmly in D2..Db3 (MIDI 38..49, no muddy C2 rumble or octave cliffs)
  // - 4-note Rhodes voicing always folds cleanly into Eb3..D4 (MIDI 51..62)
  // - Target guitar pitch always sits in E4..Eb5 (MIDI 64..75, guaranteed >= 2 semitones above chord top)
  function buildChordToneQuizChord(rootName, chordType) {
    const pc = DRILL_NOTE_PC[rootName] !== undefined ? DRILL_NOTE_PC[rootName] : 9;
    const isMin = chordType === "min7";
    const bassRoot = 38 + ((pc - 2 + 12) % 12); // D2 (38) .. Db3 (49)
    const offsets = isMin ? [0, 3, 7, 10] : [0, 4, 7, 10];
    const voicing = offsets
      .map((semi) => {
        const tonePc = (pc + semi) % 12;
        return 51 + ((tonePc - 3 + 12) % 12); // Eb3 (51) .. D4 (62)
      })
      .sort((a, b) => a - b);
    return {
      name: `${rootName}${isMin ? "m7" : "7"}`,
      rootPc: pc,
      quality: isMin ? "m7" : "7",
      bassRoot,
      voicing,
    };
  }

  function chordToneQuizTargetMidi(rootPc, semi) {
    const targetPc = normPc(rootPc + semi);
    return 64 + ((targetPc - 4 + 12) % 12); // E4 (64) .. Eb5 (75), strictly >= 2 semitones above chord top (62)
  }

  // Tab 2.5 Chord-Tone Ear Quiz (degree heard over sustained I7 or i7 chord)
  const CT_DEGREES = {
    0:  { semi: 0,  sym: "R",   name: "Root",         resDom: [0],         resMin: [0] },
    2:  { semi: 2,  sym: "9",   name: "9th / 2nd",    resDom: [2, 0],      resMin: [2, 0] },
    3:  { semi: 3,  sym: "b3",  name: "Minor 3rd",    resDom: [3, 4, 0],   resMin: [3, 0] },
    4:  { semi: 4,  sym: "3",   name: "Major 3rd",    resDom: [4, 2, 0],   resMin: [4, 3, 0] },
    5:  { semi: 5,  sym: "4",   name: "Perfect 4th",  resDom: [5, 4, 0],   resMin: [5, 3, 0] },
    6:  { semi: 6,  sym: "b5",  name: "Blue Note b5", resDom: [6, 7, 0],   resMin: [6, 5, 3, 0] },
    7:  { semi: 7,  sym: "5",   name: "Perfect 5th",  resDom: [7, 0],      resMin: [7, 0] },
    9:  { semi: 9,  sym: "6",   name: "6th / 13th",   resDom: [9, 7, 0],   resMin: [9, 7, 0] },
    10: { semi: 10, sym: "b7",  name: "Minor 7th",    resDom: [10, 12],    resMin: [10, 12] },
  };
  const CT_POOLS = {
    dom7: {
      core:  [0, 4, 7, 10],
      blues: [0, 2, 3, 4, 5, 7, 9, 10],
    },
    min7: {
      core:  [0, 3, 7, 10],
      blues: [0, 2, 3, 5, 6, 7, 9, 10],
    },
  };

  GCT.Theory = {
    STRINGS,
    BASS_STRINGS,
    BASS_BOXES,
    MAX_FRET,
    SHARP_NAMES,
    FLAT_NAMES,
    CHORDS,
    BLUES_KEYS,
    BLUES_STYLES,
    FOCUS_PROMPTS,
    ALL_12_KEYS,
    MAJOR_KEY_NAMES,
    PENT_BOXES,
    SCALES,
    ARPEGGIOS,
    CIRCLE_4_ALL,
    CIRCLE_4_NAT,
    DRILL_NOTE_PC,
    DRILL_INTERVALS,
    EQ_LEVELS,
    QUIZ_ROOTS,
    QUIZ_ROOTS_LOW,
    CT_DEGREES,
    CT_POOLS,
    getProgression,
    getMinorPentatonicSet,
    pcToName,
    midiToFreq,
    getChordToneInfo,
    getVisualExtensions,
    getExtensionToneInfo,
    getLandingRoles,
    getVoiceLeadingHint,
    getFretMidi,
    getBassFretMidi,
    buildBarBassPlan,
    computeBoxInstances,
    buildVampBarObj,
    shouldUseFlatsForScaleOrArp,
    buildChordToneQuizChord,
    chordToneQuizTargetMidi,
  };
})();
