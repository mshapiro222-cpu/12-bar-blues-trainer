// Main Interactive Application Controller — Phase 2 (8 Artists / 80 Verified Moments / 6 Strictly Mutually Exclusive Lenses)
(function () {
  'use strict';

  const T = window.AtlasTheory;
  const META = window.ATLAS_META;
  const ALL_EXAMPLES = [
    ...(window.ATLAS_TBONE || []),
    ...(window.ATLAS_BB || []),
    ...(window.ATLAS_FREDDIE || []),
    ...(window.ATLAS_ALBERT || []),
    ...(window.ATLAS_CLAPTON || []),
    ...(window.ATLAS_HENDRIX || []),
    ...(window.ATLAS_PAGE || []),
    ...(window.ATLAS_SRV || [])
  ];

  const EAR_OPTIONS = [
    'Root Resolution (R)',
    'Major 3rd / b3→3',
    'Major 6th / 13th',
    'Flat 7th (b7)',
    '9th Extension',
    'Blue Note (b5)',
    'Double-Stop',
    'Whole / 1.5-Step Bend'
  ];

  const STORAGE_KEY = 'mbta_progress_v2';
  const engine = new T.BluesAudioEngine();

  const state = {
    activeTab: 'atlas',          // 'atlas' | 'ab' | 'lab' | 'roadmap'
    selectedId: 'BB01',          // iconic opening default
    lockToA: false,
    activeKey: 'Db',
    scaleOverlay: 'mixolydian',
    loopMode: 'moment',          // 'moment' | 'full12'
    tempoPct: 100,
    countIn: false,
    echoMode: false,             // Call-and-Response Echo: Pass 1 Listen -> Pass 2 Your Turn (phrase muted)
    echoYourTurn: false,

    // Strictly Mutually Exclusive Analytical Lens (Single-Select per Example)
    activeLens: 'chordTones',    // 'chordTones' | 'guideTones' | 'tensionHeatmap' | 'hybridSplit' | 'rhythmSpace' | 'earQuiz'
    guideSkeletonAudio: false,   // Only active inside Lens 2 (Guide-Tone Spine)
    earQuizPicks: {},            // Only active inside Lens 6 (Ear-Quiz Blind Mode)
    earQuizRevealed: false,

    // Live cursor state
    currentBar: 0,
    currentBeat: -1,
    activeNoteIdx: -1,

    // Library filters
    filters: {
      search: '',
      artist: 'all',
      tag: 'all',
      feel: 'all',
      key: 'all'
    },

    // A/B Compare state
    abSetId: META.abSets[0].id,
    abArtistId: 'tbone',

    // Tension Lab state
    labFeel: 'Shuffle',
    labHarmonicId: 'quick',
    labApproachId: 'hybridMix',

    // Persisted progress
    practiced: {},
    weeksDone: {}
  };

  function isPlainObj(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('mbta_progress_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isPlainObj(parsed)) {
          state.practiced = isPlainObj(parsed.practiced) ? parsed.practiced : {};
          state.weeksDone = isPlainObj(parsed.weeksDone) ? parsed.weeksDone : {};
        }
      }
    } catch (e) { /* offline fallback */ }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        practiced: state.practiced,
        weeksDone: state.weeksDone
      }));
    } catch (e) { /* ignore private/quota */ }
    updateTopStats();
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getSelectedExample() {
    return ALL_EXAMPLES.find(e => e.id === state.selectedId) || ALL_EXAMPLES[0];
  }

  function getEffectiveLens() {
    return state.activeTab === 'atlas' ? state.activeLens : 'chordTones';
  }

  function getActiveSessionData() {
    if (state.activeTab === 'ab') {
      const set = META.abSets.find(s => s.id === state.abSetId) || META.abSets[0];
      const art = META.artists[state.abArtistId] || META.artists.bb;
      const ph = set.phrases[state.abArtistId] || set.phrases.bb;
      const activeKey = state.lockToA ? 'A' : state.activeKey;
      const chords12 = T.transposeProgression(set.chords12, 'A', activeKey);
      const transposed = T.transposePhrase(ph.notes, activeKey);
      return {
        artistName: art.name,
        artistColor: art.color,
        title: set.title + ' — ' + art.name,
        modeLabel: 'A/B Compare · Same Backing Track',
        feel: set.feel,
        baseBpm: set.bpm,
        origKey: 'A',
        activeKey,
        chords12,
        momentBars: set.momentBars,
        transposed,
        audioNotes: transposed.notes,
        loopMode: state.loopMode,
        lensData: null
      };
    }

    if (state.activeTab === 'lab') {
      const variant = META.tensionLab.harmonicVariants.find(v => v.id === state.labHarmonicId) || META.tensionLab.harmonicVariants[0];
      const app = META.tensionLab.approaches[state.labApproachId] || META.tensionLab.approaches.hybridMix;
      const activeKey = state.lockToA ? 'A' : state.activeKey;
      const chords12 = T.transposeProgression(variant.chordsA, 'A', activeKey);
      // Dynamically derive exact 3rd & b7 Guide-Tone Skeleton for ANY selected harmonic variant!
      let transposed;
      if (state.labApproachId === 'guideTones') {
        const dynamicGuide = T.analyzeLensData([], chords12, 0, activeKey, state.labFeel).guideSkeletonNotes;
        transposed = { shift: 0, notes: dynamicGuide, minFret: 3, maxFret: 14 };
      } else {
        transposed = T.transposePhrase(app.notes, activeKey);
      }
      const bpmMap = { '12/8 Slow Blues': 62, 'Shuffle': 96, 'Straight 8ths': 122 };
      return {
        artistName: 'Tension Lab',
        artistColor: app.color,
        title: app.name + ' (' + variant.name + ')',
        modeLabel: 'Ear-Training Sandbox · Full 12 Bars',
        feel: state.labFeel,
        baseBpm: bpmMap[state.labFeel] || 96,
        origKey: 'A',
        activeKey,
        chords12,
        momentBars: [0, 11],
        transposed,
        audioNotes: transposed.notes,
        loopMode: 'full12',
        lensData: null
      };
    }

    // Default: Atlas & Library (with 6 Mutually Exclusive Lenses!)
    const ex = getSelectedExample();
    const art = META.artists[ex.artistId];
    const activeKey = state.lockToA ? 'A' : state.activeKey;
    const chords12 = T.transposeProgression(ex.chords12, ex.origKey, activeKey);
    const transposed = T.transposePhrase(ex.phraseModel, activeKey);
    const momentChords = chords12.slice(ex.momentBars[0], ex.momentBars[1] + 1);
    const lensData = T.analyzeLensData(transposed.notes, momentChords, ex.momentBars[0], activeKey, ex.feel);

    const useGuideAudio = (state.activeLens === 'guideTones' && state.guideSkeletonAudio);
    const lensObj = META.lenses.find(l => l.id === state.activeLens) || META.lenses[0];

    return {
      artistName: ex.artist,
      artistColor: art ? art.color : '#f59e0b',
      title: ex.song + ' (' + ex.id + ')',
      modeLabel: useGuideAudio
        ? 'Lens 2 Audio: Guide-Tone Skeleton (3rds & b7s)'
        : ('Lens: ' + lensObj.short + ' · Bars ' + (ex.momentBars[0] + 1) + '–' + (ex.momentBars[1] + 1)),
      feel: ex.feel,
      baseBpm: ex.bpm,
      origKey: ex.origKey,
      activeKey,
      chords12,
      momentBars: ex.momentBars,
      transposed,
      audioNotes: useGuideAudio ? lensData.guideSkeletonNotes : transposed.notes,
      loopMode: state.loopMode,
      lensData
    };
  }

  function syncEngineAndDeck(resetBar) {
    const sess = getActiveSessionData();
    engine.tempoPct = state.tempoPct;
    engine.countIn = state.countIn;
    engine.setEchoMode(state.echoMode);
    engine.loadSession({
      chords12: sess.chords12,
      momentBars: sess.momentBars,
      feel: sess.feel,
      baseBpm: sess.baseBpm,
      phraseNotes: sess.audioNotes,
      loopMode: sess.loopMode
    });

    if (resetBar) {
      state.currentBar = sess.loopMode === 'moment' ? sess.momentBars[0] : 0;
      state.currentBeat = -1;
      state.activeNoteIdx = -1;
      engine.currentBar = state.currentBar;
    } else if (state.currentBar < 0 || state.currentBar > 11) {
      state.currentBar = sess.momentBars[0];
    }

    renderStudioDeck(sess);
    if (state.activeTab === 'atlas') renderDeepCard(sess);
    if (state.activeTab === 'ab') renderABView(sess);
    if (state.activeTab === 'lab') renderLabView(sess);
  }

  function updateTopStats() {
    const practicedCount = Object.keys(state.practiced).filter(k => state.practiced[k]).length;
    const weeksCount = Object.keys(state.weeksDone).filter(k => state.weeksDone[k]).length;
    document.getElementById('statTotal').textContent = String(ALL_EXAMPLES.length);
    document.getElementById('statPracticed').textContent = practicedCount + ' / ' + ALL_EXAMPLES.length;
    document.getElementById('statWeeks').textContent = weeksCount + ' / 12';
  }

  function getLegendHtml(lens, earRevealed) {
    if (lens === 'guideTones') {
      return `
        <span class="leg-item"><span class="leg-dot" style="background:#10b981;"></span>Chord 3rd (Guide)</span>
        <span class="leg-item"><span class="leg-dot" style="background:#a855f7;"></span>Chord b7 (Guide)</span>
        <span class="leg-item"><span class="leg-dot" style="background:#334155;"></span>Non-Guide Phrase Note</span>`;
    }
    if (lens === 'tensionHeatmap') {
      return `
        <span class="leg-item"><span class="leg-dot" style="background:#10b981;"></span>Safe Rest (R, 5, 6/13)</span>
        <span class="leg-item"><span class="leg-dot" style="background:#f59e0b;"></span>Active Color (3, b7, 9, 4)</span>
        <span class="leg-item"><span class="leg-dot" style="background:#ef4444;"></span>High Tension (b3, b5, Bends)</span>`;
    }
    if (lens === 'hybridSplit') {
      return `
        <span class="leg-item"><span class="leg-dot" style="background:#fbbf24;"></span>Major-Only (9, 3, 6/13)</span>
        <span class="leg-item"><span class="leg-dot" style="background:#ec4899;"></span>Minor-Only (b3, 4, b5, b7)</span>
        <span class="leg-item"><span class="leg-dot" style="background:#38bdf8;"></span>Shared Pillars (R, 5)</span>`;
    }
    if (lens === 'rhythmSpace') {
      return `
        <span class="leg-item"><span class="leg-dot" style="background:#38bdf8;"></span>On-Beat Anchor</span>
        <span class="leg-item"><span class="leg-dot" style="background:#f97316;"></span>Syncopated / Anticipated Off-Beat</span>
        <span class="leg-item"><span class="leg-dot" style="background:#475569;"></span>Chord Root Ref</span>`;
    }
    if (lens === 'earQuiz' && !earRevealed) {
      return `<span class="leg-item"><span class="leg-dot" style="background:#64748b;"></span>Mystery Pin (?) — Listen first, then Reveal Answer below</span>`;
    }
    return `
      <span class="leg-item"><span class="leg-dot" style="background:#f59e0b;"></span>R</span>
      <span class="leg-item"><span class="leg-dot" style="background:#10b981;"></span>3</span>
      <span class="leg-item"><span class="leg-dot" style="background:#38bdf8;"></span>5</span>
      <span class="leg-item"><span class="leg-dot" style="background:#a855f7;"></span>b7</span>
      <span class="leg-item"><span class="leg-dot" style="background:#fb7185;"></span>b3</span>
      <span class="leg-item"><span class="leg-dot" style="background:#e879f9;"></span>b5</span>
      <span class="leg-item"><span class="leg-dot" style="background:#14b8a6;"></span>6/13</span>
      <span class="leg-item"><span class="leg-dot" style="background:#fbbf24;border:1px solid #fff;"></span>Phrase #</span>`;
  }

  function renderStudioDeck(sess) {
    const deck = document.getElementById('studioDeck');
    deck.classList.toggle('hidden', state.activeTab === 'roadmap' && !engine.isPlaying);

    const badge = document.getElementById('deckArtistBadge');
    badge.textContent = sess.artistName;
    badge.style.background = sess.artistColor;
    document.getElementById('deckSongTitle').textContent = sess.title;
    document.getElementById('deckModePill').textContent = sess.modeLabel;
    document.getElementById('deckFeelPill').textContent = sess.feel + ' · ' + engine.getEffectiveBpm() + ' BPM';

    const btnPlay = document.getElementById('btnPlay');
    btnPlay.innerHTML = engine.isPlaying ? '&#9632; Stop' : '&#9654; Play';
    btnPlay.classList.toggle('playing', engine.isPlaying);

    const btnLoop = document.getElementById('btnLoopMode');
    if (state.activeTab === 'lab') {
      btnLoop.textContent = 'Loop: Full 12-Bar Chorus';
      btnLoop.classList.add('active');
      btnLoop.disabled = true;
    } else {
      btnLoop.disabled = false;
      const mText = 'Bars ' + (sess.momentBars[0] + 1) + '–' + (sess.momentBars[1] + 1);
      btnLoop.textContent = state.loopMode === 'moment' ? ('Loop: Moment (' + mText + ')') : 'Loop: Full 12-Bar Form';
      btnLoop.classList.toggle('active', state.loopMode === 'moment');
    }

    const btnEcho = document.getElementById('btnEchoMode');
    btnEcho.textContent = state.echoMode ? 'Echo: On (Listen → You)' : 'Echo: Off';
    btnEcho.classList.toggle('active', state.echoMode);

    const btnCountIn = document.getElementById('btnCountIn');
    btnCountIn.textContent = state.countIn ? 'Count-In: On (1 Bar)' : 'Count-In: Off';
    btnCountIn.classList.toggle('active', state.countIn);

    const btnLockA = document.getElementById('btnLockA');
    btnLockA.classList.toggle('active', state.lockToA);
    btnLockA.textContent = state.lockToA ? 'Locked to A ✓' : 'Lock All to A';

    const selKey = document.getElementById('selKey');
    selKey.value = sess.activeKey;
    selKey.disabled = state.lockToA;

    document.getElementById('rngTempo').value = String(state.tempoPct);
    document.getElementById('tempoReadout').textContent = state.tempoPct + '% · ' + engine.getEffectiveBpm();

    const effLens = getEffectiveLens();
    const selScale = document.getElementById('selScaleOverlay');
    selScale.disabled = (effLens !== 'chordTones');
    selScale.title = effLens !== 'chordTones' ? 'Scale overlay is overridden by the active Analytical Lens' : '';
    document.getElementById('fbLegend').innerHTML = getLegendHtml(effLens, state.earQuizRevealed);

    const status = document.getElementById('deckStatus');
    if (!engine.isPlaying) {
      status.className = 'deck-status idle';
      status.textContent = state.echoMode ? 'Echo Ready (Pass 1 Listen → Pass 2 You)' : 'Ready — Press Play or Space';
    } else if (state.echoMode) {
      if (state.echoYourTurn) {
        status.className = 'deck-status echo-yourturn';
        status.textContent = 'YOUR TURN — Play It Back! · Bar ' + (state.currentBar + 1) + ' (' + sess.chords12[state.currentBar] + ')';
      } else {
        status.className = 'deck-status echo-listen';
        status.textContent = 'LISTEN (Guide Phrase) · Bar ' + (state.currentBar + 1) + ' (' + sess.chords12[state.currentBar] + ')';
      }
    } else {
      const inMoment = state.currentBar >= sess.momentBars[0] && state.currentBar <= sess.momentBars[1];
      status.className = 'deck-status';
      status.textContent = inMoment
        ? ('Playing Bar ' + (state.currentBar + 1) + ' (' + sess.chords12[state.currentBar] + ') · Phrase Active')
        : ('Playing Bar ' + (state.currentBar + 1) + ' (' + sess.chords12[state.currentBar] + ') · Backing Track');
    }

    // Render 12-bar chord strip
    const strip = document.getElementById('chordStrip');
    let stripHtml = '';
    for (let b = 0; b < 12; b++) {
      const inMom = b >= sess.momentBars[0] && b <= sess.momentBars[1];
      const isAct = b === state.currentBar;
      let dots = '';
      for (let bt = 0; bt < 4; bt++) {
        dots += `<span class="beat-dot${isAct && bt === state.currentBeat ? ' lit' : ''}"></span>`;
      }
      stripHtml += `
        <div class="bar-cell${inMom ? ' in-moment' : ''}${isAct ? ' active-bar' : ''}" data-bar="${b}" title="Click to jump to Bar ${b + 1}">
          <span class="bar-num">Bar ${b + 1}</span>
          <span class="bar-chord">${escapeHtml(sess.chords12[b])}</span>
          <div class="beat-dots">${dots}</div>
        </div>`;
    }
    strip.innerHTML = stripHtml;

    // Render Live Synchronized SVG Fretboard (transformed by the active Mutually Exclusive Lens!)
    const currentChord = sess.chords12[state.currentBar] || sess.chords12[0];
    let displayNotes = sess.audioNotes;
    if (state.activeTab === 'lab') {
      const chunkStart = Math.floor(state.currentBar / 4) * 4;
      displayNotes = sess.transposed.notes.filter(n => n.bar >= chunkStart && n.bar < chunkStart + 4);
    }
    document.getElementById('fretboardWrap').innerHTML = T.renderFretboardSVG({
      activeKey: sess.activeKey,
      currentChord,
      scaleOverlay: state.scaleOverlay,
      phraseNotes: displayNotes,
      activeNoteIdx: state.activeNoteIdx,
      lens: effLens,
      earRevealed: state.earQuizRevealed
    });
  }

  // Render the single active Mutually Exclusive Lens Panel inside the Deep Card View
  function renderActiveLensPanel(ex, sess) {
    const lens = state.activeLens;
    const ld = sess.lensData;

    if (lens === 'chordTones') {
      const trRows = ex.tensionResolutionMap.map(r => `
        <tr>
          <td><b>Bar ${r.bar}</b><br><span style="color:var(--text-muted);font-size:0.72rem;">Beat ${escapeHtml(r.beat)}</span></td>
          <td class="tr-tension">${escapeHtml(r.tension)}</td>
          <td class="tr-target">${escapeHtml(r.target)}</td>
          <td>${escapeHtml(r.note)}</td>
        </tr>`).join('');
      return `
        <div class="two-col">
          <div class="section-box">
            <h3>The Harmonic Story</h3>
            <p>${escapeHtml(ex.harmonicStory)}</p>
            <div class="meta-label" style="margin-top:8px;">Target Tones</div>
            <div class="tag-row">${ex.targetTones.map(t => `<span class="tag target">${escapeHtml(t)}</span>`).join('')}</div>
            <div class="meta-label" style="margin-top:8px;">Scales / Hybrids &amp; Tension Devices</div>
            <div class="tag-row">
              ${ex.scalesUsed.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
              ${ex.tags.map(t => `<span class="tag" style="background:rgba(245,158,11,0.13);color:#fcd34d;border-color:rgba(245,158,11,0.3);">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>
          <div class="section-box">
            <h3>Tension &amp; Resolution Map</h3>
            <table class="tr-table">
              <thead><tr><th>Where</th><th>Tension</th><th>Target Tone</th><th>Why It Works</th></tr></thead>
              <tbody>${trRows}</tbody>
            </table>
          </div>
        </div>`;
    }

    if (lens === 'guideTones') {
      const rows = ld.guideBars.map(gb => `
        <tr>
          <td><b>Bar ${gb.barNum}</b></td>
          <td><b style="color:#fbbf24;">${escapeHtml(gb.chord)}</b></td>
          <td style="color:#6ee7b7;font-weight:700;">${escapeHtml(gb.thirdName)} (${gb.thirdLabel})</td>
          <td style="color:#d8b4fe;font-weight:700;">${escapeHtml(gb.sevName)} (${gb.sevLabel})</td>
          <td>${escapeHtml(gb.voiceLead)}</td>
          <td>${gb.hitCount > 0 ? `<span class="tag target">${gb.hitCount} phrase hit${gb.hitCount > 1 ? 's' : ''}</span>` : '<span style="color:var(--text-muted);font-size:0.76rem;">—</span>'}</td>
        </tr>`).join('');
      return `
        <div class="lens-panel">
          <div class="lens-panel-head">
            <h3>Lens 2 — Guide-Tone Spine (3rds &amp; b7s in Key of ${escapeHtml(sess.activeKey)})</h3>
            <button id="btnGuideAudio" class="btn btn-sm btn-toggle${state.guideSkeletonAudio ? ' active' : ''}" type="button">
              ${state.guideSkeletonAudio ? '&#9835; Auditioning Guide-Tone Skeleton Only ✓' : '&#9835; Audition Guide-Tone Skeleton Only'}
            </button>
          </div>
          <p style="margin:0 0 10px;font-size:0.82rem;color:var(--text-dim);">The fretboard above is stripped strictly to each bar's <b>3rd (Green)</b> and <b>b7 (Purple)</b>. Mute the Chords stem and audition the Guide-Tone Skeleton to hear how these two notes alone carry the entire progression.</p>
          <table class="tr-table">
            <thead><tr><th>Bar</th><th>Chord</th><th>3rd Guide</th><th>7th Guide</th><th>Voice-Leading Movement</th><th>Phrase Hits</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    }

    if (lens === 'tensionHeatmap') {
      const ts = ld.tensionStats;
      const totalBeats = (ex.momentBars[1] - ex.momentBars[0] + 1) * 4;
      const W = 760, H = 118, padL = 62, padR = 18, padT = 16, padB = 22;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const yFor = score => score === 3 ? padT + 8 : (score === 2 ? padT + plotH * 0.5 : padT + plotH - 6);
      let polyPts = [];
      let dotsSvg = '';
      ts.points.forEach(p => {
        const x = padL + (p.pos / Math.max(1, totalBeats)) * plotW;
        const y = yFor(p.score);
        polyPts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        const col = p.bucket === 'rest' ? '#10b981' : (p.bucket === 'color' ? '#f59e0b' : '#ef4444');
        dotsSvg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="${col}" stroke="#080c14" stroke-width="1.5"><title>#${p.idx}: ${escapeHtml(p.noteName)} (${escapeHtml(p.role)})</title></circle>`;
        dotsSvg += `<text x="${x.toFixed(1)}" y="${(y - 8).toFixed(1)}" text-anchor="middle" font-size="8" font-weight="700" fill="${col}">${p.idx}</text>`;
      });
      const arcSvg = `
        <svg viewBox="0 0 ${W} ${H}" class="lens-svg">
          <line x1="${padL}" y1="${yFor(3)}" x2="${W - padR}" y2="${yFor(3)}" stroke="rgba(239,68,68,0.25)" stroke-dasharray="3 3"/>
          <line x1="${padL}" y1="${yFor(2)}" x2="${W - padR}" y2="${yFor(2)}" stroke="rgba(245,158,11,0.25)" stroke-dasharray="3 3"/>
          <line x1="${padL}" y1="${yFor(1)}" x2="${W - padR}" y2="${yFor(1)}" stroke="rgba(16,185,129,0.25)" stroke-dasharray="3 3"/>
          <text x="6" y="${yFor(3) + 3}" font-size="9" font-weight="700" fill="#fca5a5">TENSION</text>
          <text x="6" y="${yFor(2) + 3}" font-size="9" font-weight="700" fill="#fcd34d">COLOR</text>
          <text x="6" y="${yFor(1) + 3}" font-size="9" font-weight="700" fill="#6ee7b7">REST</text>
          ${polyPts.length > 1 ? `<polyline points="${polyPts.join(' ')}" fill="none" stroke="#94a3b8" stroke-width="1.8" opacity="0.65"/>` : ''}
          ${dotsSvg}
          <text x="${padL}" y="${H - 5}" font-size="9" fill="#64748b">Beat timeline across Bars ${ex.momentBars[0] + 1}–${ex.momentBars[1] + 1} (Note numbers match fretboard &amp; TAB)</text>
        </svg>`;
      return `
        <div class="lens-panel">
          <div class="lens-panel-head">
            <h3>Lens 3 — Tension vs. Release Heatmap</h3>
          </div>
          <div class="ratio-bar">
            ${ts.restPct > 0 ? `<div class="ratio-seg" style="width:${ts.restPct}%;background:#10b981;color:#0b0f19;">Safe Rest ${ts.restPct}%</div>` : ''}
            ${ts.colorPct > 0 ? `<div class="ratio-seg" style="width:${ts.colorPct}%;background:#f59e0b;color:#0b0f19;">Active Color ${ts.colorPct}%</div>` : ''}
            ${ts.tensionPct > 0 ? `<div class="ratio-seg" style="width:${ts.tensionPct}%;background:#ef4444;color:#ffffff;">High Tension ${ts.tensionPct}%</div>` : ''}
          </div>
          ${arcSvg}
        </div>`;
    }

    if (lens === 'hybridSplit') {
      const hs = ld.hybridStats;
      const pivotHtml = hs.pivots.length
        ? `<ul class="pivot-list">${hs.pivots.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`
        : `<p style="font-size:0.81rem;color:var(--text-dim);margin:6px 0 0;">This phrase stays anchored cleanly within one tonal family without sharp scale-boundary crossings.</p>`;
      return `
        <div class="lens-panel">
          <div class="lens-panel-head">
            <h3>Lens 4 — Major vs. Minor Hybrid Split (Key of ${escapeHtml(sess.activeKey)})</h3>
          </div>
          <p style="margin:0 0 6px;font-size:0.82rem;color:var(--text-dim);">Fretboard colors separate <b>Gold = Major-Only (9, 3, 6/13)</b> from <b>Magenta = Minor-Only (b3, 4, b5, b7)</b> and <b>Sky Blue = Shared Pillars (R, 5)</b>.</p>
          <div class="ratio-bar">
            ${hs.majorPct > 0 ? `<div class="ratio-seg" style="width:${hs.majorPct}%;background:#fbbf24;color:#0b0f19;">Major ${hs.majorPct}%</div>` : ''}
            ${hs.sharedPct > 0 ? `<div class="ratio-seg" style="width:${hs.sharedPct}%;background:#38bdf8;color:#0b0f19;">Shared ${hs.sharedPct}%</div>` : ''}
            ${hs.minorPct > 0 ? `<div class="ratio-seg" style="width:${hs.minorPct}%;background:#ec4899;color:#ffffff;">Minor ${hs.minorPct}%</div>` : ''}
          </div>
          <div class="meta-label" style="margin-top:8px;">Detected Major ↔ Minor Crossover Points</div>
          ${pivotHtml}
        </div>`;
    }

    if (lens === 'rhythmSpace') {
      const rs = ld.rhythmStats;
      const rowH = 30;
      const W = 760, padL = 96, padR = 14, padT = 22;
      const H = padT + rs.bars.length * rowH + 14;
      const gridW = W - padL - padR;
      let svg = `<svg viewBox="0 0 ${W} ${H}" class="lens-svg">`;
      // Beat vertical gridlines
      for (let s = 0; s <= rs.slotsPerBar; s++) {
        const x = padL + (s / rs.slotsPerBar) * gridW;
        const isBeat = rs.isStraight ? (s % 2 === 0) : (s % 3 === 0);
        svg += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${H - 10}" stroke="${isBeat ? '#334155' : '#1e293b'}" stroke-width="${isBeat ? 1.4 : 0.8}"/>`;
        if (isBeat && s < rs.slotsPerBar) {
          const bNum = (rs.isStraight ? s / 2 : s / 3) + 1;
          svg += `<text x="${(x + 4).toFixed(1)}" y="14" font-size="9.5" font-weight="700" fill="#94a3b8">Beat ${bNum}</text>`;
        }
      }
      rs.bars.forEach((bObj, rIdx) => {
        const y = padT + rIdx * rowH;
        svg += `<text x="8" y="${y + 18}" font-size="10" font-weight="700" fill="#e2e8f0">Bar ${bObj.barNum} (${escapeHtml(bObj.chord)})</text>`;
        svg += `<line x1="${padL}" y1="${y + rowH}" x2="${W - padR}" y2="${y + rowH}" stroke="#1e293b"/>`;
        bObj.notes.forEach(n => {
          const x = padL + (n.beat / 4) * gridW;
          const w = Math.max(12, (Math.min(4 - n.beat, n.dur) / 4) * gridW - 2);
          const off = Math.abs(n.beat - Math.round(n.beat)) > 0.08;
          const col = off ? '#f97316' : '#38bdf8';
          svg += `<rect x="${x.toFixed(1)}" y="${y + 5}" width="${w.toFixed(1)}" height="19" rx="4" fill="${col}" opacity="0.88"/>`;
          svg += `<text x="${(x + 5).toFixed(1)}" y="${y + 18}" font-size="8.5" font-weight="800" fill="#0b0f19">#${n.idx} ${escapeHtml(n.noteName)}</text>`;
        });
      });
      svg += `</svg>`;

      return `
        <div class="lens-panel">
          <div class="lens-panel-head">
            <h3>Lens 5 — Rhythm, Anticipation &amp; Space Grid (${rs.isStraight ? 'Straight 8ths' : '12/8 / Shuffle Triplets'})</h3>
          </div>
          <div class="lens-metrics">
            <div class="lens-metric-box"><small>Space Meter (Silence)</small><b style="color:#10b981;">${rs.spacePct}%</b></div>
            <div class="lens-metric-box"><small>Note Density</small><b>${rs.avgNotesPerBar} notes/bar</b></div>
            <div class="lens-metric-box"><small>Off-Beat Syncopation</small><b style="color:#f97316;">${rs.syncopationPct}%</b></div>
            <div class="lens-metric-box"><small>On-Beat Anchors</small><b style="color:#38bdf8;">${rs.onBeatCount} hits</b></div>
          </div>
          ${svg}
        </div>`;
    }

    // Lens 6: Ear-Quiz Blind Mode
    const truthSet = new Set(ld.earTruth);
    let scoreHtml = '';
    if (state.earQuizRevealed) {
      let hits = 0, wrongs = 0;
      EAR_OPTIONS.forEach(opt => {
        const picked = !!state.earQuizPicks[opt];
        const actual = truthSet.has(opt);
        if (picked && actual) hits++;
        if (picked && !actual) wrongs++;
      });
      scoreHtml = `<div class="quiz-score">Score: Found <b>${hits} of ${truthSet.size}</b> active features${wrongs ? ` (${wrongs} extra guess${wrongs > 1 ? 'es' : ''})` : ' — Zero false alarms!'} · Green = Correct · Amber = Missed · Red = Not in phrase</div>`;
    }
    const optHtml = EAR_OPTIONS.map(opt => {
      const picked = !!state.earQuizPicks[opt];
      let cls = '';
      if (state.earQuizRevealed) {
        const actual = truthSet.has(opt);
        if (picked && actual) cls = ' correct';
        else if (!picked && actual) cls = ' missed';
        else if (picked && !actual) cls = ' wrong';
      }
      return `
        <label class="quiz-opt${cls}">
          <input type="checkbox" data-earopt="${escapeHtml(opt)}" ${picked ? 'checked' : ''} ${state.earQuizRevealed ? 'disabled' : ''}>
          <span>${escapeHtml(opt)}</span>
        </label>`;
    }).join('');

    return `
      <div class="lens-panel">
        <div class="lens-panel-head">
          <h3>Lens 6 — Ear-Quiz Blind Mode (Listen First, Then Check Your Ear)</h3>
          <div style="display:flex;gap:7px;">
            <button id="btnEarPlay" class="btn btn-sm btn-primary" type="button">&#9654; Play / Replay Phrase</button>
            <button id="btnEarReveal" class="btn btn-sm" type="button">${state.earQuizRevealed ? 'Reset Blind Quiz' : 'Check & Reveal Answer'}</button>
          </div>
        </div>
        <p style="margin:0 0 6px;font-size:0.82rem;color:var(--text-dim);">Fretboard labels and ASCII TAB are hidden while blind mode is active. Listen to the loop and check every target tone or tension device you hear:</p>
        <div class="quiz-grid">${optHtml}</div>
        ${scoreHtml}
      </div>`;
  }

  function renderDeepCard(sess) {
    const ex = getSelectedExample();
    const isPracticed = !!state.practiced[ex.id];
    const momentChords = sess.chords12.slice(ex.momentBars[0], ex.momentBars[1] + 1);
    const asciiTab = T.generateAsciiTab(sess.transposed.notes, momentChords, ex.momentBars[0]);
    const hideSpoilers = (state.activeLens === 'earQuiz' && !state.earQuizRevealed);

    const lensObj = META.lenses.find(l => l.id === state.activeLens) || META.lenses[0];
    const lensOptions = META.lenses.map(l =>
      `<option value="${l.id}"${l.id === state.activeLens ? ' selected' : ''}>${escapeHtml(l.name)}</option>`
    ).join('');

    const transposedBanner = sess.activeKey !== ex.origKey
      ? `<span class="deck-meta-pill" style="color:#38bdf8;border-color:rgba(56,189,248,0.45);">Transposed: ${escapeHtml(ex.origKey)} → ${escapeHtml(sess.activeKey)} (Shift ${sess.transposed.shift >= 0 ? '+' : ''}${sess.transposed.shift} frets)</span>`
      : '';

    const html = `
      <div class="deep-card-head">
        <div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:5px;">
            <span class="artist-badge" style="background:${sess.artistColor};">${escapeHtml(ex.artist)}</span>
            <span class="deck-meta-pill">${escapeHtml(ex.id)}</span>
            ${transposedBanner}
          </div>
          <h2>${escapeHtml(ex.song)} — <span style="color:var(--text-dim);font-weight:600;">${escapeHtml(ex.album)} (${ex.year})</span></h2>
        </div>
        <button id="btnTogglePracticed" class="btn btn-practiced${isPracticed ? ' checked' : ''}" type="button">
          ${isPracticed ? '&#10003; Practiced' : '&#9744; Mark Practiced'}
        </button>
      </div>

      <!-- STRICTLY MUTUALLY EXCLUSIVE SINGLE-SELECT ANALYTICAL LENS DROPDOWN -->
      <div class="lens-bar">
        <div class="lens-bar-left">
          <label for="selAnalyticalLens" class="lens-bar-label">Analytical Lens (Single-Select):</label>
          <select id="selAnalyticalLens" class="lens-select">${lensOptions}</select>
        </div>
        <div class="lens-desc">${escapeHtml(lensObj.desc)}</div>
      </div>

      <div class="meta-grid">
        <div class="meta-box"><div class="meta-label">Recorded Key &amp; Tuning</div><div class="meta-val">${escapeHtml(ex.origKey)} Major Blues · ${escapeHtml(ex.tuning)}</div></div>
        <div class="meta-box"><div class="meta-label">Tempo &amp; Feel</div><div class="meta-val">~${ex.bpm} BPM · ${escapeHtml(ex.feel)}</div></div>
        <div class="meta-box"><div class="meta-label">Verified Moment Timestamp</div><div class="meta-val">${escapeHtml(ex.timestamp)}</div></div>
        <div class="meta-box"><div class="meta-label">Form / Harmonic Color</div><div class="meta-val">${escapeHtml(ex.formType)}</div></div>
      </div>

      ${ex.approxTimestamp ? `<div class="approx-banner"><b>Verification Note:</b> ${escapeHtml(ex.timestampNote)} <i>(Phrase below is an original <b>Analytical Phrase Model</b> built to let you A/B the harmony, interval targets, and bend contour directly against the record.)</i></div>` : ''}

      <!-- Active Mutually Exclusive Lens Panel -->
      ${renderActiveLensPanel(ex, sess)}

      <!-- Dynamic ASCII TAB & 5-Min Practice Drill (Hidden while Ear-Quiz Blind Mode is unrevealed) -->
      ${hideSpoilers ? `
        <div class="spoiler-hidden">
          <b>ASCII TAB, Interval Readout &amp; Practice Drill Hidden (Ear-Quiz Blind Mode)</b><br>
          Use your ear first, then click <b>Check &amp; Reveal Answer</b> above to display the full transposed TAB and practice guide.
        </div>
      ` : `
        <div class="tab-readout-box">
          <div class="tab-readout-head">
            <span>Analytical Phrase Model — Dynamic TAB &amp; Interval Readout (Key of ${escapeHtml(sess.activeKey)})</span>
            <span style="color:var(--text-dim);font-weight:600;text-transform:none;">Right-Handed (e top → E bottom) · b = bend · ^ = ¼-tone curl · / = slide · ~ = vibrato</span>
          </div>
          <pre class="tab-pre">${escapeHtml(asciiTab)}</pre>
        </div>

        <div class="drill-box">
          <h3>5-Minute Guitar Practice Drill</h3>
          <div class="drill-grid">
            <div><b>Goal</b>${escapeHtml(ex.practiceDrill.goal)}</div>
            <div><b>Step-by-Step Routine</b>${escapeHtml(ex.practiceDrill.steps)}</div>
            <div><b>What to Listen For</b>${escapeHtml(ex.practiceDrill.listenFor)}</div>
            <div><b>Common Mistake to Avoid</b>${escapeHtml(ex.practiceDrill.avoid)}</div>
          </div>
        </div>
      `}
    `;

    const container = document.getElementById('deepCardView');
    container.innerHTML = html;

    // Bind Practiced toggle
    document.getElementById('btnTogglePracticed').addEventListener('click', () => {
      state.practiced[ex.id] = !state.practiced[ex.id];
      saveProgress();
      renderDeepCard(getActiveSessionData());
      renderLibrary();
    });

    // Bind Strictly Mutually Exclusive Analytical Lens Dropdown
    document.getElementById('selAnalyticalLens').addEventListener('change', e => {
      const nextLens = e.target.value;
      state.activeLens = nextLens;
      // Enforce strict mutual exclusivity: reset lens-specific sub-states on lens switch!
      if (nextLens !== 'guideTones') state.guideSkeletonAudio = false;
      if (nextLens !== 'earQuiz') {
        state.earQuizPicks = {};
        state.earQuizRevealed = false;
      }
      syncEngineAndDeck(false);
    });

    // Lens 2: Guide-Tone Skeleton Audio toggle
    const btnGuideAudio = document.getElementById('btnGuideAudio');
    if (btnGuideAudio) {
      btnGuideAudio.addEventListener('click', () => {
        state.guideSkeletonAudio = !state.guideSkeletonAudio;
        syncEngineAndDeck(false);
      });
    }

    // Lens 6: Ear-Quiz Blind Mode controls
    const btnEarPlay = document.getElementById('btnEarPlay');
    if (btnEarPlay) {
      btnEarPlay.addEventListener('click', () => {
        if (!engine.isPlaying) {
          syncEngineAndDeck(false);
          engine.start(sess.momentBars[0]);
        } else {
          engine.jumpToBar(sess.momentBars[0]);
        }
        renderStudioDeck(getActiveSessionData());
      });
    }
    const btnEarReveal = document.getElementById('btnEarReveal');
    if (btnEarReveal) {
      btnEarReveal.addEventListener('click', () => {
        if (state.earQuizRevealed) {
          state.earQuizRevealed = false;
          state.earQuizPicks = {};
        } else {
          state.earQuizRevealed = true;
        }
        syncEngineAndDeck(false);
      });
    }
    container.querySelectorAll('input[data-earopt]').forEach(cb => {
      cb.addEventListener('change', () => {
        state.earQuizPicks[cb.dataset.earopt] = cb.checked;
      });
    });
  }

  function renderDnaMatrix() {
    const order = META.artistOrder;
    const rows = [
      ['Era & Tuning', a => a.era + ' · ' + a.tuningSummary],
      ['Tension vs. Release', a => a.tensionBalance],
      ['Note Density', a => a.noteDensity],
      ['Major vs. Minor Color', a => a.majorVsMinor],
      ['Signature Fretboard Home', a => a.signatureBox],
      ['Favorite Target Tones', a => a.favoriteTargets],
      ['Signature Tension Devices', a => a.signatureDevices],
      ['Major-3rd / Avoid-Note Rule', a => a.avoidNoteTrap]
    ];

    let html = `<table class="dna-table" style="min-width:1180px;"><thead><tr><th>Dimension</th>`;
    order.forEach(id => {
      const a = META.artists[id];
      html += `<th><span class="artist-badge" style="background:${a.color};">${escapeHtml(a.name)}</span></th>`;
    });
    html += `</tr></thead><tbody>`;
    rows.forEach(([label, fn]) => {
      html += `<tr><td>${escapeHtml(label)}</td>`;
      order.forEach(id => {
        html += `<td>${escapeHtml(fn(META.artists[id]))}</td>`;
      });
      html += `</tr>`;
    });
    html += `</tbody></table>`;
    document.getElementById('dnaMatrixWrap').innerHTML = html;
  }

  function renderLibrary() {
    const f = state.filters;
    const q = f.search.trim().toLowerCase();
    const filtered = ALL_EXAMPLES.filter(ex => {
      if (f.artist !== 'all' && ex.artistId !== f.artist) return false;
      if (f.tag !== 'all' && !ex.tags.includes(f.tag)) return false;
      if (f.feel !== 'all' && ex.feel !== f.feel) return false;
      if (f.key !== 'all' && ex.origKey !== f.key) return false;
      if (q) {
        const hay = [
          ex.id, ex.artist, ex.song, ex.album, ex.origKey, ex.feel,
          ex.formType, ex.harmonicStory, ...ex.tags, ...ex.targetTones, ...ex.scalesUsed
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    document.getElementById('libCountText').textContent =
      `Showing ${filtered.length} of ${ALL_EXAMPLES.length} verified major-blues moments`;

    const grid = document.getElementById('libraryGrid');
    if (!filtered.length) {
      grid.innerHTML = `<div class="section-box" style="grid-column:1/-1;text-align:center;color:var(--text-dim);">No moments match those filters. Click Reset to view all ${ALL_EXAMPLES.length} verified major-blues examples.</div>`;
      return;
    }

    grid.innerHTML = filtered.map(ex => {
      const art = META.artists[ex.artistId];
      const isSel = ex.id === state.selectedId;
      const isDone = !!state.practiced[ex.id];
      return `
        <div class="lib-card${isSel ? ' selected' : ''}" data-id="${ex.id}">
          <div class="lib-card-top">
            <span class="artist-badge" style="background:${art.color};">${escapeHtml(ex.artist)}</span>
            <span style="font-size:0.72rem;color:var(--text-muted);font-weight:700;">
              ${isDone ? '<span class="practiced-dot">&#10003; Practiced · </span>' : ''}${escapeHtml(ex.id)} · ${escapeHtml(ex.origKey)} · ${ex.bpm} BPM
            </span>
          </div>
          <div class="lib-card-title">${escapeHtml(ex.song)}</div>
          <div class="lib-card-sub">${escapeHtml(ex.album)} (${ex.year}) · ${escapeHtml(ex.feel)}</div>
          <div class="lib-card-story">${escapeHtml(ex.harmonicStory)}</div>
          <div class="tag-row">
            ${ex.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
          </div>
        </div>`;
    }).join('');
  }

  function renderABView(sess) {
    const set = META.abSets.find(s => s.id === state.abSetId) || META.abSets[0];

    document.getElementById('abMomentTabs').innerHTML = META.abSets.map(s => `
      <button class="ab-moment-btn${s.id === state.abSetId ? ' active' : ''}" data-abset="${s.id}" type="button">
        <b>${escapeHtml(s.title)}</b>
        <span>${escapeHtml(s.feel)} · ${s.bpm} BPM · Bars ${s.momentBars[0] + 1}–${s.momentBars[1] + 1}</span>
      </button>`).join('');

    const order = META.artistOrder;
    document.getElementById('abArtistGrid').innerHTML = order.map(id => {
      const a = META.artists[id];
      const ph = set.phrases[id];
      const isAct = id === state.abArtistId;
      return `
        <div class="ab-card${isAct ? ' active' : ''}" data-abartist="${id}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="artist-badge" style="background:${a.color};">${escapeHtml(a.name)}</span>
            <span style="font-size:0.72rem;font-weight:700;color:${isAct ? 'var(--amber)' : 'var(--text-muted)'};">${isAct ? '● Active on Deck' : 'Click to A/B'}</span>
          </div>
          <h4>${escapeHtml(ph.label)}</h4>
          <p>${escapeHtml(ph.summary)}</p>
          <div class="tag-row">${ph.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
        </div>`;
    }).join('');

    const momentChords = sess.chords12.slice(set.momentBars[0], set.momentBars[1] + 1);
    document.getElementById('abTabTitle').textContent =
      `A/B Analytical Phrase Model — ${META.artists[state.abArtistId].name} (Key of ${sess.activeKey})`;
    document.getElementById('abTabPre').textContent =
      T.generateAsciiTab(sess.transposed.notes, momentChords, set.momentBars[0]);
  }

  function renderLabView(sess) {
    const variant = META.tensionLab.harmonicVariants.find(v => v.id === state.labHarmonicId) || META.tensionLab.harmonicVariants[0];
    document.getElementById('labHarmonicDesc').textContent = variant.desc;

    const appKeys = ['minorPent', 'majorPent', 'hybridMix', 'guideTones'];
    document.getElementById('labApproachGrid').innerHTML = appKeys.map(k => {
      const a = META.tensionLab.approaches[k];
      const isAct = k === state.labApproachId;
      return `
        <div class="lab-approach-card${isAct ? ' active' : ''}" data-labapp="${k}">
          <span class="artist-badge" style="background:${a.color};">${escapeHtml(a.badge)}</span>
          <h4>${escapeHtml(a.name)}</h4>
          <p>${escapeHtml(a.explanation)}</p>
        </div>`;
    }).join('');

    const chunkStart = Math.floor(state.currentBar / 4) * 4;
    const chunkNotes = sess.transposed.notes
      .filter(n => n.bar >= chunkStart && n.bar < chunkStart + 4)
      .map(n => Object.assign({}, n, { bar: n.bar - chunkStart }));
    const chunkChords = sess.chords12.slice(chunkStart, chunkStart + 4);
    document.getElementById('labTabTitle').textContent =
      `Tension Lab TAB — Bars ${chunkStart + 1}–${chunkStart + 4} (${META.tensionLab.approaches[state.labApproachId].name} in ${sess.activeKey})`;
    document.getElementById('labTabPre').textContent =
      T.generateAsciiTab(chunkNotes, chunkChords, chunkStart);
  }

  function renderRoadmap() {
    const html = META.roadmap.map(phase => `
      <div class="phase-block">
        <h3>${escapeHtml(phase.phase)}</h3>
        <div class="week-grid">
          ${phase.weeks.map(w => {
            const done = !!state.weeksDone[w.week];
            const chips = w.examples.map(id => {
              const ex = ALL_EXAMPLES.find(e => e.id === id);
              const label = ex ? (id + ': ' + ex.song) : id;
              return `<button class="jump-chip" data-jump="${id}" type="button">${escapeHtml(label)}</button>`;
            }).join('');
            return `
              <div class="week-card${done ? ' done' : ''}">
                <div class="week-top">
                  <label>
                    <input type="checkbox" data-week="${w.week}" ${done ? 'checked' : ''}>
                    Week ${w.week}: ${escapeHtml(w.title)}
                  </label>
                </div>
                <p>${escapeHtml(w.focus)}</p>
                <div class="week-daily"><b>15–20 Min Daily Routine:</b> ${escapeHtml(w.dailyPlan)}</div>
                <div class="jump-links">${chips}</div>
              </div>`;
          }).join('')}
        </div>
      </div>`).join('');

    document.getElementById('roadmapContainer').innerHTML = html;
  }

  function populateDropdowns() {
    const selKey = document.getElementById('selKey');
    selKey.innerHTML = T.KEYS.map(k => `<option value="${k}">${k} Major Blues</option>`).join('');

    const pills = [
      { id: 'all', name: 'All (80)' },
      { id: 'tbone', name: 'T-Bone (10)' },
      { id: 'bb', name: 'B.B. King (10)' },
      { id: 'freddie', name: 'Freddie King (10)' },
      { id: 'albert', name: 'Albert King (10)' },
      { id: 'clapton', name: 'Clapton (10)' },
      { id: 'hendrix', name: 'Hendrix (10)' },
      { id: 'page', name: 'Jimmy Page (10)' },
      { id: 'srv', name: 'SRV (10)' }
    ];
    document.getElementById('artistPills').innerHTML = pills.map(p =>
      `<button class="artist-pill${p.id === state.filters.artist ? ' active' : ''}" data-artist="${p.id}" type="button">${p.name}</button>`
    ).join('');

    const tags = Array.from(new Set(ALL_EXAMPLES.flatMap(e => e.tags))).sort();
    document.getElementById('filterTag').innerHTML =
      `<option value="all">All Techniques</option>` +
      tags.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');

    const feels = Array.from(new Set(ALL_EXAMPLES.map(e => e.feel))).sort();
    document.getElementById('filterFeel').innerHTML =
      `<option value="all">All Feels</option>` +
      feels.map(f => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join('');

    const keys = Array.from(new Set(ALL_EXAMPLES.map(e => e.origKey))).sort();
    document.getElementById('filterKey').innerHTML =
      `<option value="all">All Orig. Keys</option>` +
      keys.map(k => `<option value="${escapeHtml(k)}">Key of ${escapeHtml(k)}</option>`).join('');

    document.getElementById('labHarmonic').innerHTML = META.tensionLab.harmonicVariants.map(v =>
      `<option value="${v.id}"${v.id === state.labHarmonicId ? ' selected' : ''}>${escapeHtml(v.name)}</option>`
    ).join('');
  }

  function selectExample(id, scrollTop) {
    const ex = ALL_EXAMPLES.find(e => e.id === id);
    if (!ex) return;
    state.selectedId = ex.id;
    state.earQuizPicks = {};
    state.earQuizRevealed = false;
    if (!state.lockToA) state.activeKey = ex.origKey;
    const wasPlaying = engine.isPlaying;
    syncEngineAndDeck(true);
    if (wasPlaying) engine.start(state.loopMode === 'moment' ? ex.momentBars[0] : 0);
    renderLibrary();
    if (scrollTop) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.nav-tab').forEach(btn => {
      const act = btn.dataset.tab === tabName;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', act ? 'true' : 'false');
    });
    document.querySelectorAll('.tab-pane').forEach(p => {
      p.classList.toggle('active', p.id === 'tab-' + tabName);
    });

    if (tabName === 'ab' || tabName === 'lab') {
      if (!state.lockToA) state.activeKey = 'A';
      if (tabName === 'lab') {
        const app = META.tensionLab.approaches[state.labApproachId];
        if (app) {
          state.scaleOverlay = app.scaleOverlay;
          document.getElementById('selScaleOverlay').value = state.scaleOverlay;
        }
      }
    } else if (tabName === 'atlas') {
      const ex = getSelectedExample();
      if (!state.lockToA && ex) state.activeKey = ex.origKey;
    }

    if (engine.isPlaying) engine.stop();
    syncEngineAndDeck(true);
  }

  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.getElementById('btnPlay').addEventListener('click', () => {
      if (engine.isPlaying) {
        engine.stop();
      } else {
        const sess = getActiveSessionData();
        syncEngineAndDeck(false);
        engine.start(sess.loopMode === 'moment' ? sess.momentBars[0] : state.currentBar);
      }
      renderStudioDeck(getActiveSessionData());
    });

    document.addEventListener('keydown', e => {
      if (e.code === 'Space' && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        document.getElementById('btnPlay').click();
      }
    });

    document.getElementById('btnLoopMode').addEventListener('click', () => {
      state.loopMode = state.loopMode === 'moment' ? 'full12' : 'moment';
      syncEngineAndDeck(false);
    });

    document.getElementById('btnEchoMode').addEventListener('click', () => {
      state.echoMode = !state.echoMode;
      engine.setEchoMode(state.echoMode);
      if (!state.echoMode) state.echoYourTurn = false;
      renderStudioDeck(getActiveSessionData());
    });

    document.getElementById('btnCountIn').addEventListener('click', () => {
      state.countIn = !state.countIn;
      engine.countIn = state.countIn;
      renderStudioDeck(getActiveSessionData());
    });

    document.getElementById('selKey').addEventListener('change', e => {
      state.activeKey = e.target.value;
      syncEngineAndDeck(false);
    });

    document.getElementById('btnLockA').addEventListener('click', () => {
      state.lockToA = !state.lockToA;
      if (!state.lockToA && state.activeTab === 'atlas') {
        state.activeKey = getSelectedExample().origKey;
      }
      syncEngineAndDeck(false);
    });

    document.getElementById('rngTempo').addEventListener('input', e => {
      state.tempoPct = parseInt(e.target.value, 10) || 100;
      engine.tempoPct = state.tempoPct;
      renderStudioDeck(getActiveSessionData());
    });

    document.getElementById('selScaleOverlay').addEventListener('change', e => {
      state.scaleOverlay = e.target.value;
      renderStudioDeck(getActiveSessionData());
    });

    document.querySelectorAll('.mix-mute').forEach(btn => {
      btn.addEventListener('click', () => {
        const stem = btn.dataset.stem;
        const nextMute = !engine.mutes[stem];
        engine.setMix(stem, undefined, nextMute);
        btn.classList.toggle('muted', nextMute);
      });
    });
    document.querySelectorAll('.mix-ch input[type="range"]').forEach(rng => {
      rng.addEventListener('input', () => {
        const stem = rng.dataset.stem;
        engine.setMix(stem, parseInt(rng.value, 10) / 100, undefined);
      });
    });

    document.getElementById('chordStrip').addEventListener('click', e => {
      const cell = e.target.closest('.bar-cell');
      if (!cell) return;
      const barIdx = parseInt(cell.dataset.bar, 10);
      if (isNaN(barIdx)) return;
      const curSess = getActiveSessionData();
      if (state.activeTab !== 'lab' && state.loopMode === 'moment' &&
          (barIdx < curSess.momentBars[0] || barIdx > curSess.momentBars[1])) {
        state.loopMode = 'full12';
        engine.loopMode = 'full12';
      }
      state.currentBar = barIdx;
      state.currentBeat = 0;
      engine.jumpToBar(barIdx);
      const sess = getActiveSessionData();
      renderStudioDeck(sess);
      if (state.activeTab === 'lab') renderLabView(sess);
    });

    document.getElementById('searchInput').addEventListener('input', e => {
      state.filters.search = e.target.value;
      renderLibrary();
    });
    document.getElementById('artistPills').addEventListener('click', e => {
      const btn = e.target.closest('.artist-pill');
      if (!btn) return;
      state.filters.artist = btn.dataset.artist;
      document.querySelectorAll('.artist-pill').forEach(b => b.classList.toggle('active', b === btn));
      renderLibrary();
    });
    document.getElementById('filterTag').addEventListener('change', e => { state.filters.tag = e.target.value; renderLibrary(); });
    document.getElementById('filterFeel').addEventListener('change', e => { state.filters.feel = e.target.value; renderLibrary(); });
    document.getElementById('filterKey').addEventListener('change', e => { state.filters.key = e.target.value; renderLibrary(); });
    document.getElementById('btnResetFilters').addEventListener('click', () => {
      state.filters = { search: '', artist: 'all', tag: 'all', feel: 'all', key: 'all' };
      document.getElementById('searchInput').value = '';
      document.getElementById('filterTag').value = 'all';
      document.getElementById('filterFeel').value = 'all';
      document.getElementById('filterKey').value = 'all';
      document.querySelectorAll('.artist-pill').forEach(b => b.classList.toggle('active', b.dataset.artist === 'all'));
      renderLibrary();
    });

    document.getElementById('libraryGrid').addEventListener('click', e => {
      const card = e.target.closest('.lib-card');
      if (!card) return;
      selectExample(card.dataset.id, true);
    });

    document.getElementById('abMomentTabs').addEventListener('click', e => {
      const btn = e.target.closest('.ab-moment-btn');
      if (!btn) return;
      state.abSetId = btn.dataset.abset;
      const wasPlaying = engine.isPlaying;
      syncEngineAndDeck(true);
      if (wasPlaying) engine.start(getActiveSessionData().momentBars[0]);
    });
    document.getElementById('abArtistGrid').addEventListener('click', e => {
      const card = e.target.closest('.ab-card');
      if (!card) return;
      state.abArtistId = card.dataset.abartist;
      syncEngineAndDeck(false);
    });

    document.getElementById('labFeel').addEventListener('change', e => {
      state.labFeel = e.target.value;
      syncEngineAndDeck(false);
    });
    document.getElementById('labHarmonic').addEventListener('change', e => {
      state.labHarmonicId = e.target.value;
      syncEngineAndDeck(false);
    });
    document.getElementById('labApproachGrid').addEventListener('click', e => {
      const card = e.target.closest('.lab-approach-card');
      if (!card) return;
      state.labApproachId = card.dataset.labapp;
      const app = META.tensionLab.approaches[state.labApproachId];
      if (app) {
        state.scaleOverlay = app.scaleOverlay;
        document.getElementById('selScaleOverlay').value = state.scaleOverlay;
      }
      syncEngineAndDeck(false);
    });

    document.getElementById('roadmapContainer').addEventListener('change', e => {
      const cb = e.target.closest('input[data-week]');
      if (!cb) return;
      state.weeksDone[cb.dataset.week] = cb.checked;
      saveProgress();
      renderRoadmap();
    });
    document.getElementById('roadmapContainer').addEventListener('click', e => {
      const chip = e.target.closest('.jump-chip');
      if (!chip) return;
      const id = chip.dataset.jump;
      switchTab('atlas');
      selectExample(id, true);
    });

    engine.onUpdate = payload => {
      const prevBar = state.currentBar;
      state.currentBar = payload.bar;
      state.currentBeat = payload.beat;
      state.activeNoteIdx = payload.activeNoteIdx;
      state.echoYourTurn = !!payload.echoYourTurn;
      const sess = getActiveSessionData();
      renderStudioDeck(sess);
      if (state.activeTab === 'lab' && Math.floor(prevBar / 4) !== Math.floor(state.currentBar / 4)) {
        renderLabView(sess);
      }
    };
  }

  window.__ATLAS_DEBUG__ = {
    ALL_EXAMPLES,
    META,
    Theory: T,
    state,
    engine,
    switchTab,
    selectExample,
    setLens: (lensId) => {
      const sel = document.getElementById('selAnalyticalLens');
      if (sel) {
        sel.value = lensId;
        sel.dispatchEvent(new Event('change'));
      }
    }
  };

  function init() {
    loadProgress();
    populateDropdowns();
    renderDnaMatrix();
    renderLibrary();
    renderRoadmap();
    updateTopStats();
    bindEvents();
    syncEngineAndDeck(true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
