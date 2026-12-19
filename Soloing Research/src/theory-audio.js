// Music Theory Engine, Transposition Math, ASCII TAB Generator, SVG Fretboard Renderer & Web Audio Synthesizer
(function () {
  'use strict';

  const KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT_NAMES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const FLAT_KEYS   = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);
  const NOTE_TO_PC  = {
    'C': 0, 'B#': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
    'E': 4, 'Fb': 4, 'F': 5, 'E#': 5, 'F#': 6, 'Gb': 6, 'G': 7,
    'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11
  };

  // Right-handed TAB orientation: index 0 = high e, index 5 = low E
  const STRING_NAMES = ['e', 'B', 'G', 'D', 'A', 'E'];
  const STRING_MIDI  = [64, 59, 55, 50, 45, 40]; // E4, B3, G3, D3, A2, E2

  const SCALES = {
    none:       { name: 'None', intervals: [] },
    minorPent:  { name: 'Minor Pentatonic', intervals: [0, 3, 5, 7, 10] },
    majorPent:  { name: 'Major Pentatonic', intervals: [0, 2, 4, 7, 9] },
    mixolydian: { name: 'Mixolydian',       intervals: [0, 2, 4, 5, 7, 9, 10] },
    blues:      { name: 'Blues Scale (b5)', intervals: [0, 3, 5, 6, 7, 10] }
  };

  const INTERVAL_LABELS = ['R', 'b2', '9', 'b3', '3', '4', 'b5', '5', 'b6', '6/13', 'b7', '7'];

  function keyToPc(keyName) {
    const m = /^([A-G][#b]?)/.exec(String(keyName || 'A').trim());
    return m && NOTE_TO_PC[m[1]] !== undefined ? NOTE_TO_PC[m[1]] : 9;
  }

  function pcToName(pc, activeKey) {
    const idx = ((pc % 12) + 12) % 12;
    return FLAT_KEYS.has(activeKey) ? FLAT_NAMES[idx] : SHARP_NAMES[idx];
  }

  function parseChord(symbol) {
    const s = String(symbol || 'A7').trim();
    const m = /^([A-G][#b]?)(.*)$/.exec(s);
    if (!m) {
      return {
        symbol: s, rootName: 'A', rootPc: 9, quality: '7',
        intervals: [0, 4, 7, 10], bassMidi: 45, voicingMidi: [57, 61, 64, 67]
      };
    }
    const rootName = m[1];
    const quality = m[2] || '7';
    const rootPc = NOTE_TO_PC[rootName] !== undefined ? NOTE_TO_PC[rootName] : 9;

    let intervals = [0, 4, 7, 10]; // default dom7
    if (quality === 'dim7' || quality === '°7') {
      intervals = [0, 3, 6, 9];
    } else if (quality === 'm7') {
      intervals = [0, 3, 7, 10];
    } else if (quality === '9') {
      intervals = [0, 4, 7, 10, 14];
    } else if (quality === '13') {
      intervals = [0, 4, 10, 14, 21];
    } else if (quality === '7#9') {
      intervals = [0, 4, 10, 15];
    } else if (quality === '6') {
      intervals = [0, 4, 7, 9];
    } else if (quality === 'maj7') {
      intervals = [0, 4, 7, 11];
    } else if (quality === '' || quality === 'maj') {
      intervals = [0, 4, 7];
    }

    // Balanced register normalization across all 12 keys:
    // Bass root strictly in D2 (38) .. C#3 (49) so no key is muddy or overly deep
    let bassMidi = 36 + rootPc;
    while (bassMidi < 38) bassMidi += 12;
    while (bassMidi > 49) bassMidi -= 12;

    // Mid-register comping voicing strictly centered around D3 (50) .. G4 (67)
    // so chords are warm, balanced, and NEVER bury or clash with lead notes
    let baseMid = 48 + rootPc;
    if (baseMid < 50) baseMid += 12;
    if (baseMid > 58) baseMid -= 12;
    const voicingMidi = [];
    if (quality === 'dim7' || quality === '°7') {
      voicingMidi.push(baseMid, baseMid + 3, baseMid + 6, baseMid + 9);
    } else if (quality === 'm7') {
      voicingMidi.push(baseMid, baseMid + 3, baseMid + 7, baseMid + 10);
    } else if (quality === '9') {
      // Shell + 9th: 3, b7, 9, 5 (classic smooth EP comping)
      voicingMidi.push(baseMid + 4, baseMid + 10, baseMid + 14, baseMid + 7);
    } else if (quality === '13') {
      // 3, 13, b7, 9 (warm funky 13th)
      voicingMidi.push(baseMid + 4, baseMid + 9, baseMid + 10, baseMid + 14);
    } else {
      // Dominant 7th rootless/shell warmth: R, 3, b7, 9/5 normalized
      voicingMidi.push(baseMid, baseMid + 4, baseMid + 10, baseMid + 7);
    }
    // Keep every comping note comfortably inside MIDI 50..68
    const normVoicing = voicingMidi.map(n => {
      let x = n;
      while (x < 50) x += 12;
      while (x > 68) x -= 12;
      return x;
    }).sort((a, b) => a - b);

    return { symbol: s, rootName, rootPc, quality, intervals, bassMidi, voicingMidi: normVoicing };
  }

  function transposeChord(chordStr, origKey, targetKey) {
    const parsed = parseChord(chordStr);
    const delta = (keyToPc(targetKey) - keyToPc(origKey) + 12) % 12;
    const newPc = (parsed.rootPc + delta) % 12;
    // Smart blues spelling: prefer flat for b2, b3, b5 (in bV7), b6, b7 relative to targetKey
    const rel = (newPc - keyToPc(targetKey) + 12) % 12;
    let name;
    if (parsed.quality === 'dim7') {
      // #iv dim7 uses sharp in sharp keys, flat in flat keys
      name = pcToName(newPc, targetKey);
    } else if (rel === 1 || rel === 3 || rel === 6 || rel === 8 || rel === 10) {
      // bII7, bIII7, bV7, bVI7, bVII7 -> prefer flat spelling unless key is B/E with #IV
      name = FLAT_NAMES[newPc];
    } else {
      name = pcToName(newPc, targetKey);
    }
    return name + parsed.quality;
  }

  function transposeProgression(chords12, origKey, targetKey) {
    return chords12.map(c => transposeChord(c, origKey, targetKey));
  }

  // Smart ergonomic transposition of canonical Key-of-A phrases to ANY target key
  function transposePhrase(phraseNotes, targetKey) {
    if (!phraseNotes || !phraseNotes.length) return { shift: 0, notes: [], minFret: 5, maxFret: 12 };
    const targetPc = keyToPc(targetKey);
    const rawDelta = (targetPc - 9 + 12) % 12; // A = 9

    let minFret = 99, maxFret = -99, minBendFret = 99;
    phraseNotes.forEach(n => {
      if (n.fretA < minFret) minFret = n.fretA;
      if (n.fretA > maxFret) maxFret = n.fretA;
      if ((n.bend && n.bend > 0) || (n.slideFrom && n.slideFrom < 0)) {
        if (n.fretA < minBendFret) minBendFret = n.fretA;
      }
      if (n.doubleStop) {
        if (n.doubleStop.fretA < minFret) minFret = n.doubleStop.fretA;
        if (n.doubleStop.fretA > maxFret) maxFret = n.doubleStop.fretA;
      }
    });

    const candidates = [rawDelta, rawDelta - 12, rawDelta + 12];
    const centerA = (minFret + maxFret) / 2;

    let bestShift = rawDelta;
    let bestScore = Infinity;

    candidates.forEach(s => {
      const lo = minFret + s;
      const hi = maxFret + s;
      const bendLo = minBendFret < 99 ? (minBendFret + s) : 99;
      if (lo < 0 || hi > 19) return;
      // Strongly penalize bending on fret 0 or 1
      let penalty = 0;
      if (bendLo < 2) penalty += 100;
      if (lo === 0) penalty += 20;
      const dist = Math.abs((centerA + s) - 9.5) + penalty;
      if (dist < bestScore) {
        bestScore = dist;
        bestShift = s;
      }
    });

    // Fallback if span is wide
    if (bestScore === Infinity) {
      bestShift = candidates.reduce((acc, s) => {
        const lo = minFret + s, hi = maxFret + s;
        const pen = (lo < 0 ? -lo * 50 : 0) + (hi > 19 ? (hi - 19) * 50 : 0);
        const prevLo = minFret + acc, prevHi = maxFret + acc;
        const prevPen = (prevLo < 0 ? -prevLo * 50 : 0) + (prevHi > 19 ? (prevHi - 19) * 50 : 0);
        return pen < prevPen ? s : acc;
      }, rawDelta);
    }

    const transposed = phraseNotes.map((n, idx) => {
      const fret = Math.max(0, Math.min(19, n.fretA + bestShift));
      const midi = STRING_MIDI[n.str] + fret;
      const pc = midi % 12;
      const noteName = pcToName(pc, targetKey);
      const relInterval = INTERVAL_LABELS[(pc - targetPc + 12) % 12];
      let ds = null;
      if (n.doubleStop) {
        const dsFret = Math.max(0, Math.min(19, n.doubleStop.fretA + bestShift));
        const dsMidi = STRING_MIDI[n.doubleStop.str] + dsFret;
        ds = {
          str: n.doubleStop.str,
          fret: dsFret,
          midi: dsMidi,
          noteName: pcToName(dsMidi % 12, targetKey)
        };
      }
      return {
        idx: idx + 1,
        bar: n.bar,
        beat: n.beat,
        dur: n.dur,
        str: n.str,
        fret,
        midi,
        pc,
        noteName,
        relInterval,
        bend: n.bend || 0,
        bendRelease: !!n.bendRelease,
        slideFrom: n.slideFrom || 0,
        vib: !!n.vib,
        doubleStop: ds,
        role: n.role || relInterval
      };
    });

    let tMin = 17, tMax = 0;
    transposed.forEach(n => {
      if (n.fret < tMin) tMin = n.fret;
      if (n.fret > tMax) tMax = n.fret;
      if (n.doubleStop) {
        if (n.doubleStop.fret < tMin) tMin = n.doubleStop.fret;
        if (n.doubleStop.fret > tMax) tMax = n.doubleStop.fret;
      }
    });

    return { shift: bestShift, notes: transposed, minFret: tMin, maxFret: tMax };
  }

  // Generate dynamic transposable ASCII TAB + Interval & Note Readout
  function generateAsciiTab(transposedNotes, barChords, startBarIndex) {
    const numBars = barChords.length;
    const lines = ['', '', '', '', '', ''];
    let header = '   ';
    let roleRow = '   ';
    let noteRow = '   ';

    for (let b = 0; b < numBars; b++) {
      const barNotes = transposedNotes
        .filter(n => n.bar === b)
        .sort((a, c) => a.beat - c.beat);

      const chordLabel = 'Bar ' + (startBarIndex + b + 1) + ': ' + barChords[b];
      let barCols = [];

      if (!barNotes.length) {
        barCols.push({ cells: ['---','---','---','---','---','---'], role: '(rest)', note: '—', width: 7 });
      } else {
        barNotes.forEach(n => {
          let tok = String(n.fret);
          if (n.slideFrom < 0) tok = '/' + tok;
          if (n.bend >= 3) tok += n.bendRelease ? ('b' + (n.fret + 3) + 'r' + n.fret) : ('b' + (n.fret + 3));
          else if (n.bend >= 2) tok += n.bendRelease ? ('b' + (n.fret + 2) + 'r' + n.fret) : ('b' + (n.fret + 2));
          else if (n.bend >= 1) tok += n.bendRelease ? ('b' + (n.fret + 1) + 'r' + n.fret) : ('b' + (n.fret + 1));
          else if (n.bend > 0) tok += '^'; // quarter-tone blues curl
          if (n.vib) tok += '~';

          const dsTok = n.doubleStop ? String(n.doubleStop.fret) : '';
          const roleTok = n.role.split(' ')[0];
          const noteTok = n.doubleStop ? (n.noteName + '+' + n.doubleStop.noteName) : n.noteName;
          const width = Math.max(tok.length, dsTok.length, roleTok.length, noteTok.length, 3) + 2;

          const cells = [0,1,2,3,4,5].map(s => {
            if (s === n.str) return tok + '-'.repeat(Math.max(1, width - tok.length));
            if (n.doubleStop && s === n.doubleStop.str) return dsTok + '-'.repeat(Math.max(1, width - dsTok.length));
            return '-'.repeat(width);
          });
          barCols.push({ cells, role: roleTok, note: noteTok, width });
        });
      }

      const barContentWidth = barCols.reduce((sum, c) => sum + c.width, 0) + 1;
      const padHeader = Math.max(barContentWidth, chordLabel.length + 2);
      header += chordLabel.padEnd(padHeader, ' ') + '| ';

      let barRoleStr = '';
      let barNoteStr = '';
      const barStringLines = ['', '', '', '', '', ''];

      barCols.forEach(c => {
        for (let s = 0; s < 6; s++) barStringLines[s] += c.cells[s];
        barRoleStr += c.role.padEnd(c.width, ' ');
        barNoteStr += c.note.padEnd(c.width, ' ');
      });

      const extraPad = Math.max(0, padHeader - barContentWidth);
      for (let s = 0; s < 6; s++) {
        lines[s] += '-' + barStringLines[s] + '-'.repeat(extraPad) + '|';
      }
      roleRow += ' ' + barRoleStr + ' '.repeat(extraPad) + '| ';
      noteRow += ' ' + barNoteStr + ' '.repeat(extraPad) + '| ';
    }

    const tabLines = lines.map((l, s) => STRING_NAMES[s] + ' |' + l);
    return [
      header.trimEnd(),
      ...tabLines,
      'Int' + roleRow.slice(3).trimEnd(),
      'Key' + noteRow.slice(3).trimEnd()
    ].join('\n');
  }

  // Largest-remainder percentage rounding guaranteeing exact sum === 100
  function roundTo100(counts) {
    const total = counts.reduce((a, b) => a + b, 0);
    if (total <= 0) return counts.map(() => 0);
    const exact = counts.map(c => (c / total) * 100);
    const floors = exact.map(Math.floor);
    let rem = 100 - floors.reduce((a, b) => a + b, 0);
    const order = exact
      .map((v, i) => ({ i, frac: v - floors[i] }))
      .sort((a, b) => b.frac - a.frac);
    for (let k = 0; k < rem; k++) floors[order[k % order.length].i]++;
    return floors;
  }

  // Classify a pitch class for Tension Heatmap & Major/Minor Hybrid Split lenses
  function classifyTension(pc, chord, keyPc, bendSemitones) {
    const relC = (pc - chord.rootPc + 12) % 12;
    if (bendSemitones && bendSemitones >= 1) return { bucket: 'tension', score: 3, label: 'Bend Peak' };
    if (chord.quality === 'dim7' || chord.quality === '°7') {
      if (relC === 0) return { bucket: 'rest', score: 1, label: 'R' };
      if (relC === 3 || relC === 6 || relC === 9) return { bucket: 'color', score: 2, label: relC === 9 ? 'bb7' : INTERVAL_LABELS[relC] };
      return { bucket: 'tension', score: 3, label: INTERVAL_LABELS[relC] };
    }
    const isMinorChord = chord.quality === 'm7';
    if (relC === 0 || relC === 7) return { bucket: 'rest', score: 1, label: relC === 0 ? 'R' : '5' };
    if (relC === 9 && !isMinorChord) return { bucket: 'rest', score: 1, label: '6/13' };
    if ((relC === 4 && !isMinorChord) || (relC === 3 && isMinorChord) || relC === 10 || relC === 2 || relC === 5) {
      return { bucket: 'color', score: 2, label: INTERVAL_LABELS[relC] };
    }
    return { bucket: 'tension', score: 3, label: INTERVAL_LABELS[relC] };
  }

  function classifyHybrid(pc, keyPc) {
    const rel = (pc - keyPc + 12) % 12;
    if (rel === 0 || rel === 7) return 'shared'; // R, 5
    if (rel === 2 || rel === 4 || rel === 9) return 'major'; // 9, 3, 6/13
    return 'minor'; // b3, 4, b5, b7, chromatic
  }

  function isOffBeat(beat) {
    const frac = Math.abs(beat - Math.round(beat));
    return frac > 0.08;
  }

  // Pure Analytical Engine powering all 6 Mutually Exclusive Lenses dynamically in ANY key
  function analyzeLensData(transposedNotes, barChords, startBarIndex, activeKey, feel) {
    const keyPc = keyToPc(activeKey);
    const numBars = barChords.length;

    // 1. Guide-Tone Spine Analysis & Playable 3rd/b7 Skeleton
    const guideBars = [];
    const guideSkeletonNotes = [];
    let prevThirdPc = null;
    let prevSevPc = null;

    for (let b = 0; b < numBars; b++) {
      const ch = parseChord(barChords[b]);
      const thirdIv = (ch.quality === 'm7' || ch.quality === 'dim7') ? 3 : 4;
      const sevIv   = ch.quality === 'dim7' ? 9 : 10;
      const thirdPc = (ch.rootPc + thirdIv) % 12;
      const sevPc   = (ch.rootPc + sevIv) % 12;
      const thirdName = pcToName(thirdPc, activeKey);
      const sevName   = pcToName(sevPc, activeKey);

      let voiceLead = 'Anchor';
      if (prevThirdPc !== null) {
        const d3to7 = ((sevPc - prevThirdPc + 18) % 12) - 6;
        const d7to3 = ((thirdPc - prevSevPc + 18) % 12) - 6;
        const d3to3 = ((thirdPc - prevThirdPc + 18) % 12) - 6;
        if (d3to7 === -1) voiceLead = `${pcToName(prevThirdPc, activeKey)} (3) ↘ -1 to ${sevName} (b7)`;
        else if (d7to3 === -1) voiceLead = `${pcToName(prevSevPc, activeKey)} (b7) ↘ -1 to ${thirdName} (3)`;
        else if (d3to3 === -1) voiceLead = `${pcToName(prevThirdPc, activeKey)} ↘ -1 to ${thirdName} (chromatic)`;
        else if (d3to3 === 0) voiceLead = `${thirdName} held (common tone)`;
        else if (Math.abs(d3to3) === 2) voiceLead = `${pcToName(prevThirdPc, activeKey)} ${d3to3 < 0 ? '↘ -2' : '↗ +2'} to ${thirdName}`;
        else voiceLead = `3rd → ${thirdName}, b7 → ${sevName}`;
      }

      // Compute playable G-string / D-string frets around frets 4..12 for auditioning pure guide-tone skeleton
      let gFret = (thirdPc - (STRING_MIDI[2] % 12) + 12) % 12;
      if (gFret < 3) gFret += 12;
      let dFret = (sevPc - (STRING_MIDI[3] % 12) + 12) % 12;
      if (dFret < 3) dFret += 12;
      guideSkeletonNotes.push({
        idx: b * 2 + 1, bar: b, beat: 0.0, dur: 1.9, str: 2, fret: gFret,
        midi: STRING_MIDI[2] + gFret, pc: thirdPc, noteName: thirdName,
        bend: 0, bendRelease: false, slideFrom: 0, vib: true, doubleStop: null,
        role: (thirdIv === 3 ? 'b3' : '3') + ' (' + ch.symbol + ')'
      });
      guideSkeletonNotes.push({
        idx: b * 2 + 2, bar: b, beat: 2.0, dur: 1.8, str: 3, fret: dFret,
        midi: STRING_MIDI[3] + dFret, pc: sevPc, noteName: sevName,
        bend: 0, bendRelease: false, slideFrom: 0, vib: false, doubleStop: null,
        role: (sevIv === 9 ? 'bb7' : 'b7') + ' (' + ch.symbol + ')'
      });

      // Check which phrase notes in this bar hit a 3rd or b7 (including double-stop upper voice!)
      const barNotes = transposedNotes.filter(n => n.bar === b);
      const hits = barNotes.filter(n => {
        const dsPc = n.doubleStop ? (n.doubleStop.midi % 12) : -1;
        return n.pc === thirdPc || n.pc === sevPc ||
          dsPc === thirdPc || dsPc === sevPc ||
          (n.bend >= 1 && ((n.pc + Math.round(n.bend)) % 12) === thirdPc);
      });

      guideBars.push({
        barNum: startBarIndex + b + 1,
        chord: ch.symbol,
        thirdLabel: thirdIv === 3 ? 'b3' : '3',
        thirdName,
        thirdPc,
        sevLabel: sevIv === 9 ? 'bb7' : 'b7',
        sevName,
        sevPc,
        voiceLead,
        hitCount: hits.length
      });
      prevThirdPc = thirdPc;
      prevSevPc = sevPc;
    }

    // 2. Tension vs. Release Heatmap Analysis
    let cntRest = 0, cntColor = 0, cntTension = 0;
    const tensionPoints = transposedNotes.map(n => {
      const ch = parseChord(barChords[n.bar] || barChords[0]);
      const t = classifyTension(n.pc, ch, keyPc, n.bend);
      if (t.bucket === 'rest') cntRest++;
      else if (t.bucket === 'color') cntColor++;
      else cntTension++;
      return {
        idx: n.idx,
        pos: n.bar * 4 + n.beat,
        score: t.score,
        bucket: t.bucket,
        noteName: n.noteName,
        role: n.role
      };
    });
    const [restPct, colorPct, tensionPct] = roundTo100([cntRest, cntColor, cntTension]);
    const tensionStats = {
      restPct,
      colorPct,
      tensionPct,
      points: tensionPoints
    };

    // 3. Major vs. Minor Hybrid Split Analysis (includes double-stop upper voice!)
    let cntMaj = 0, cntMin = 0, cntShared = 0;
    const pivots = [];
    let prevFam = null;
    transposedNotes.forEach(n => {
      const fam = classifyHybrid(n.pc, keyPc);
      if (fam === 'major') cntMaj++;
      else if (fam === 'minor') cntMin++;
      else cntShared++;

      if (n.doubleStop) {
        const dsFam = classifyHybrid(n.doubleStop.midi % 12, keyPc);
        if (dsFam === 'major') cntMaj++;
        else if (dsFam === 'minor') cntMin++;
        else cntShared++;
      }

      // Check bend crossing Minor -> Major (e.g. b3 bent +1 to 3!)
      if (n.bend >= 1) {
        const targetPc = (n.pc + Math.round(n.bend)) % 12;
        const targetFam = classifyHybrid(targetPc, keyPc);
        if (fam === 'minor' && targetFam === 'major') {
          pivots.push(`Note #${n.idx} (Bar ${startBarIndex + n.bar + 1}): Minor ${n.noteName} bends directly into Major ${pcToName(targetPc, activeKey)}!`);
        }
      }
      if (prevFam && prevFam !== 'shared' && fam !== 'shared' && prevFam !== fam) {
        pivots.push(`Note #${n.idx - 1}→#${n.idx} (Bar ${startBarIndex + n.bar + 1}): Switches ${prevFam === 'major' ? 'Major → Minor' : 'Minor → Major'} (${n.noteName} · ${n.role})`);
      }
      if (fam !== 'shared') prevFam = fam;
    });
    const [majorPct, minorPct, sharedPct] = roundTo100([cntMaj, cntMin, cntShared]);
    const hybridStats = {
      majorPct,
      minorPct,
      sharedPct,
      pivots: pivots.slice(0, 5)
    };

    // 4. Rhythm, Anticipation & Space Grid Analysis
    const isStraight = feel === 'Straight 8ths';
    const slotsPerBar = isStraight ? 8 : 12;
    let onBeatCount = 0, offBeatCount = 0;
    let coveredBeats = 0;
    const totalBeats = numBars * 4;
    const barTimeline = [];
    for (let b = 0; b < numBars; b++) {
      const bNotes = transposedNotes.filter(n => n.bar === b);
      // Merge covered intervals in this bar to calculate true sounding vs. silence ratio
      const intervals = bNotes.map(n => [n.beat, Math.min(4, n.beat + n.dur)]).sort((a, c) => a[0] - c[0]);
      let curEnd = 0;
      intervals.forEach(([s, e]) => {
        if (e > curEnd) {
          coveredBeats += (e - Math.max(s, curEnd));
          curEnd = e;
        }
      });
      bNotes.forEach(n => {
        if (isOffBeat(n.beat)) offBeatCount++;
        else onBeatCount++;
      });
      barTimeline.push({
        barNum: startBarIndex + b + 1,
        chord: barChords[b],
        notes: bNotes
      });
    }
    const totalN = Math.max(1, transposedNotes.length);
    const activePct = Math.min(100, Math.round((coveredBeats / Math.max(1, totalBeats)) * 100));
    const rhythmStats = {
      isStraight,
      slotsPerBar,
      onBeatCount,
      offBeatCount,
      syncopationPct: Math.round((offBeatCount / totalN) * 100),
      spacePct: Math.max(0, 100 - activePct),
      activePct,
      avgNotesPerBar: (transposedNotes.length / Math.max(1, numBars)).toFixed(1),
      bars: barTimeline
    };

    // 5. Ear-Quiz Ground Truth Detection (includes double-stop upper voices!)
    const earTruth = new Set();
    const checkPitchTruth = (pc, bend, role) => {
      const rel = (pc - keyPc + 12) % 12;
      if (rel === 0) earTruth.add('Root Resolution (R)');
      if ((rel === 3 && bend > 0 && bend <= 1.2) || (role && role.indexOf('b3→3') !== -1) || rel === 4) earTruth.add('Major 3rd / b3→3');
      if (rel === 9) earTruth.add('Major 6th / 13th');
      if (rel === 10) earTruth.add('Flat 7th (b7)');
      if (rel === 2) earTruth.add('9th Extension');
      if (rel === 6 || (bend >= 3 && rel === 3)) earTruth.add('Blue Note (b5)');
    };
    transposedNotes.forEach(n => {
      checkPitchTruth(n.pc, n.bend, n.role);
      if (n.doubleStop) {
        earTruth.add('Double-Stop');
        checkPitchTruth(n.doubleStop.midi % 12, 0, '');
      }
      if (n.bend >= 2) earTruth.add('Whole / 1.5-Step Bend');
    });

    return {
      guideBars,
      guideSkeletonNotes,
      tensionStats,
      hybridStats,
      rhythmStats,
      earTruth: Array.from(earTruth)
    };
  }

  // Live Synchronized Right-Handed SVG Fretboard (e -> E top-to-bottom, nut on left, frets 0..19)
  // Supports ALL 6 Strictly Mutually Exclusive Analytical Lenses!
  function renderFretboardSVG(opts) {
    const {
      activeKey = 'A',
      currentChord = 'A7',
      scaleOverlay = 'mixolydian',
      phraseNotes = [],
      activeNoteIdx = -1,
      lens = 'chordTones',
      earRevealed = false,
      showAllNotes = true
    } = opts;

    const FRETS = 19;
    const W = 980;
    const H = 230;
    const leftPad = 46;
    const rightPad = 16;
    const topPad = 38;
    const botPad = 24;
    const neckW = W - leftPad - rightPad;
    const neckH = H - topPad - botPad;
    const fretW = neckW / FRETS;
    const strGap = neckH / 5;

    const keyPc = keyToPc(activeKey);
    const chord = parseChord(currentChord);
    const scaleIntervals = new Set((SCALES[scaleOverlay] || SCALES.none).intervals);

    const thirdIv = (chord.quality === 'm7' || chord.quality === 'dim7') ? 3 : 4;
    const sevIv   = chord.quality === 'dim7' ? 9 : 10;
    const thirdPc = (chord.rootPc + thirdIv) % 12;
    const sevPc   = (chord.rootPc + sevIv) % 12;

    // Map chord tone pitch classes
    const chordRoleByPc = {};
    chord.intervals.forEach(iv => {
      const pc = (chord.rootPc + iv) % 12;
      const mod = iv % 12;
      if (mod === 0) chordRoleByPc[pc] = { label: 'R', kind: 'root' };
      else if (mod === 4) chordRoleByPc[pc] = { label: '3', kind: 'third' };
      else if (mod === 3) chordRoleByPc[pc] = { label: 'b3', kind: 'bthird' };
      else if (mod === 7) chordRoleByPc[pc] = { label: '5', kind: 'fifth' };
      else if (mod === 6) chordRoleByPc[pc] = { label: 'b5', kind: 'b5' };
      else if (mod === 10) chordRoleByPc[pc] = { label: 'b7', kind: 'b7' };
      else if (mod === 9) chordRoleByPc[pc] = { label: chord.quality === 'dim7' ? 'bb7' : '6', kind: 'sixth' };
      else if (mod === 2) chordRoleByPc[pc] = { label: '9', kind: 'ninth' };
    });

    // Color/tension tones relative to active tonic key
    const keyTensionByPc = {};
    keyTensionByPc[(keyPc + 3) % 12] = { label: 'b3', kind: 'tension-b3' };
    keyTensionByPc[(keyPc + 6) % 12] = { label: 'b5', kind: 'tension-b5' };
    keyTensionByPc[(keyPc + 9) % 12] = { label: '6',  kind: 'tension-6' };
    keyTensionByPc[(keyPc + 2) % 12] = { label: '9',  kind: 'tension-9' };

    const fretX = f => (f === 0 ? leftPad - 16 : leftPad + (f - 0.5) * fretW);
    const strY  = s => topPad + s * strGap;
    const hideSpoilers = (lens === 'earQuiz' && !earRevealed);

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="fb-svg" role="img" aria-label="Interactive guitar fretboard for ${currentChord}">`;

    // Fretboard wood background
    svg += `<rect x="${leftPad}" y="${topPad - 8}" width="${neckW}" height="${neckH + 16}" rx="6" fill="#151923" stroke="#2c3448" stroke-width="1.5"/>`;

    // Nut
    svg += `<rect x="${leftPad - 4}" y="${topPad - 8}" width="5" height="${neckH + 16}" rx="1.5" fill="#e2e8f0"/>`;

    // Fret markers / inlays
    const inlays = [3, 5, 7, 9, 15, 17, 19];
    inlays.forEach(f => {
      svg += `<circle cx="${fretX(f)}" cy="${topPad + neckH / 2}" r="4.5" fill="#252d3f"/>`;
    });
    svg += `<circle cx="${fretX(12)}" cy="${topPad + neckH * 0.25}" r="4.5" fill="#2e3850"/>`;
    svg += `<circle cx="${fretX(12)}" cy="${topPad + neckH * 0.75}" r="4.5" fill="#2e3850"/>`;

    // Fret wires & fret numbers
    for (let f = 1; f <= FRETS; f++) {
      const x = leftPad + f * fretW;
      svg += `<line x1="${x}" y1="${topPad - 8}" x2="${x}" y2="${topPad + neckH + 8}" stroke="#2f394e" stroke-width="${f === 12 ? 2.2 : 1.2}"/>`;
      const isMark = [3, 5, 7, 9, 12, 15, 17, 19].includes(f);
      svg += `<text x="${fretX(f)}" y="${H - 5}" text-anchor="middle" font-size="10.5" font-weight="${isMark ? '700' : '500'}" fill="${isMark ? '#94a3b8' : '#58647c'}">${f}</text>`;
    }

    // Strings (e thin -> E thick)
    const strWidths = [1.1, 1.35, 1.65, 2.0, 2.4, 2.9];
    for (let s = 0; s < 6; s++) {
      const y = strY(s);
      svg += `<line x1="${leftPad}" y1="${y}" x2="${W - rightPad}" y2="${y}" stroke="#64748b" stroke-width="${strWidths[s]}" opacity="0.72"/>`;
      svg += `<text x="12" y="${y + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#94a3b8">${STRING_NAMES[s]}</text>`;
    }

    // Draw background chord/scale/lens overlay (hidden in Blind Ear-Quiz Mode!)
    if (showAllNotes && !hideSpoilers) {
      for (let s = 0; s < 6; s++) {
        for (let f = 0; f <= FRETS; f++) {
          const midi = STRING_MIDI[s] + f;
          const pc = midi % 12;
          const relKey = (pc - keyPc + 12) % 12;
          const cx = fretX(f);
          const cy = strY(s);

          if (lens === 'guideTones') {
            if (pc === thirdPc) {
              svg += `<circle cx="${cx}" cy="${cy}" r="9.5" fill="#10b981" opacity="0.35" stroke="#10b981" stroke-width="1.8"/>`;
              svg += `<text x="${cx}" y="${cy + 3.2}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#6ee7b7">${thirdIv === 3 ? 'b3' : '3'}</text>`;
            } else if (pc === sevPc) {
              svg += `<circle cx="${cx}" cy="${cy}" r="9.5" fill="#a855f7" opacity="0.35" stroke="#a855f7" stroke-width="1.8"/>`;
              svg += `<text x="${cx}" y="${cy + 3.2}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#d8b4fe">${sevIv === 9 ? 'bb7' : 'b7'}</text>`;
            }
            continue;
          }

          if (lens === 'tensionHeatmap') {
            const inBluesOrMix = [0, 2, 3, 4, 5, 6, 7, 9, 10].includes(relKey);
            if (!inBluesOrMix) continue;
            const t = classifyTension(pc, chord, keyPc, 0);
            const col = t.bucket === 'rest' ? '#10b981' : (t.bucket === 'color' ? '#f59e0b' : '#ef4444');
            svg += `<circle cx="${cx}" cy="${cy}" r="8.2" fill="${col}" opacity="0.22" stroke="${col}" stroke-width="1.3"/>`;
            svg += `<text x="${cx}" y="${cy + 3.0}" text-anchor="middle" font-size="7.6" font-weight="700" fill="${col}">${INTERVAL_LABELS[relKey]}</text>`;
            continue;
          }

          if (lens === 'hybridSplit') {
            const inHybrid = [0, 2, 3, 4, 5, 6, 7, 9, 10].includes(relKey);
            if (!inHybrid) continue;
            const fam = classifyHybrid(pc, keyPc);
            const col = fam === 'major' ? '#fbbf24' : (fam === 'minor' ? '#ec4899' : '#38bdf8');
            svg += `<circle cx="${cx}" cy="${cy}" r="8.2" fill="${col}" opacity="0.24" stroke="${col}" stroke-width="1.4"/>`;
            svg += `<text x="${cx}" y="${cy + 3.0}" text-anchor="middle" font-size="7.6" font-weight="700" fill="${col}">${INTERVAL_LABELS[relKey]}</text>`;
            continue;
          }

          if (lens === 'rhythmSpace') {
            if (pc === chord.rootPc) {
              svg += `<circle cx="${cx}" cy="${cy}" r="7.5" fill="rgba(148,163,184,0.14)" stroke="#475569" stroke-width="1.2"/>`;
              svg += `<text x="${cx}" y="${cy + 3}" text-anchor="middle" font-size="7.8" font-weight="700" fill="#64748b">R</text>`;
            }
            continue;
          }

          // Default Lens 1: Chord-Tone Map (Standard)
          const inScale = scaleIntervals.has(relKey);
          const chordTone = chordRoleByPc[pc];
          const tensionTone = !chordTone ? keyTensionByPc[pc] : null;

          if (inScale && !chordTone) {
            svg += `<circle cx="${cx}" cy="${cy}" r="7.5" fill="rgba(148,163,184,0.12)" stroke="#475569" stroke-width="1.2"/>`;
          }

          if (chordTone) {
            const fills = {
              root: '#f59e0b', third: '#10b981', bthird: '#f43f5e',
              fifth: '#38bdf8', b5: '#e879f9', b7: '#a855f7',
              sixth: '#14b8a6', ninth: '#22d3ee'
            };
            const fill = fills[chordTone.kind] || '#64748b';
            svg += `<circle cx="${cx}" cy="${cy}" r="9.2" fill="${fill}" opacity="0.28" stroke="${fill}" stroke-width="1.5"/>`;
            svg += `<text x="${cx}" y="${cy + 3.2}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${fill}">${chordTone.label}</text>`;
          } else if (tensionTone && (inScale || tensionTone.kind === 'tension-b3' || tensionTone.kind === 'tension-b5')) {
            const tFills = {
              'tension-b3': '#fb7185', 'tension-b5': '#e879f9',
              'tension-6': '#2dd4bf', 'tension-9': '#67e8f9'
            };
            const col = tFills[tensionTone.kind];
            svg += `<circle cx="${cx}" cy="${cy}" r="6.5" fill="rgba(15,23,42,0.85)" stroke="${col}" stroke-width="1.2" stroke-dasharray="2 1.5"/>`;
            svg += `<text x="${cx}" y="${cy + 2.8}" text-anchor="middle" font-size="7.2" font-weight="700" fill="${col}">${tensionTone.label}</text>`;
          }
        }
      }
    }

    // Overlay Analytical Phrase notes cleanly grouped per (string, fret) & lens-colored!
    const grouped = new Map();
    const addSpot = (str, fret, n, isDouble) => {
      const key = str + ':' + fret;
      if (!grouped.has(key)) {
        grouped.set(key, {
          str, fret, pc: (STRING_MIDI[str] + fret) % 12,
          idxs: [], maxBend: 0, isDoubleOnly: true, active: false,
          hasOffBeat: false, hasOnBeat: false
        });
      }
      const g = grouped.get(key);
      g.idxs.push(n.idx);
      if (!isDouble) g.isDoubleOnly = false;
      if (!isDouble && (n.bend || 0) > g.maxBend) g.maxBend = n.bend || 0;
      if (n.idx === activeNoteIdx) g.active = true;
      if (isOffBeat(n.beat)) g.hasOffBeat = true;
      else g.hasOnBeat = true;
    };
    phraseNotes.forEach(n => {
      addSpot(n.str, n.fret, n, false);
      if (n.doubleStop) addSpot(n.doubleStop.str, n.doubleStop.fret, n, true);
    });

    grouped.forEach(g => {
      const cx = fretX(g.fret);
      const cy = strY(g.str);
      const isActive = g.active;
      const r = isActive ? 12.5 : 10;

      let bg = g.isDoubleOnly ? '#38bdf8' : '#fbbf24';
      let txtCol = '#0b0f19';
      let opacity = 1.0;

      if (hideSpoilers) {
        bg = '#64748b';
        txtCol = '#f8fafc';
      } else if (lens === 'guideTones') {
        const isGuide = g.pc === thirdPc || g.pc === sevPc || (g.maxBend >= 1 && ((g.pc + Math.round(g.maxBend)) % 12) === thirdPc);
        if (g.pc === thirdPc || (g.maxBend >= 1 && ((g.pc + Math.round(g.maxBend)) % 12) === thirdPc)) bg = '#10b981';
        else if (g.pc === sevPc) bg = '#a855f7';
        else { bg = '#334155'; txtCol = '#cbd5e1'; opacity = 0.55; }
        if (isGuide) txtCol = '#0b0f19';
      } else if (lens === 'tensionHeatmap') {
        const t = classifyTension(g.pc, chord, keyPc, g.maxBend);
        bg = t.bucket === 'rest' ? '#10b981' : (t.bucket === 'color' ? '#f59e0b' : '#ef4444');
        txtCol = t.bucket === 'tension' ? '#ffffff' : '#0b0f19';
      } else if (lens === 'hybridSplit') {
        const fam = classifyHybrid(g.pc, keyPc);
        bg = fam === 'major' ? '#fbbf24' : (fam === 'minor' ? '#ec4899' : '#38bdf8');
        txtCol = fam === 'minor' ? '#ffffff' : '#0b0f19';
      } else if (lens === 'rhythmSpace') {
        bg = g.hasOffBeat ? '#f97316' : '#38bdf8';
        txtCol = '#0b0f19';
      }

      if (isActive) {
        bg = '#ffffff';
        txtCol = '#0b0f19';
        opacity = 1.0;
      }

      const stroke = isActive ? '#f59e0b' : '#0b0f19';
      const displayNum = hideSpoilers ? '?' : (isActive ? String(activeNoteIdx) : String(g.idxs[0]));

      if (isActive) {
        svg += `<circle cx="${cx}" cy="${cy}" r="18" fill="rgba(251,191,36,0.34)"/>`;
      }
      svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${bg}" opacity="${opacity}" stroke="${stroke}" stroke-width="${isActive ? 2.5 : 1.5}"/>`;
      svg += `<text x="${cx}" y="${cy + 3.4}" text-anchor="middle" font-size="${isActive ? 10 : 9}" font-weight="800" fill="${txtCol}" opacity="${opacity}">${displayNum}</text>`;

      if (g.idxs.length > 1 && !isActive && !hideSpoilers) {
        svg += `<circle cx="${cx + 9.5}" cy="${cy + 8.5}" r="5.8" fill="#0b0f19" stroke="${bg}" stroke-width="1"/>`;
        svg += `<text x="${cx + 9.5}" y="${cy + 11.2}" text-anchor="middle" font-size="6.8" font-weight="800" fill="${bg}">×${g.idxs.length}</text>`;
      }
      if (g.maxBend > 0 && !hideSpoilers) {
        const bTxt = g.maxBend >= 3 ? '↑3' : (g.maxBend >= 2 ? '↑2' : (g.maxBend >= 1 ? '↑1' : '↑¼'));
        svg += `<text x="${cx}" y="${cy - 12.2}" text-anchor="middle" font-size="8.5" font-weight="800" fill="${isActive ? '#fde047' : '#fb7185'}">${bTxt}</text>`;
      }
    });

    const lensNames = {
      chordTones: 'Lens 1: Chord-Tone Map',
      guideTones: 'Lens 2: Guide-Tone Spine (3rds & b7s Only)',
      tensionHeatmap: 'Lens 3: Tension vs. Release Heatmap',
      hybridSplit: 'Lens 4: Major vs. Minor Hybrid Split',
      rhythmSpace: 'Lens 5: Rhythm & Anticipation Map',
      earQuiz: hideSpoilers ? 'Lens 6: Ear-Quiz Blind Mode (Spoilers Hidden)' : 'Lens 6: Ear-Quiz Revealed'
    };

    svg += `<text x="${leftPad}" y="15" font-size="11" font-weight="700" fill="#cbd5e1">Active Chord: <tspan fill="#fbbf24">${currentChord}</tspan>  ·  Key: <tspan fill="#38bdf8">${activeKey} Major Blues</tspan>  ·  <tspan fill="#a5b4fc">${lensNames[lens] || lensNames.chordTones}</tspan></text>`;
    svg += `</svg>`;
    return svg;
  }

  // =========================================================================
  // REAL-TIME WEB AUDIO API BACKING TRACK + LEAD PHRASE SYNTHESIZER
  // =========================================================================
  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  class BluesAudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.compressor = null;
      this.reverb = null;
      this.buses = {};
      this.volumes = { chords: 0.72, bass: 0.80, drums: 0.72, lead: 0.88 };
      this.mutes   = { chords: false, bass: false, drums: false, lead: false };

      this.isPlaying = false;
      this.timerId = null;
      this.lookahead = 0.14; // 140ms lookahead
      this.tickMs = 25;

      // Session state
      this.chords12 = ['A7','A7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'];
      this.momentBars = [0, 3]; // inclusive [start, end]
      this.loopMode = 'moment'; // 'moment' | 'full12'
      this.feel = 'Shuffle';    // '12/8 Slow Blues' | 'Shuffle' | 'Straight 8ths' | 'Jump/Uptempo'
      this.baseBpm = 90;
      this.tempoPct = 100;
      this.countIn = false;
      this.echoMode = false;    // Call-and-Response: Pass 1 Listen (phrase on) -> Pass 2 Your Turn (phrase muted)
      this.echoYourTurn = false;
      this.phraseNotes = [];    // already transposed

      this.currentBar = 0;      // 0..11
      this.currentBeat = 0;     // 0..3
      this.inCountIn = false;
      this.countInLeft = 0;
      this.nextBeatTime = 0;
      this.uiTimers = new Set();
      this.onUpdate = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -10;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.005;
        this.compressor.release.value = 0.15;

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.85;
        this.master.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        // Procedural warm studio room reverb
        this.reverb = this.createRoomReverb(1.15, 2.8);
        const revGain = this.ctx.createGain();
        revGain.gain.value = 0.22;
        this.reverb.connect(revGain);
        revGain.connect(this.master);

        ['chords', 'bass', 'drums', 'lead'].forEach(k => {
          const g = this.ctx.createGain();
          g.gain.value = this.mutes[k] ? 0 : this.volumes[k];
          g.connect(this.master);
          this.buses[k] = g;
        });

        // Subtle reverb sends for chords & lead
        const chordRev = this.ctx.createGain();
        chordRev.gain.value = 0.30;
        this.buses.chords.connect(chordRev);
        chordRev.connect(this.reverb);

        const leadRev = this.ctx.createGain();
        leadRev.gain.value = 0.34;
        this.buses.lead.connect(leadRev);
        leadRev.connect(this.reverb);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    createRoomReverb(duration, decay) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * duration);
      const buf = this.ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, decay);
          const n = (Math.random() * 2 - 1) * env;
          lp = lp * 0.65 + n * 0.35; // warm low-pass room tail
          data[i] = lp;
        }
      }
      const conv = this.ctx.createConvolver();
      conv.buffer = buf;
      return conv;
    }

    setMix(channel, vol, muted) {
      if (vol !== undefined) this.volumes[channel] = vol;
      if (muted !== undefined) this.mutes[channel] = muted;
      if (this.buses[channel] && this.ctx) {
        this.buses[channel].gain.setTargetAtTime(
          this.mutes[channel] ? 0 : this.volumes[channel],
          this.ctx.currentTime,
          0.02
        );
      }
    }

    getEffectiveBpm() {
      return Math.max(30, Math.min(220, Math.round(this.baseBpm * (this.tempoPct / 100))));
    }

    getBeatSec() {
      return 60 / this.getEffectiveBpm();
    }

    loadSession(cfg) {
      if (cfg.chords12) this.chords12 = cfg.chords12.slice();
      if (cfg.momentBars) this.momentBars = cfg.momentBars.slice();
      if (cfg.feel) this.feel = cfg.feel;
      if (cfg.baseBpm) this.baseBpm = cfg.baseBpm;
      if (cfg.phraseNotes) this.phraseNotes = cfg.phraseNotes.slice();
      if (cfg.loopMode) this.loopMode = cfg.loopMode;
      // Keep current bar inside range if moment changed
      if (this.loopMode === 'moment') {
        if (this.currentBar < this.momentBars[0] || this.currentBar > this.momentBars[1]) {
          this.currentBar = this.momentBars[0];
          this.currentBeat = 0;
        }
      }
    }

    clearUiTimers() {
      this.uiTimers.forEach(t => clearTimeout(t));
      this.uiTimers.clear();
    }

    setEchoMode(enabled) {
      this.echoMode = !!enabled;
      if (!this.echoMode) {
        this.echoYourTurn = false;
        this.clearUiTimers();
      }
    }

    jumpToBar(barIdx) {
      this.clearUiTimers();
      this.currentBar = Math.max(0, Math.min(11, barIdx));
      this.currentBeat = 0;
      if (this.onUpdate) {
        this.onUpdate({ bar: this.currentBar, beat: 0, activeNoteIdx: -1, inCountIn: false, echoYourTurn: this.echoMode && this.echoYourTurn });
      }
    }

    start(fromBar) {
      if (!this.ensureContext()) return;
      this.stop();
      this.isPlaying = true;
      this.currentBar = fromBar !== undefined ? fromBar : (this.loopMode === 'moment' ? this.momentBars[0] : 0);
      this.currentBeat = 0;
      this.echoYourTurn = false;
      this.inCountIn = this.countIn;
      this.countInLeft = this.countIn ? 4 : 0;
      this.nextBeatTime = this.ctx.currentTime + 0.06;
      this.timerId = setInterval(() => this.scheduler(), this.tickMs);
    }

    stop() {
      this.isPlaying = false;
      this.echoYourTurn = false;
      if (this.timerId) { clearInterval(this.timerId); this.timerId = null; }
      this.clearUiTimers();
      if (this.onUpdate) {
        this.onUpdate({ bar: this.currentBar, beat: -1, activeNoteIdx: -1, inCountIn: false, echoYourTurn: false, stopped: true });
      }
    }

    scheduler() {
      if (!this.isPlaying || !this.ctx) return;
      while (this.nextBeatTime < this.ctx.currentTime + this.lookahead) {
        this.scheduleBeat(this.nextBeatTime);
        this.advanceBeat();
      }
    }

    advanceBeat() {
      this.nextBeatTime += this.getBeatSec();
      if (this.inCountIn) {
        this.countInLeft--;
        if (this.countInLeft <= 0) {
          this.inCountIn = false;
          this.currentBeat = 0;
        }
        return;
      }
      this.currentBeat++;
      if (this.currentBeat >= 4) {
        this.currentBeat = 0;
        this.currentBar++;
        const lo = this.loopMode === 'moment' ? this.momentBars[0] : 0;
        const hi = this.loopMode === 'moment' ? this.momentBars[1] : 11;
        if (this.currentBar > hi) {
          this.currentBar = lo;
          if (this.echoMode) this.echoYourTurn = !this.echoYourTurn;
        }
      }
    }

    scheduleUi(time, payload) {
      const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
      const id = setTimeout(() => {
        this.uiTimers.delete(id);
        if (this.isPlaying && this.onUpdate) this.onUpdate(payload);
      }, delayMs);
      this.uiTimers.add(id);
    }

    scheduleBeat(t) {
      const beatSec = this.getBeatSec();

      if (this.inCountIn) {
        const beatNum = 4 - this.countInLeft;
        this.playStickClick(t, beatNum === 0 ? 1.0 : 0.7);
        this.scheduleUi(t, { bar: this.currentBar, beat: beatNum, activeNoteIdx: -1, inCountIn: true, echoYourTurn: false });
        return;
      }

      const bar = this.currentBar;
      const beat = this.currentBeat;
      const isYourTurn = this.echoMode && this.echoYourTurn;
      const lo = this.loopMode === 'moment' ? this.momentBars[0] : 0;
      const hi = this.loopMode === 'moment' ? this.momentBars[1] : 11;
      const nextBarIdx = (bar >= hi) ? lo : (bar + 1);
      const chordSym = this.chords12[bar] || 'A7';
      const chord = parseChord(chordSym);
      const nextChord = parseChord(this.chords12[nextBarIdx] || chordSym);

      // Update UI beat cursor
      this.scheduleUi(t, { bar, beat, activeNoteIdx: -1, inCountIn: false, echoYourTurn: isYourTurn });

      // 1. Drums
      this.scheduleDrums(t, beat, beatSec);

      // 2. Bassline
      this.scheduleBass(t, beat, beatSec, chord, nextChord);

      // 3. Comping Chords
      this.scheduleComp(t, beat, beatSec, chord);

      // 4. Analytical Phrase Lead Synth (automatically muted during "Your Turn" pass in Echo Mode)
      const phraseBarOffset = bar - this.momentBars[0];
      if (phraseBarOffset >= 0 && bar <= this.momentBars[1]) {
        this.phraseNotes.forEach(n => {
          if (n.bar === phraseBarOffset && n.beat >= beat && n.beat < beat + 1) {
            const offsetSec = (n.beat - beat) * beatSec;
            const noteTime = t + offsetSec;
            const durSec = Math.max(0.08, n.dur * beatSec);
            if (!isYourTurn) {
              this.playLeadNote(noteTime, durSec, n);
            }
            this.scheduleUi(noteTime, { bar, beat, activeNoteIdx: n.idx, inCountIn: false, echoYourTurn: isYourTurn });
          }
        });
      }
    }

    // --- Synthesizers ---
    playStickClick(t, accent) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent > 0.8 ? 1650 : 1220, t);
      g.gain.setValueAtTime(0.28 * accent, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      osc.connect(g);
      g.connect(this.buses.drums);
      osc.start(t);
      osc.stop(t + 0.04);
    }

    playKick(t, vel = 0.85) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(132, t);
      osc.frequency.exponentialRampToValueAtTime(46, t + 0.11);
      g.gain.setValueAtTime(vel * 0.72, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.buses.drums);
      osc.start(t);
      osc.stop(t + 0.26);
    }

    playSnare(t, vel = 0.65, rimshot = false) {
      // Filtered noise
      const len = Math.floor(this.ctx.sampleRate * (rimshot ? 0.08 : 0.16));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = rimshot ? 1900 : 1450;
      bp.Q.value = rimshot ? 2.4 : 0.9;

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(vel * (rimshot ? 0.36 : 0.44), t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + (rimshot ? 0.065 : 0.14));
      noise.connect(bp); bp.connect(ng); ng.connect(this.buses.drums);
      noise.start(t);

      // Body tone
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(rimshot ? 410 : 185, t);
      osc.frequency.exponentialRampToValueAtTime(rimshot ? 290 : 115, t + 0.06);
      og.gain.setValueAtTime(vel * 0.32, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(og); og.connect(this.buses.drums);
      osc.start(t); osc.stop(t + 0.09);
    }

    playHat(t, vel = 0.22, open = false) {
      const dur = open ? 0.16 : 0.048;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6800;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vel, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(hp); hp.connect(g); g.connect(this.buses.drums);
      src.start(t);
    }

    scheduleDrums(t, beat, beatSec) {
      if (this.feel === '12/8 Slow Blues') {
        // 3 triplet ride ticks per beat + deep kick on 1 & 3 + warm rimshot on 2 & 4
        this.playHat(t, 0.22, false);
        this.playHat(t + beatSec / 3, 0.11, false);
        this.playHat(t + (beatSec * 2) / 3, 0.15, false);
        if (beat === 0) this.playKick(t, 0.85);
        if (beat === 2) { this.playKick(t, 0.65); this.playKick(t + (beatSec * 2) / 3, 0.45); }
        if (beat === 1 || beat === 3) this.playSnare(t, 0.62, true);
      } else if (this.feel === 'Straight 8ths') {
        this.playHat(t, 0.24, false);
        this.playHat(t + beatSec * 0.5, 0.15, false);
        if (beat === 0 || beat === 2) this.playKick(t, 0.88);
        if (beat === 2) this.playKick(t + beatSec * 0.5, 0.55);
        if (beat === 1 || beat === 3) this.playSnare(t, 0.72, false);
      } else if (this.feel === 'Jump/Uptempo') {
        const swing = 0.64;
        this.playHat(t, 0.23, false);
        if (beat === 1 || beat === 3) this.playHat(t + beatSec * swing, 0.16, false);
        if (beat === 0 || beat === 2) this.playKick(t, 0.76);
        if (beat === 1 || beat === 3) this.playSnare(t, 0.64, false);
      } else {
        // Classic Shuffle (2:1 triplet swing)
        const swing = 2 / 3;
        this.playHat(t, 0.24, false);
        this.playHat(t + beatSec * swing, 0.17, false);
        if (beat === 0 || beat === 2) this.playKick(t, 0.84);
        if (beat === 1 || beat === 3) this.playSnare(t, 0.70, false);
      }
    }

    playBassNote(t, midi, durSec, vel = 0.75) {
      const osc = this.ctx.createOscillator();
      const sub = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      const freq = midiToFreq(midi);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq, t);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, t);
      lp.frequency.exponentialRampToValueAtTime(210, t + Math.min(durSec, 0.25));

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.48, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + durSec);

      osc.connect(lp); sub.connect(lp); lp.connect(g); g.connect(this.buses.bass);
      osc.start(t); sub.start(t);
      osc.stop(t + durSec + 0.02); sub.stop(t + durSec + 0.02);
    }

    scheduleBass(t, beat, beatSec, chord, nextChord) {
      const r = chord.bassMidi;
      const third = chord.quality === 'm7' || chord.quality === 'dim7' ? 3 : 4;
      const fifth = chord.quality === 'dim7' ? 6 : 7;
      const sixth = chord.quality === 'dim7' ? 9 : 9;

      if (this.feel === '12/8 Slow Blues') {
        const pattern = [r, r + third, r + fifth, r + sixth];
        this.playBassNote(t, pattern[beat], beatSec * 0.88, beat === 0 ? 0.85 : 0.68);
        if (beat === 3) {
          // Smooth approach into next bar's actual chord (avoid b2 clash when chord stays static!)
          const approach = nextChord.bassMidi === r
            ? (r + 10) // b7 blues turnaround pickup into static chord
            : (nextChord.bassMidi > r ? nextChord.bassMidi - 1 : nextChord.bassMidi + 1);
          this.playBassNote(t + (beatSec * 2) / 3, approach, beatSec * 0.35, 0.58);
        }
      } else if (this.feel === 'Straight 8ths') {
        const notes = [
          [r, r],
          [r + third, r + fifth],
          [r + sixth, r + fifth],
          [r + 10, r + fifth]
        ][beat];
        this.playBassNote(t, notes[0], beatSec * 0.44, 0.78);
        this.playBassNote(t + beatSec * 0.5, notes[1], beatSec * 0.44, 0.65);
      } else {
        // Walking / Shuffle boogie bass
        const walk = [r, r + third, r + fifth, r + sixth];
        this.playBassNote(t, walk[beat], beatSec * 0.72, beat === 0 ? 0.85 : 0.70);
        if (this.feel === 'Shuffle' && (beat === 1 || beat === 3)) {
          const skip = beat === 1
            ? (r + fifth)
            : (nextChord.bassMidi === r ? (r + 10) : (nextChord.bassMidi - 1));
          this.playBassNote(t + beatSec * (2 / 3), skip, beatSec * 0.30, 0.55);
        }
      }
    }

    playChordVoicing(t, midiArr, durSec, vel = 0.45) {
      midiArr.forEach((m, i) => {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        const f = midiToFreq(m);
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(f, t);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(f * 2, t); // warm Wurlitzer/Rhodes 2nd harmonic

        const g2 = this.ctx.createGain();
        g2.gain.value = 0.16;

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1750, t);
        lp.frequency.exponentialRampToValueAtTime(720, t + Math.min(durSec, 0.45));

        const st = t + i * 0.008; // gentle realistic strum/roll
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime((vel / midiArr.length) * 0.55, st + 0.018);
        g.gain.exponentialRampToValueAtTime(0.001, st + durSec);

        osc1.connect(lp); osc2.connect(g2); g2.connect(lp);
        lp.connect(g); g.connect(this.buses.chords);
        osc1.start(st); osc2.start(st);
        osc1.stop(st + durSec + 0.03); osc2.stop(st + durSec + 0.03);
      });
    }

    scheduleComp(t, beat, beatSec, chord) {
      if (this.feel === '12/8 Slow Blues') {
        if (beat === 0) this.playChordVoicing(t, chord.voicingMidi, beatSec * 1.9, 0.48);
        if (beat === 2) this.playChordVoicing(t, chord.voicingMidi, beatSec * 1.6, 0.36);
      } else if (this.feel === 'Straight 8ths') {
        if (beat === 0 || beat === 2) this.playChordVoicing(t, chord.voicingMidi, beatSec * 0.85, 0.44);
        if (beat === 3) this.playChordVoicing(t + beatSec * 0.5, chord.voicingMidi, beatSec * 0.45, 0.32);
      } else {
        // Shuffle / Jump swinging comp hits
        if (beat === 0) this.playChordVoicing(t, chord.voicingMidi, beatSec * 1.1, 0.46);
        if (beat === 1) this.playChordVoicing(t + beatSec * (2 / 3), chord.voicingMidi, beatSec * 0.55, 0.34);
        if (beat === 3) this.playChordVoicing(t, chord.voicingMidi, beatSec * 0.65, 0.32);
      }
    }

    // Warm overdriven plucked blues-guitar voice with continuous bends & vibrato
    playLeadVoice(t, durSec, midi, bend, bendRelease, slideFrom, vib, volScale) {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const shaper = this.ctx.createWaveShaper();
      const bp = this.ctx.createBiquadFilter();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      // Gentle tube overdrive curve
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = Math.tanh(x * 2.4);
      }
      shaper.curve = curve;

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';

      const baseFreq = midiToFreq(midi);
      const startFreq = slideFrom ? midiToFreq(midi + slideFrom) : baseFreq;
      osc1.frequency.setValueAtTime(startFreq, t);
      osc2.frequency.setValueAtTime(startFreq, t);

      if (slideFrom) {
        osc1.frequency.exponentialRampToValueAtTime(baseFreq, t + Math.min(0.08, durSec * 0.35));
        osc2.frequency.exponentialRampToValueAtTime(baseFreq, t + Math.min(0.08, durSec * 0.35));
      }

      if (bend && bend > 0) {
        const peakFreq = midiToFreq(midi + bend);
        const bendStart = t + Math.min(0.04, durSec * 0.12);
        const bendPeak  = t + Math.min(0.18, durSec * 0.45);
        osc1.frequency.setValueAtTime(baseFreq, bendStart);
        osc2.frequency.setValueAtTime(baseFreq, bendStart);
        osc1.frequency.exponentialRampToValueAtTime(peakFreq, bendPeak);
        osc2.frequency.exponentialRampToValueAtTime(peakFreq, bendPeak);
        if (bendRelease) {
          const relStart = t + durSec * 0.62;
          const relEnd   = t + durSec * 0.90;
          osc1.frequency.setValueAtTime(peakFreq, relStart);
          osc2.frequency.setValueAtTime(peakFreq, relStart);
          osc1.frequency.exponentialRampToValueAtTime(baseFreq, relEnd);
          osc2.frequency.exponentialRampToValueAtTime(baseFreq, relEnd);
        }
      }

      // Delayed finger vibrato on sustained target notes
      let lfo = null;
      if (vib && durSec > 0.32) {
        lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.frequency.value = 5.6;
        lfoGain.gain.setValueAtTime(0, t);
        lfoGain.gain.setValueAtTime(0, t + 0.16);
        lfoGain.gain.linearRampToValueAtTime(baseFreq * 0.012, t + 0.34);
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.frequency);
        lfoGain.connect(osc2.frequency);
        lfo.start(t);
        lfo.stop(t + durSec + 0.05);
      }

      // Guitar cabinet vocal filter
      bp.type = 'peaking';
      bp.frequency.value = 1150;
      bp.Q.value = 1.2;
      bp.gain.value = 4.5;

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, t);
      lp.frequency.exponentialRampToValueAtTime(1650, t + Math.min(durSec, 0.45));

      const amp = 0.25 * volScale;
      const attackEnd = t + Math.min(0.012, durSec * 0.2);
      const decayEnd = Math.max(attackEnd + 0.005, t + Math.min(0.12, durSec * 0.45));
      const releaseStart = Math.max(decayEnd + 0.005, t + Math.max(0.05, durSec - 0.05));
      const releaseEnd = Math.max(releaseStart + 0.02, t + durSec + 0.04);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, attackEnd);
      g.gain.exponentialRampToValueAtTime(amp * 0.62, decayEnd);
      g.gain.linearRampToValueAtTime(amp * 0.56, releaseStart);
      g.gain.exponentialRampToValueAtTime(0.0008, releaseEnd);

      osc1.connect(shaper); osc2.connect(shaper);
      shaper.connect(bp); bp.connect(lp); lp.connect(g); g.connect(this.buses.lead);

      osc1.start(t); osc2.start(t);
      osc1.stop(releaseEnd + 0.02); osc2.stop(releaseEnd + 0.02);
    }

    playLeadNote(t, durSec, n) {
      const scale = n.doubleStop ? 0.74 : 1.0;
      this.playLeadVoice(t, durSec, n.midi, n.bend, n.bendRelease, n.slideFrom, n.vib, scale);
      if (n.doubleStop) {
        this.playLeadVoice(t + 0.008, durSec, n.doubleStop.midi, 0, false, 0, false, scale);
      }
    }
  }

  window.AtlasTheory = {
    KEYS,
    SCALES,
    STRING_NAMES,
    STRING_MIDI,
    keyToPc,
    pcToName,
    parseChord,
    transposeChord,
    transposeProgression,
    transposePhrase,
    generateAsciiTab,
    analyzeLensData,
    renderFretboardSVG,
    BluesAudioEngine
  };
})();
