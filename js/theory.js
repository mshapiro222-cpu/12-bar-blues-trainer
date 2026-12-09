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
    const thirdStep = walkType === "dom" ? 4 : 3;
    const fifthStep = walkType === "halfdim" ? 6 : 7;
    const steadyFourthStep = walkType === "dom" ? 9 : 10;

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
      const found = chord.tones.find((t) => t.pc === normPc(pc));
      if (found && role !== "app") return found.note;
      return pcToName(pc, keyCfg.preferFlats);
    }

    function makeStep(beatLabel, targetMidi, role, isApproach, anchor) {
      const spot = pickBassNoteSpot(targetMidi, keyName, bassPosMode, anchor || rootSpot);
      const pc = normPc(spot.midi);
      const note = noteNameForPc(pc, role);
      const nextNote = nextChord.tones[0] ? nextChord.tones[0].note : pcToName(nextChord.rootPc, keyCfg.preferFlats);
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

    const rMidi = rootSpot.midi;
    const thirdRole = walkType === "dom" ? "3" : "b3";
    const fifthRole = walkType === "halfdim" ? "b5" : "5";
    const fourthRole = walkType === "dom" ? "6" : "b7";

    if (feel === "shuffle") {
      const s0 = makeStep("1", rMidi, "R", false, rootSpot);
      const s1 = makeStep("2", rMidi + thirdStep, thirdRole, false, rootSpot);
      const s2 = makeStep("3", rMidi + fifthStep, fifthRole, false, s1);
      const s3 = chordChanges
        ? makeStep("4", approachTargetMidi, "app", true, nextRootSpot)
        : makeStep("4", rMidi + steadyFourthStep, fourthRole, false, s2);
      // Guarantee approach pitch class matches audio.js exactly
      if (chordChanges && s3.pc !== approachPc) {
        const fixed = pickBassNoteSpot(28 + ((approachPc - 4 + 12) % 12), keyName, bassPosMode, nextRootSpot);
        s3.stringIndex = fixed.stringIndex;
        s3.fret = fixed.fret;
        s3.midi = fixed.midi;
        s3.pc = approachPc;
        s3.note = pcToName(approachPc, keyCfg.preferFlats);
      }
      return { chordName: chord.name, steps: [s0, s1, s2, s3] };
    } else {
      // Straight-8th pocket (6 hits: 1, &2, 3, &3, 4, &4)
      const s0 = makeStep("1", rMidi, "R", false, rootSpot);
      const s1 = makeStep("2&", rMidi, "R", false, rootSpot);
      const s2 = makeStep("3", rMidi + fifthStep, fifthRole, false, rootSpot);
      const s3 = makeStep("3&", rMidi, "R", false, rootSpot);
      const b4Offset = walkType === "dom" ? 10 : thirdStep;
      const b4Role = walkType === "dom" ? "b7" : thirdRole;
      const s4 = makeStep("4", rMidi + b4Offset, b4Role, false, s2);
      const s5 = chordChanges
        ? makeStep("4&", approachTargetMidi, "app", true, nextRootSpot)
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

  function getExtensionToneInfo(chord, pc) {
    if (!chord || !chord.extensions || chord.extensions.length === 0) return null;
    const norm = normPc(pc);
    return chord.extensions.find((t) => t.pc === norm) || null;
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

  function getVoiceLeadingHint(currBar, nextBar, focus) {
    if (!currBar || !nextBar) return "";
    const currChord = currBar.chord;
    const nextChord = nextBar.chord;

    if (currChord.name === nextChord.name) {
      if (focus === "blues") {
        if (currBar.thirdStyle === "hollow") {
          return "Land on R, b7 & 5 · touch 3 with care";
        }
        if (currBar.thirdStyle === "solid-sm") {
          return "Land on R & b7 · 3rd (6th of key) adds lift";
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

      if (moves.length > 0) {
        return moves.slice(0, 2).join("  |  ");
      }
      return `Land on ${nextTargets.map((g) => `${g.note}(${g.role})`).join(" or ")}`;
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

  GCT.Theory = {
    STRINGS,
    BASS_STRINGS,
    BASS_BOXES,
    MAX_FRET,
    CHORDS,
    BLUES_KEYS,
    BLUES_STYLES,
    FOCUS_PROMPTS,
    getProgression,
    getMinorPentatonicSet,
    pcToName,
    midiToFreq,
    getChordToneInfo,
    getExtensionToneInfo,
    getLandingRoles,
    getVoiceLeadingHint,
    getFretMidi,
    getBassFretMidi,
    buildBarBassPlan,
  };
})();
