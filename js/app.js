(function () {
  "use strict";

  const GCT = (window.GCT = window.GCT || {});
  const Theory = GCT.Theory;
  const Licks = GCT.Licks;
  const SVG_NS = "http://www.w3.org/2000/svg";

  const TAB_ROLE_COLORS = {
    R: { fill: "#f59e0b", text: "#140d00" },
    "3": { fill: "#10b981", text: "#042117" },
    b3: { fill: "#10b981", text: "#042117" },
    b7: { fill: "#38bdf8", text: "#041b29" },
    "7": { fill: "#38bdf8", text: "#041b29" },
    bb7: { fill: "#38bdf8", text: "#041b29" },
    "5": { fill: "#a78bfa", text: "#180f2e" },
    b5: { fill: "#a78bfa", text: "#180f2e" },
    "9": { fill: "#e879f9", text: "#230728" },
    "13": { fill: "#e879f9", text: "#230728" },
    "#9": { fill: "#e879f9", text: "#230728" },
    b9: { fill: "#e879f9", text: "#230728" },
    added: { fill: "#f472b6", text: "#260516" },
    other: { fill: "#cbd5e1", text: "#0f172a" },
    pass: { fill: "#f1f5f9", text: "#0f172a" },
  };

  const state = {
    mode: "jam", // "jam" | "drill" | "lick" | "scales"
    keyName: "A",
    styleId: "classic",
    feel: "shuffle",
    bpm: 92,
    countIn: false,
    isCountInBeat: false,
    focus: "blues", // "blues" | "all" | "guide"
    lastNonGuideFocus: "blues",
    stringFilter: "all", // "all" | "dgb" | "dgbe" | "gbe"
    hideFilteredStrings: true, // checked by default per user preference
    labelMode: "interval", // "interval" | "note"
    showPentatonic: true,
    showExtensions: false,
    lookaheadMode: "off", // "off" | "beat3" | "beat4"
    hideFretboard: false,
    clampMin: 4,
    clampMax: 8,

    // On-demand Focus Prompt bar (hidden by default)
    focusPromptOpen: false,
    focusPromptIndex: 0,

    progression: [],
    currentBarIndex: 0,
    currentBeatIndex: -1,
    nextBarIndex: 1,
    loopStart: 0,
    loopEnd: 11,
    hasCustomLoop: false,
    loopPickStage: "idle", // "idle" | "start" | "end"
    loopPickStartIdx: -1,
    mobileControlsCollapsed: false,
    desktopFocusView: false,

    // Tab 2: Overhauled Drills state (5 focused drills; defaults to Chord-Tone Ear Quiz)
    activeDrill: "chordtone", // "onenote" | "shapes" | "findear" | "earquiz" | "chordtone"
    drillRunning: false,
    // 2.1 One Note
    onOrder: "circle4", // "circle4" | "random" | "single"
    onPool: "naturals", // "naturals" | "all12"
    onSingle: "E",
    onStrSet: "all6", // "all6" | "dgb"
    onDir: "updown", // "up" | "updown" (default Up & Back)
    onGuide: "show", // "show" | "flash" | "hidden"
    onSpeedSec: 5, // 7 (Very Slow) | 5 (Slow) | 3 (Medium) | 1.5 (Fast) | 1 (Very Fast)
    onMode: "auto", // "auto" | "manual"
    onPauseSec: 10, // 0 | 0.75 | 1.5 | 3 | 5 | 10 | 15 | 20
    onRefNote: true,
    onRunning: false,
    onFinishedManualPass: false,
    onEpoch: 0,
    onDeck: [],
    onDeckIdx: 0,
    onSeqPos: -1,
    onPauseRemaining: 0,
    onVisualNote: null,
    onVisualNextNote: null,
    onVisualStrIdx: -1,
    onVisualPauseSec: 0,
    // 2.2 Interval Shapes
    shPool: "blues", // "blues" | "all"
    shStr: "ea", // "ea" | "eadg"
    shMode: "auto", // "auto" | "manual"
    shSec: 10, // 30 | 20 | 15 | 10 | 7 | 4
    shRunning: false,
    shTimerId: null,
    shEndMs: 0,
    shPhase: "idle",
    shCur: null,
    // 2.3 Find by Ear
    fePool: "all12", // "naturals" | "all12" (default All 12)
    feMode: "auto", // "auto" | "manual"
    feSec: 10, // 20 | 15 | 10 | 5
    feAutoRepeat: true,
    feStringHint: true,
    feHintBias: "dgb", // "dgb" | "random"
    feRunning: false,
    feTimerId: null,
    feRepeatTimerId: null,
    feEndMs: 0,
    fePhase: "idle",
    feCur: null,
    // 2.4 Interval Ear Quiz
    eqLevel: "lv1",
    eqRootChoice: "A", // "A".."Ab" or "random"
    eqPlay: "melodic", // "harmonic" | "melodic" | "both"
    eqDir: "up", // "up" | "down" | "mixed"
    eqSpan: "1oct", // "1oct" | "plus1" | "mixed"
    eqResolve: true,
    eqScoreOk: 0,
    eqScoreTot: 0,
    eqCur: null,
    eqAnswered: false,
    eqPickedSemi: null,
    eqCompareSemi: null,
    // 2.5 Chord-Tone Ear Quiz (degree heard over I7 / i7 harmony)
    ctChordType: "dom7", // "dom7" | "min7"
    ctPool: "blues", // "core" | "blues"
    ctKeyChoice: "A", // "A".."Ab" or "random"
    ctResolve: true,
    ctScoreOk: 0,
    ctScoreTot: 0,
    ctCur: null,
    ctAnswered: false,
    ctPickedSemi: null,
    ctCompareSemi: null,

    // Tab 3: Blues Phrasing & Turnarounds state
    lickKey: "A",
    lickCategory: "turnarounds",
    lickId: "turn_chromatic_pedal",
    lickData: null,
    lickAudioMode: "both", // "lick" | "both" | "echo" | "band"
    lickEchoPhase: null, // null | "call" | "response"
    lickTone: "amp", // "amp" | "clean" | "rhodes"
    lickVolume: 1.0, // 0.0 .. 1.5
    lickFeel: "shuffle",
    lickSpeedRatio: 1,
    lickBpm: 90,
    lickLoop: true,
    lickCountIn: false,
    lickActiveEventIdx: -1,
    lickCurrentBar: 0,
    lickCurrentBeat: -1,
    lickIsCountIn: false,
    lickEventXs: [],

    // Tab 4: Scales & Arpeggios state
    scalesSubmode: "scales", // "scales" | "arps"
    scalesKey: "A",
    scalesId: "minor_pent",
    arpsId: "dom7_blues",
    scalesBox: 1, // 0 = Full, 1..5 = Box 1..5
    scalesLabel: "interval", // "interval" | "note"
    scalesHideOutside: true,
    scalesShowPrev: false,
    scalesShowNext: false,
    scalesHighlightAdded: true,
    arpStringSet: "all", // "all" | "gbe" | "dgb" | "adg" | "ead"
    arpGhostScale: false,
    scalesBacking: "vamp", // "vamp" | "drone"
    scalesFeel: "shuffle",
    scalesBpm: 92,
    scalesSweepKey: null,
    scalesSweepTimers: [],
    scalesVisibleNotes: [],
    scalesCachedPayload: null,

    // Opt-in 4-string Bass Fretboard state (OFF by default)
    showBass: false,
    bassPosMode: "box", // "box" | "open"
    bassActiveStepIndex: -1,
    bassLiveBarObj: null,
    bassLiveNextBarObj: null,
    bassLiveFeel: null,
  };

  const audio = new GCT.Audio();
  let fretboard = null;
  let bassFretboard = null;
  let wakeLockSentinel = null;
  const phoneLandscapeMq =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(max-height: 540px) and (pointer: coarse)")
      : null;

  const $ = (id) => document.getElementById(id);

  // ===== SCREEN WAKE LOCK (keeps mobile/tablet screen awake while playing) =====
  async function requestWakeLock() {
    if (!("wakeLock" in navigator) || !navigator.wakeLock) return;
    if (document.visibilityState !== "visible") return;
    if (wakeLockSentinel) return;
    try {
      wakeLockSentinel = await navigator.wakeLock.request("screen");
      wakeLockSentinel.addEventListener("release", () => {
        wakeLockSentinel = null;
      });
    } catch (_) {
      wakeLockSentinel = null;
    }
  }

  function releaseWakeLock() {
    if (!wakeLockSentinel) return;
    const sentinel = wakeLockSentinel;
    wakeLockSentinel = null;
    try {
      sentinel.release().catch(() => {});
    } catch (_) {
      // Ignore release errors
    }
  }

  // ===== AUTO-CENTER FRETBOARD ON NARROW TOUCH SCREENS (NO-OP ON DESKTOP) =====
  function scrollFretboardToClamp(instant) {
    const wrap = $("fretboardWrap");
    if (!wrap) return;
    const maxScroll = wrap.scrollWidth - wrap.clientWidth;
    if (maxScroll <= 2) return;

    const totalFrets = Theory.MAX_FRET;
    const fretXs = [64];
    let rawSum = 0;
    const weights = [];
    for (let f = 1; f <= totalFrets; f++) {
      const w = Math.pow(0.968, f - 1);
      weights.push(w);
      rawSum += w;
    }
    const usableW = 1220 - 64 - 24;
    let acc = 64;
    for (let f = 1; f <= totalFrets; f++) {
      acc += (weights[f - 1] / rawSum) * usableW;
      fretXs.push(acc);
    }

    const minF = Math.max(0, Math.min(totalFrets, state.clampMin));
    const maxF = Math.max(minF, Math.min(totalFrets, state.clampMax));
    const leftX = minF === 0 ? 32 : (fretXs[minF - 1] + fretXs[minF]) / 2;
    const rightX = maxF === 0 ? 32 : (fretXs[maxF - 1] + fretXs[maxF]) / 2;
    const centerFrac = (leftX + rightX) / 2 / 1220;

    const targetScroll = Math.max(
      0,
      Math.min(maxScroll, centerFrac * wrap.scrollWidth - wrap.clientWidth / 2)
    );
    if (!instant && typeof wrap.scrollTo === "function") {
      wrap.scrollTo({ left: targetScroll, behavior: "smooth" });
    } else {
      wrap.scrollLeft = targetScroll;
    }
  }

  function syncMobileControlsBar() {
    const bar = $("mobileControlsBar");
    const toggleBtn = $("mobileControlsToggle");
    const quickPlay = $("mobileQuickPlayBtn");
    if (!bar || !toggleBtn || !quickPlay) return;

    bar.classList.remove("hidden");

    const collapsed = Boolean(state.mobileControlsCollapsed);
    $("jamControls").classList.toggle("mobile-collapsed", collapsed);
    $("drillControls").classList.toggle("mobile-collapsed", collapsed);
    $("licksControls").classList.toggle("mobile-collapsed", collapsed);
    $("scalesControls").classList.toggle("mobile-collapsed", collapsed);

    const lbl = state.mode === "drill" ? "Settings" : "Controls";
    toggleBtn.textContent = collapsed ? `${lbl} ▾` : `${lbl} ▴`;
    toggleBtn.setAttribute("aria-expanded", String(!collapsed));

    const canQuickPlay = state.mode === "jam" || state.mode === "lick" || state.mode === "scales";
    const isPlayingNow = audio.isPlaying;
    quickPlay.classList.toggle("hidden", !collapsed || !canQuickPlay);
    quickPlay.textContent = isPlayingNow ? "■ Stop" : "▶ Play";
    quickPlay.classList.toggle("playing", isPlayingNow);

    syncDesktopFocusUi();
  }

  function syncDesktopFocusUi() {
    const active = Boolean(state.desktopFocusView);
    document.body.classList.toggle("desktop-focus-active", active);
    const fBtn = $("focusViewBtn");
    const qPlay = $("desktopQuickPlayBtn");
    if (fBtn) {
      fBtn.classList.toggle("active", active);
      fBtn.setAttribute("aria-pressed", String(active));
      fBtn.textContent = active ? "Controls ▾ (F)" : "Focus (F)";
    }
    if (qPlay) {
      const canQuickPlay = state.mode === "jam" || state.mode === "lick" || state.mode === "scales";
      const isPlayingNow = audio.isPlaying && audio.playbackKind !== "metronome";
      qPlay.classList.toggle("hidden", !active || !canQuickPlay);
      qPlay.textContent = isPlayingNow ? "■ Stop" : "▶ Play";
      qPlay.classList.toggle("playing", isPlayingNow);
    }
  }

  function toggleDesktopFocusView() {
    state.desktopFocusView = !state.desktopFocusView;
    syncDesktopFocusUi();
  }

  function applyAutoCollapseForViewport() {
    if (!phoneLandscapeMq) return;
    state.mobileControlsCollapsed = Boolean(phoneLandscapeMq.matches);
    syncMobileControlsBar();
  }

  function svgEl(tag, attrs, textContent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    if (textContent !== undefined) node.textContent = String(textContent);
    return node;
  }

  function setSegmentedActive(containerId, attrName, value) {
    const el = $(containerId);
    if (!el) return;
    el.querySelectorAll(".seg-btn").forEach((btn) => {
      const match = String(btn.dataset[attrName]) === String(value);
      btn.classList.toggle("active", match);
    });
  }

  function isLookaheadBeatNow() {
    if (state.lookaheadMode === "off" || state.currentBeatIndex < 0 || state.isCountInBeat) {
      return false;
    }
    if (state.lookaheadMode === "beat3") return state.currentBeatIndex >= 2;
    if (state.lookaheadMode === "beat4") return state.currentBeatIndex === 3;
    return false;
  }

  function syncClampControls() {
    $("minFretSelect").value = String(state.clampMin);
    $("maxFretSelect").value = String(state.clampMax);

    $("clampPresets")
      .querySelectorAll(".seg-btn")
      .forEach((btn) => {
        const mn = Number(btn.dataset.min);
        const mx = Number(btn.dataset.max);
        btn.classList.toggle("active", mn === state.clampMin && mx === state.clampMax);
      });
  }

  function syncHideOthersToggle() {
    const isAll = state.stringFilter === "all";
    $("chkHideOthers").disabled = isAll;
    $("hideOthersChip").classList.toggle("chip-disabled", isAll);
  }

  function styleSupportsExtensions(style) {
    return Boolean(style && (!style.isMinor || style.hasExtensions));
  }

  function isExtensionsActiveNow() {
    const style = Theory.BLUES_STYLES[state.styleId] || Theory.BLUES_STYLES.classic;
    return Boolean(styleSupportsExtensions(style) && state.focus !== "guide" && state.showExtensions);
  }

  function syncExtensionToggle() {
    const style = Theory.BLUES_STYLES[state.styleId] || Theory.BLUES_STYLES.classic;
    const canExt = styleSupportsExtensions(style) && state.focus !== "guide";
    const chk = $("chkExtensions");
    const chip = $("extChip");
    chk.disabled = !canExt;
    chip.classList.toggle("chip-disabled", !canExt);
    syncLegend();
  }

  function renderShortcutsPopover() {
    const pop = $("shortcutsPop");
    if (!pop) return;
    let title = "12-Bar Jam Shortcuts";
    let rows = [];
    if (state.mode === "jam") {
      title = "12-Bar Jam Shortcuts";
      rows = [
        ["Play / Stop Band", "Space"],
        ["Hear Current Chord (4s)", "C"],
        ["Guide Tones Only", "G"],
        ["Hide / Reveal Neck", "H"],
        ["Focus View (Collapse Controls)", "F"],
        ["Reset to Bar 1", "R"],
        ["Loop Bar Range", "Shift + Click"],
        ["Click Fret (PC)", "Hear Note"],
        ["Toggle This Card", "?"],
      ];
    } else if (state.mode === "drill") {
      if (state.activeDrill === "onenote") {
        title = "One Note Shortcuts";
        rows = [
          ["Start / Stop (or Repeat)", "Space"],
          ["Next Note", "N / Enter"],
          ["Focus View (Collapse Controls)", "F"],
          ["Click Fret (PC)", "Hear Pitch"],
          ["Toggle This Card", "?"],
        ];
      } else if (state.activeDrill === "shapes" || state.activeDrill === "findear") {
        const isManual =
          state.activeDrill === "shapes" ? state.shMode === "manual" : state.feMode === "manual";
        title = state.activeDrill === "shapes" ? "Interval Shapes Shortcuts" : "Find by Ear Shortcuts";
        rows = [
          [isManual ? "Replay Pitch" : "Start / Stop", "Space"],
          ["Reveal Answer", "R"],
          ["Next Prompt", "N / Enter"],
          ["Focus View (Collapse Controls)", "F"],
          ["Click Fret (PC)", "Hear Pitch"],
          ["Toggle This Card", "?"],
        ];
      } else {
        title = state.activeDrill === "chordtone" ? "Chord-Tone Quiz Shortcuts" : "Interval Ear Quiz Shortcuts";
        rows = [
          ["Play / Replay Audio", "Space"],
          ["Pick Answer Button", "1 – 9"],
          ["Next Question", "N / Enter"],
          ["Focus View (Collapse Controls)", "F"],
          ["Click Fret (PC)", "Hear Pitch"],
          ["Toggle This Card", "?"],
        ];
      }
    } else if (state.mode === "lick") {
      title = "Blues Phrasing Shortcuts";
      rows = [
        ["Play / Stop Lick", "Space"],
        ["Step Previous / Next Note", "← / →"],
        ["Previous / Next Lick", "[ / ]"],
        ["Cycle Audio Mode (incl. Echo)", "M"],
        ["Focus View (Collapse Controls)", "F"],
        ["Click Fret / TAB Note", "Hear Note"],
        ["Toggle This Card", "?"],
      ];
    } else {
      title = "Scales & Arpeggios Shortcuts";
      rows = [
        ["Play / Stop Backing", "Space"],
        ["Full Neck", "0"],
        ["Jump to Box 1 – 5", "1 – 5"],
        ["Focus View (Collapse Controls)", "F"],
        ["Click Fret (PC)", "Hear Note"],
        ["Toggle This Card", "?"],
      ];
    }
    pop.innerHTML =
      `<div class="sc-title">${title}</div>` +
      rows.map(([k, v]) => `<div class="sc-row"><span>${k}</span><kbd>${v}</kbd></div>`).join("");
  }

  function syncLegend() {
    const isJam = state.mode === "jam";
    const isDrill = state.mode === "drill";
    const isLick = state.mode === "lick";
    const isScales = state.mode === "scales";
    const style = Theory.BLUES_STYLES[state.styleId] || Theory.BLUES_STYLES.classic;
    const extActive = Boolean(isJam && isExtensionsActiveNow());
    const hasAlteredInStyle = Boolean(
      style && style.bars && style.bars.some((r) => r.includes("#9") || r.includes("b9"))
    );

    $("legRoot").classList.toggle("hidden", false);
    $("legSeven").classList.toggle("hidden", isDrill);
    $("legFive").classList.toggle("hidden", isDrill);
    $("legThree").classList.toggle("hidden", isDrill);
    $("legFlavor3").classList.toggle("hidden", !isJam || state.focus !== "blues");
    $("legExt").classList.toggle("hidden", !extActive);
    $("legExtAlt").classList.toggle("hidden", !(extActive && hasAlteredInStyle));
    $("legPent").classList.toggle("hidden", !isJam);
    $("legNext").classList.toggle("hidden", !isJam);
    $("legNext").classList.toggle("leg-dim", state.lookaheadMode === "off");

    // Tab 2 Drill legend items
    $("legDrillTarget").classList.toggle("hidden", !isDrill);
    $("legDrillActive").classList.toggle("hidden", !isDrill);

    // Tab 4 Scales & Arpeggios legend items
    if (isScales) {
      const isArp = state.scalesSubmode === "arps";
      const item = isArp ? Theory.ARPEGGIOS[state.arpsId] : Theory.SCALES[state.scalesId];
      const hasAdded = Boolean(item && item.added && item.added.length > 0);
      const showAdded = isArp ? hasAdded : (hasAdded && state.scalesHighlightAdded);
      $("legScaleAdded").classList.toggle("hidden", !showAdded);
      $("legScaleAddedText").textContent = isArp ? "9th / Altered / Sus4" : "Added Color / Blue Note";
      $("legScaleOther").classList.toggle("hidden", isArp);
      $("legGhostPent").classList.toggle("hidden", !(isArp && state.arpGhostScale));
    } else {
      $("legScaleAdded").classList.add("hidden");
      $("legScaleOther").classList.add("hidden");
      $("legGhostPent").classList.add("hidden");
    }

    // Silence unused-var lint mental check: isLick uses standard R/b7/5/3
    void isLick;
    renderShortcutsPopover();
  }

  // ===== FOCUS PROMPTS (ON-DEMAND) =====
  function getRelevantPrompts() {
    const style = Theory.BLUES_STYLES[state.styleId] || Theory.BLUES_STYLES.classic;
    const modeTag = style.isMinor ? "minor" : "major";
    return Theory.FOCUS_PROMPTS.filter((p) => p.mode === "both" || p.mode === modeTag);
  }

  function renderFocusPrompt() {
    const bar = $("focusPromptBar");
    const toggleBtn = $("focusPromptToggleBtn");
    bar.classList.toggle("hidden", !state.focusPromptOpen);
    toggleBtn.classList.toggle("active", state.focusPromptOpen);
    if (!state.focusPromptOpen) return;

    const pool = getRelevantPrompts();
    if (pool.length === 0) return;
    const idx = ((state.focusPromptIndex % pool.length) + pool.length) % pool.length;
    const item = pool[idx];
    $("focusPromptTag").textContent = item.tag;
    $("focusPromptText").textContent = item.text;
  }

  function rebuildProgression() {
    state.progression = Theory.getProgression(state.keyName, state.styleId);
    audio.setProgression(state.progression);
    syncExtensionToggle();
    renderBarGrid();
    updateStatusStrip();
    renderFretboard();
    renderBassView();
    if (state.focusPromptOpen) renderFocusPrompt();
  }

  function syncLoopRangeUi() {
    const btn = $("loopRangeBtn");
    if (btn) {
      if (state.loopPickStage === "start") {
        btn.textContent = "Pick Start Bar…";
        btn.classList.add("active");
      } else if (state.loopPickStage === "end") {
        btn.textContent = "Pick End Bar…";
        btn.classList.add("active");
      } else {
        btn.textContent = "Loop Range";
        btn.classList.remove("active");
      }
    }
    $("clearLoopBtn").classList.toggle("hidden", !state.hasCustomLoop);
  }

  function cancelLoopRangePick() {
    if (state.loopPickStage === "idle" && state.loopPickStartIdx === -1) return;
    state.loopPickStage = "idle";
    state.loopPickStartIdx = -1;
    syncLoopRangeUi();
    syncBarGridClasses();
  }

  function applyBarLoopRange(idxA, idxB) {
    const a = Math.min(idxA, idxB);
    const z = Math.max(idxA, idxB);
    state.loopStart = a;
    state.loopEnd = z;
    state.hasCustomLoop = !(a === 0 && z === 11);
    state.loopPickStage = "idle";
    state.loopPickStartIdx = -1;
    audio.setLoopRange(state.loopStart, state.loopEnd);
    state.currentBarIndex = a;
    state.nextBarIndex = a >= z ? a : a + 1;
    syncLoopRangeUi();
    syncBarGridClasses();
    updateStatusStrip();
    renderFretboard();
    renderBassView();
  }

  function syncBarGridClasses() {
    const cells = $("barGrid").querySelectorAll(".bar-cell");
    cells.forEach((cell, idx) => {
      cell.classList.toggle(
        "in-loop",
        Boolean(state.hasCustomLoop && idx >= state.loopStart && idx <= state.loopEnd)
      );
      cell.classList.toggle(
        "loop-pick-start",
        Boolean(state.loopPickStage === "end" && idx === state.loopPickStartIdx)
      );
      cell.classList.toggle("current", idx === state.currentBarIndex);
    });
  }

  function renderBarGrid() {
    const grid = $("barGrid");
    grid.innerHTML = "";

    state.progression.forEach((b, idx) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "bar-cell";
      if (state.hasCustomLoop && idx >= state.loopStart && idx <= state.loopEnd) {
        cell.classList.add("in-loop");
      }
      if (state.loopPickStage === "end" && idx === state.loopPickStartIdx) {
        cell.classList.add("loop-pick-start");
      }
      if (idx === state.currentBarIndex) {
        cell.classList.add("current");
      }

      cell.innerHTML = `
        <span class="bar-num">Bar ${b.bar}</span>
        <span class="bar-chord">${b.chordName}</span>
        <span class="bar-roman">${b.roman}</span>
      `;

      cell.addEventListener("click", (ev) => {
        if (ev.shiftKey) {
          applyBarLoopRange(state.currentBarIndex, idx);
          return;
        }
        if (state.loopPickStage === "start") {
          state.loopPickStartIdx = idx;
          state.loopPickStage = "end";
          syncLoopRangeUi();
          syncBarGridClasses();
          return;
        }
        if (state.loopPickStage === "end") {
          applyBarLoopRange(state.loopPickStartIdx, idx);
          return;
        }

        if (state.hasCustomLoop && (idx < state.loopStart || idx > state.loopEnd)) {
          clearBarLoop();
        }
        state.currentBarIndex = idx;
        state.nextBarIndex = idx >= state.loopEnd ? state.loopStart : idx + 1;
        audio.jumpToBar(idx);
        if (!audio.isPlaying) {
          state.currentBeatIndex = -1;
          state.isCountInBeat = false;
        }
        syncBarGridClasses();
        updateStatusStrip();
        renderFretboard();
        renderBassView();
      });

      grid.appendChild(cell);
    });
  }

  function clearBarLoop() {
    state.loopStart = 0;
    state.loopEnd = 11;
    state.hasCustomLoop = false;
    state.loopPickStage = "idle";
    state.loopPickStartIdx = -1;
    audio.setLoopRange(0, 11);
    syncLoopRangeUi();
    syncBarGridClasses();
    updateStatusStrip();
  }

  function updateStatusStrip() {
    const curr = state.progression[state.currentBarIndex];
    const next = state.progression[state.nextBarIndex];
    if (!curr) return;

    $("currentChordBadge").textContent = curr.chordName;
    $("currentRoman").textContent = curr.roman;

    const extActiveNow = isExtensionsActiveNow();
    const coreText = curr.chord.tones.map((t) => `${t.role}: ${t.note}`).join(" · ");
    const visualExts = extActiveNow ? Theory.getVisualExtensions(curr.chord) : [];
    const extText =
      visualExts.length > 0
        ? " · " + visualExts.map((e) => `${e.role}: ${e.note}`).join(" · ")
        : "";
    $("currentToneSummary").textContent = coreText + extText;

    if (next) {
      $("nextChordBadge").textContent =
        next.chordName === curr.chordName ? `${next.chordName} (same)` : next.chordName;
      const hintText = Theory.getVoiceLeadingHint(curr, next, state.focus, extActiveNow);
      const hintEl = $("voiceLeadHint");
      hintEl.textContent = hintText;
      hintEl.title = hintText;
    }

    $("countInTag").classList.toggle("hidden", !state.isCountInBeat);

    const chordChangesNext = Boolean(next && next.chordName !== curr.chordName);
    const lookaheadNow = isLookaheadBeatNow() && chordChangesNext;
    $("beatDots")
      .querySelectorAll(".beat-dot")
      .forEach((dot) => {
        const bIdx = Number(dot.dataset.beat);
        dot.classList.remove("active", "lookahead-beat", "countin-beat");
        if (bIdx === state.currentBeatIndex) {
          if (state.isCountInBeat) {
            dot.classList.add("countin-beat");
          } else if (lookaheadNow) {
            dot.classList.add("lookahead-beat");
          } else {
            dot.classList.add("active");
          }
        }
      });
  }

  function renderFretboard() {
    const curr = state.progression[state.currentBarIndex];
    const next = state.progression[state.nextBarIndex];

    const activeKey =
      state.mode === "jam"
        ? state.keyName
        : state.mode === "scales"
          ? state.scalesKey
          : state.mode === "lick"
            ? state.lickKey
            : state.keyName;

    fretboard.setMaxFret(state.mode === "drill" ? 12 : Theory.MAX_FRET);
    const drillRender = state.mode === "drill" ? buildDrillFretboardPayload() : null;
    const scalesRender =
      state.mode === "scales" ? (state.scalesCachedPayload || buildScalesFretboardPayload()) : null;
    state.scalesCachedPayload = null;
    fretboard.render({
      mode: state.mode,
      keyName: activeKey,
      barObj: curr || null,
      nextBarObj: next || null,
      focus: state.focus,
      stringFilter: state.stringFilter,
      hideFilteredStrings: state.hideFilteredStrings,
      labelMode: state.labelMode,
      showPentatonic: state.showPentatonic,
      showExtensions: isExtensionsActiveNow(),
      lookaheadActive: isLookaheadBeatNow(),
      clampMin: state.clampMin,
      clampMax: state.clampMax,
      drillRender,
      lickData: state.lickData,
      lickActiveEventIdx: state.lickActiveEventIdx,
      scalesRender,
    });
  }

  function auditionCurrentChord() {
    if (state.mode !== "jam") return;
    const curr = state.progression[state.currentBarIndex];
    if (curr && curr.chord) {
      audio.playChordAudition(curr.chord);
    }
  }

  function togglePlay() {
    if (state.mode !== "jam") return;
    if (audio.isPlaying) {
      audio.stop();
      releaseWakeLock();
      state.currentBeatIndex = -1;
      state.isCountInBeat = false;
      state.bassActiveStepIndex = -1;
      state.bassLiveBarObj = null;
      state.bassLiveNextBarObj = null;
      $("playBtn").textContent = "▶ Play";
      $("playBtn").classList.remove("playing");
      syncMobileControlsBar();
      updateStatusStrip();
      renderFretboard();
      renderBassView();
    } else {
      audio.bpm = state.bpm;
      audio.feel = state.feel;
      audio.countInEnabled = state.countIn;
      audio.setLoopRange(state.loopStart, state.loopEnd);
      audio.start();
      requestWakeLock();
      $("playBtn").textContent = "■ Stop";
      $("playBtn").classList.add("playing");
      syncMobileControlsBar();
    }
  }

  function resetToBarOne() {
    const startIdx = state.hasCustomLoop ? state.loopStart : 0;
    state.currentBarIndex = startIdx;
    state.nextBarIndex = startIdx >= state.loopEnd ? state.loopStart : startIdx + 1;
    audio.jumpToBar(startIdx);
    if (!audio.isPlaying) {
      state.currentBeatIndex = -1;
      state.isCountInBeat = false;
    }
    syncBarGridClasses();
    updateStatusStrip();
    renderFretboard();
    renderBassView();
  }

  function renderBassView() {
    const strip = $("bassToggleStrip");
    const panel = $("bassPanel");
    const allowedInMode = state.mode === "jam" || state.mode === "lick";
    strip.classList.toggle("hidden", !allowedInMode);

    const visible = Boolean(allowedInMode && state.showBass);
    panel.classList.toggle("hidden", !visible);
    if (!visible || !bassFretboard) return;

    let barObj = null;
    let nextBarObj = null;
    let feel = state.feel;
    let activeKey = state.keyName;

    if (audio.isPlaying && state.bassLiveBarObj) {
      barObj = state.bassLiveBarObj;
      nextBarObj = state.bassLiveNextBarObj;
      feel = state.bassLiveFeel || (state.mode === "lick" ? state.lickFeel : state.feel);
      activeKey = state.mode === "lick" ? state.lickKey : state.keyName;
    } else if (state.mode === "jam") {
      barObj = state.progression[state.currentBarIndex] || null;
      nextBarObj = state.progression[state.nextBarIndex] || barObj;
      feel = state.feel;
      activeKey = state.keyName;
    } else if (state.mode === "lick" && state.lickData) {
      const idx = Math.max(0, Math.min(state.lickData.totalBars - 1, state.lickCurrentBar));
      barObj = state.lickData.bars[idx] || null;
      nextBarObj = state.lickData.bars[(idx + 1) % state.lickData.totalBars] || barObj;
      feel = state.lickFeel;
      activeKey = state.lickKey;
    }

    const plan = Theory.buildBarBassPlan(barObj, nextBarObj, feel, activeKey, state.bassPosMode);
    const activeIdx = audio.isPlaying ? state.bassActiveStepIndex : -1;
    const bassLabelMode = state.mode === "jam" ? state.labelMode : "note";

    bassFretboard.render({
      plan,
      activeStepIndex: activeIdx,
      labelMode: bassLabelMode,
    });

    const readout = $("bassFormulaReadout");
    readout.innerHTML = "";
    if (plan.chordName) {
      const prefix = document.createElement("span");
      prefix.className = "muted";
      prefix.textContent = `${plan.chordName}:`;
      readout.appendChild(prefix);
    }
    plan.steps.forEach((st, idx) => {
      const pill = document.createElement("span");
      pill.className = "bf-step" + (idx === activeIdx ? " active" : "");
      pill.textContent =
        bassLabelMode === "interval"
          ? `${st.beatLabel}: ${st.role}`
          : `${st.beatLabel}: ${st.desc}`;
      readout.appendChild(pill);
    });
  }

  // ===== TAB 3: BLUES PHRASING & TURNAROUNDS =====
  function populateLickSelect() {
    const sel = $("lickSelect");
    const list = Licks.getLicksByCategory(state.lickCategory);
    sel.innerHTML = "";
    list.forEach((l) => {
      const opt = document.createElement("option");
      opt.value = l.id;
      opt.textContent = l.name;
      sel.appendChild(opt);
    });
    if (!list.some((l) => l.id === state.lickId) && list.length > 0) {
      state.lickId = list[0].id;
    }
    sel.value = state.lickId;
  }

  function loadSelectedLick(resetTempoAndFeel) {
    if (audio.isPlaying && state.mode === "lick") {
      stopLickPlayback();
    }
    state.lickData = Licks.buildLickForKey(state.lickId, state.lickKey);
    if (resetTempoAndFeel) {
      state.lickFeel = state.lickData.feel;
      state.lickSpeedRatio = 1;
      state.lickBpm = state.lickData.defaultBpm;
      setSegmentedActive("lickFeelGroup", "lfeel", state.lickFeel);
      setSegmentedActive("lickSpeedGroup", "speed", "1");
      $("lickBpmSlider").value = String(state.lickBpm);
      $("lickBpmValue").textContent = String(state.lickBpm);
    } else {
      // v13: Preserve user's chosen Shuffle/Straight feel on key changes
      state.lickData.feel = state.lickFeel;
    }
    state.lickActiveEventIdx = -1;
    state.lickCurrentBar = 0;
    state.lickCurrentBeat = -1;
    state.lickIsCountIn = false;

    $("lickTitle").textContent = `${state.lickData.name} — Key of ${state.lickData.keyName}`;
    $("lickWhy").textContent = state.lickData.why;

    renderLickBarsStrip();
    renderTabSvg();
    syncLickBeatDots();
    renderFretboard();
    renderBassView();
  }

  function renderLickBarsStrip() {
    const strip = $("lickBarsStrip");
    strip.innerHTML = "";
    if (!state.lickData) return;

    state.lickData.bars.forEach((b, idx) => {
      const div = document.createElement("div");
      div.className = "lick-bar-pill" + (idx === state.lickCurrentBar ? " current" : "");
      const extra = idx === state.lickData.totalBars - 1 && state.lickData.totalBars === 4 ? " (breathe)" : "";
      div.innerHTML = `
        <span class="lb-num">${b.label}${extra}</span>
        <span class="lb-chord">${b.chordName}</span>
        <span class="lb-roman">${b.roman}</span>
      `;
      strip.appendChild(div);
    });
  }

  function syncLickBarsStripClasses() {
    const pills = $("lickBarsStrip").querySelectorAll(".lick-bar-pill");
    pills.forEach((p, idx) => {
      p.classList.toggle("current", idx === state.lickCurrentBar);
    });
  }

  function syncLickBeatDots() {
    $("lickCountInTag").classList.toggle("hidden", !state.lickIsCountIn);
    const echoTag = $("lickEchoTag");
    const tabWrap = $("lickTabSection") ? $("lickTabSection").querySelector(".tab-wrap") : null;
    const showEcho = Boolean(
      audio.isPlaying &&
        state.lickAudioMode === "echo" &&
        !state.lickIsCountIn &&
        state.lickEchoPhase
    );
    if (echoTag) {
      echoTag.classList.toggle("hidden", !showEcho);
      if (showEcho) {
        const isResp = state.lickEchoPhase === "response";
        echoTag.textContent = isResp ? "YOUR TURN (ECHO)" : "LISTEN (CALL)";
        echoTag.classList.toggle("is-response", isResp);
      } else {
        echoTag.classList.remove("is-response");
      }
    }
    if (tabWrap) {
      tabWrap.classList.toggle("echo-response-active", Boolean(showEcho && state.lickEchoPhase === "response"));
    }
    $("lickBeatDots")
      .querySelectorAll(".beat-dot")
      .forEach((dot) => {
        const bIdx = Number(dot.dataset.beat);
        dot.classList.remove("active", "countin-beat");
        if (bIdx === state.lickCurrentBeat) {
          dot.classList.add(state.lickIsCountIn ? "countin-beat" : "active");
        }
      });
  }

  // Renders clean 6-line interactive SVG TAB with beat markers, playhead stripe, and clickable notes
  function renderTabSvg() {
    const host = $("tabSvgHost");
    const lick = state.lickData;
    if (!lick) {
      host.innerHTML = "";
      return;
    }

    const width = 1220;
    const height = 162;
    const padLeft = 56;
    const padRight = 24;
    const usableW = width - padLeft - padRight;
    const barW = usableW / lick.totalBars;
    const stringYs = [38, 58, 78, 98, 118, 138]; // e, B, G, D, A, E

    // Keep notes comfortably inside each bar (avoid overlapping barlines)
    function xForBarBeat(barIdx, beat) {
      const innerPadL = 22;
      const innerPadR = 16;
      const innerW = barW - innerPadL - innerPadR;
      return padLeft + barIdx * barW + innerPadL + (beat / 4) * innerW;
    }

    const svg = svgEl("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": `Guitar tablature for ${lick.name} in Key of ${lick.keyName}`,
    });

    // 1. Subtle vertical playhead column bar (hidden until active)
    const playhead = svgEl("rect", {
      id: "tabPlayheadRect",
      x: 0,
      y: 23,
      width: 38,
      height: 127,
      rx: 7,
      fill: "rgba(59, 130, 246, 0.22)",
      stroke: "rgba(96, 165, 250, 0.55)",
      "stroke-width": 1.2,
      opacity: 0,
      "pointer-events": "none",
    });
    svg.appendChild(playhead);

    // 2. Barlines & beat count markers (1  2  3  4  &) above the e string
    for (let b = 0; b < lick.totalBars; b++) {
      const bx = padLeft + b * barW;
      svg.appendChild(
        svgEl("line", {
          x1: bx,
          y1: stringYs[0],
          x2: bx,
          y2: stringYs[5],
          stroke: b === 0 ? "#94a3b8" : "#475569",
          "stroke-width": b === 0 ? 2.4 : 1.6,
        })
      );

      for (let bt = 0; bt < 4; bt++) {
        const beatX = xForBarBeat(b, bt);
        svg.appendChild(
          svgEl(
            "text",
            {
              x: beatX,
              y: 17,
              fill: bt === 0 ? "#cbd5e1" : "#64748b",
              "font-size": 11.5,
              "font-weight": bt === 0 ? 700 : 600,
              "font-family": "Consolas, monospace",
              "text-anchor": "middle",
            },
            bt + 1
          )
        );
        // Subtle '&' marker on Beat 4 pickup slot
        if (bt === 3) {
          const off = lick.feel === "shuffle" ? 0.67 : 0.5;
          svg.appendChild(
            svgEl(
              "text",
              {
                x: xForBarBeat(b, bt + off),
                y: 17,
                fill: "#475569",
                "font-size": 10,
                "font-family": "Consolas, monospace",
                "text-anchor": "middle",
              },
              "&"
            )
          );
        }
      }
    }
    // Closing double barline
    const endX = padLeft + usableW;
    svg.appendChild(
      svgEl("line", {
        x1: endX - 5,
        y1: stringYs[0],
        x2: endX - 5,
        y2: stringYs[5],
        stroke: "#64748b",
        "stroke-width": 1.4,
      })
    );
    svg.appendChild(
      svgEl("line", {
        x1: endX,
        y1: stringYs[0],
        x2: endX,
        y2: stringYs[5],
        stroke: "#94a3b8",
        "stroke-width": 3,
      })
    );

    // 3. Six horizontal TAB strings + left labels (e B G D A E)
    Theory.STRINGS.forEach((s, i) => {
      const y = stringYs[i];
      svg.appendChild(
        svgEl("line", {
          x1: padLeft,
          y1: y,
          x2: endX,
          y2: y,
          stroke: "#334155",
          "stroke-width": 1.35,
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 28,
            y: y + 4.5,
            fill: "#94a3b8",
            "font-size": 14,
            "font-weight": 700,
            "font-family": "Consolas, monospace",
            "text-anchor": "middle",
          },
          s.label
        )
      );
    });

    // 4. Clickable TAB note events
    state.lickEventXs = [];
    lick.events.forEach((ev) => {
      const effBeat = Licks.getEffectiveEventBeat
        ? Licks.getEffectiveEventBeat(ev, lick.events, lick.feel)
        : ev.beat;
      const x = xForBarBeat(ev.bar, effBeat);
      state.lickEventXs[ev.index] = x;

      const g = svgEl("g", {
        class: "tab-event",
        "data-ev-idx": ev.index,
      });

      // Invisible vertical hitstrip across the event so clicking is effortless
      g.appendChild(
        svgEl("rect", {
          x: x - 18,
          y: 23,
          width: 36,
          height: 127,
          fill: "transparent",
        })
      );

      ev.notes.forEach((nt) => {
        const y = stringYs[nt.stringIndex];
        const col = TAB_ROLE_COLORS[nt.role] || TAB_ROLE_COLORS.pass;
        const pillW = Math.max(23, nt.token.length * 8.2 + 9);

        g.appendChild(
          svgEl("rect", {
            x: x - pillW / 2,
            y: y - 9.5,
            width: pillW,
            height: 19,
            rx: 5,
            fill: "#10141c",
            class: "tab-note-bg",
            "data-active-fill": col.fill,
          })
        );
        g.appendChild(
          svgEl(
            "text",
            {
              x,
              y: y + 4.2,
              fill: col.fill,
              "font-size": nt.token.length > 3 ? 11 : 12.5,
              "font-weight": 800,
              "font-family": "Consolas, monospace",
              "text-anchor": "middle",
              class: "tab-note-text",
              "data-idle-fill": col.fill,
              "data-active-text": col.text,
            },
            nt.token
          )
        );
      });

      let tabLastPointerType = "mouse";
      g.addEventListener("pointerdown", (e) => {
        tabLastPointerType = e.pointerType || "mouse";
        if (tabLastPointerType === "touch") return; // v10: allow smooth touch scroll, use tap click instead
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        if (audio.isPlaying) stopLickPlayback();
        selectAndAuditionLickEvent(ev.index);
      });
      g.addEventListener("click", () => {
        if (tabLastPointerType !== "touch") return;
        if (audio.isPlaying) stopLickPlayback();
        selectAndAuditionLickEvent(ev.index);
      });

      svg.appendChild(g);
    });

    host.innerHTML = "";
    host.appendChild(svg);
    syncTabActiveHighlight();
  }

  function syncTabActiveHighlight() {
    const svg = $("tabSvgHost").querySelector("svg");
    if (!svg) return;
    const playhead = svg.querySelector("#tabPlayheadRect");
    const activeIdx = state.lickActiveEventIdx;

    if (playhead) {
      if (activeIdx >= 0 && state.lickEventXs[activeIdx] !== undefined) {
        playhead.setAttribute("x", String(state.lickEventXs[activeIdx] - 19));
        playhead.setAttribute("opacity", "1");
      } else {
        playhead.setAttribute("opacity", "0");
      }
    }

    svg.querySelectorAll(".tab-event").forEach((g) => {
      const idx = Number(g.dataset.evIdx);
      const isAct = idx === activeIdx;
      g.querySelectorAll(".tab-note-bg").forEach((rect) => {
        if (isAct) {
          rect.setAttribute("fill", rect.dataset.activeFill);
          rect.setAttribute("stroke", "#ffffff");
          rect.setAttribute("stroke-width", "1.6");
        } else {
          rect.setAttribute("fill", "#10141c");
          rect.removeAttribute("stroke");
          rect.removeAttribute("stroke-width");
        }
      });
      g.querySelectorAll(".tab-note-text").forEach((txt) => {
        txt.setAttribute("fill", isAct ? txt.dataset.activeText : txt.dataset.idleFill);
      });
    });
  }

  function selectAndAuditionLickEvent(evIdx) {
    if (!state.lickData || state.lickData.events.length === 0) return;
    const clamped = Math.max(0, Math.min(state.lickData.events.length - 1, evIdx));
    state.lickActiveEventIdx = clamped;
    const ev = state.lickData.events[clamped];
    state.lickCurrentBar = ev.bar;
    syncLickBarsStripClasses();
    syncTabActiveHighlight();
    renderFretboard();
    audio.playLickEvent(ev, state.lickBpm);
  }

  function stepLickEvent(delta) {
    if (!state.lickData || state.lickData.events.length === 0) return;
    if (audio.isPlaying) stopLickPlayback();
    const len = state.lickData.events.length;
    const nextIdx =
      state.lickActiveEventIdx < 0
        ? delta > 0
          ? 0
          : len - 1
        : (state.lickActiveEventIdx + delta + len) % len;
    selectAndAuditionLickEvent(nextIdx);
  }

  function cycleLickInCategory(delta) {
    const list = Licks.getLicksByCategory(state.lickCategory);
    if (list.length === 0) return;
    const cur = list.findIndex((l) => l.id === state.lickId);
    const next = ((cur < 0 ? 0 : cur) + delta + list.length) % list.length;
    state.lickId = list[next].id;
    $("lickSelect").value = state.lickId;
    loadSelectedLick(true);
  }

  function stopLickPlayback() {
    audio.stop();
    releaseWakeLock();
    state.lickCurrentBeat = -1;
    state.lickIsCountIn = false;
    state.lickEchoPhase = null;
    state.bassActiveStepIndex = -1;
    state.bassLiveBarObj = null;
    state.bassLiveNextBarObj = null;
    $("lickPlayBtn").textContent = "▶ Play";
    $("lickPlayBtn").classList.remove("playing");
    syncMobileControlsBar();
    syncLickBeatDots();
    renderBassView();
  }

  function toggleLickPlay() {
    if (state.mode !== "lick" || !state.lickData) return;
    if (audio.isPlaying) {
      stopLickPlayback();
      return;
    }
    state.lickActiveEventIdx = -1;
    state.lickEchoPhase = state.lickAudioMode === "echo" ? "call" : null;
    syncTabActiveHighlight();
    $("lickPlayBtn").textContent = "■ Stop";
    $("lickPlayBtn").classList.add("playing");
    requestWakeLock();

    audio.startLick({
      lick: state.lickData,
      audioMode: state.lickAudioMode,
      loop: state.lickLoop,
      feel: state.lickFeel,
      bpm: state.lickBpm,
      countIn: state.lickCountIn,
      onBeatVisual: ({ barIndex, beatIndex, isCountIn, echoPhase }) => {
        state.lickCurrentBar = barIndex;
        state.lickCurrentBeat = beatIndex;
        state.lickIsCountIn = Boolean(isCountIn);
        state.lickEchoPhase = echoPhase || null;
        syncLickBarsStripClasses();
        syncLickBeatDots();
      },
      onEventVisual: (evIdx) => {
        state.lickActiveEventIdx = evIdx;
        syncTabActiveHighlight();
        renderFretboard();
      },
      onStop: () => {
        releaseWakeLock();
        state.lickCurrentBeat = -1;
        state.lickIsCountIn = false;
        state.lickEchoPhase = null;
        state.bassActiveStepIndex = -1;
        state.bassLiveBarObj = null;
        state.bassLiveNextBarObj = null;
        $("lickPlayBtn").textContent = "▶ Play";
        $("lickPlayBtn").classList.remove("playing");
        syncMobileControlsBar();
        syncLickBeatDots();
        renderBassView();
      },
    });
    syncLickBeatDots();
    syncMobileControlsBar();
  }

  // ===== TAB 2: OVERHAULED DRILLS (4 FOCUSED DRILLS) =====
  function fretForNoteOnString(pc, openMidi) {
    return ((pc - (openMidi % 12) + 12) % 12) || 12;
  }

  function updateDrillRunningFlag() {
    state.drillRunning = Boolean(state.onRunning || state.shRunning || state.feRunning);
    if (state.drillRunning) requestWakeLock();
    else if (!audio.isPlaying) releaseWakeLock();
  }

  function stopDrill() {
    stopOneNote();
    stopShapes();
    stopFindEar();
  }

  // --- 2.1 One Note (All 6 Strings) ---
  function initOneNoteSinglePicker() {
    const seg = $("onSingleSeg");
    if (!seg) return;
    seg.innerHTML = "";
    ["A", "Bb", "B", "C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab"].forEach((n) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "seg-btn" + (n === state.onSingle ? " active" : "");
      b.dataset.val = n;
      b.textContent = n;
      seg.appendChild(b);
    });
  }

  function buildOneNoteDeck() {
    if (state.onOrder === "single") return [state.onSingle];
    const base = state.onPool === "naturals" ? [...Theory.CIRCLE_4_NAT] : [...Theory.CIRCLE_4_ALL];
    if (state.onOrder === "random") {
      for (let i = base.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [base[i], base[j]] = [base[j], base[i]];
      }
    }
    return base;
  }

  function getOneNoteStringSeq() {
    if (state.onStrSet === "dgb") {
      return state.onDir === "updown" ? [3, 2, 1, 2, 3] : [3, 2, 1];
    }
    return state.onDir === "updown" ? [5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];
  }

  function getOneNoteDisplayStrings() {
    return state.onStrSet === "dgb" ? [3, 2, 1] : [5, 4, 3, 2, 1, 0];
  }

  function syncOneNoteModeUi() {
    const isManual = state.onMode === "manual";
    const pauseSel = $("onPauseSelect");
    const pauseWrap = $("onPauseWrap");
    if (pauseSel) pauseSel.disabled = isManual;
    if (pauseWrap) {
      pauseWrap.style.opacity = isManual ? "0.42" : "1";
      pauseWrap.style.pointerEvents = isManual ? "none" : "";
    }
  }

  function currentOneNote() {
    if (!state.onDeck.length) state.onDeck = buildOneNoteDeck();
    return state.onDeck[state.onDeckIdx % state.onDeck.length];
  }

  function nextOneNoteName() {
    if (state.onOrder === "single") return state.onSingle;
    if (!state.onDeck.length) state.onDeck = buildOneNoteDeck();
    return state.onDeck[(state.onDeckIdx + 1) % state.onDeck.length];
  }

  function renderOneNoteStage() {
    const note = state.onRunning && state.onVisualNote ? state.onVisualNote : currentOneNote();
    const nextNote = state.onRunning && state.onVisualNextNote ? state.onVisualNextNote : nextOneNoteName();
    const pc = Theory.DRILL_NOTE_PC[note];
    const activeStrIdx = state.onRunning && state.onVisualPauseSec === 0 ? state.onVisualStrIdx : -1;

    const badge = $("onBadge");
    if (state.onRunning && state.onVisualPauseSec > 0) {
      const disp = Number.isInteger(state.onVisualPauseSec)
        ? `${state.onVisualPauseSec}s`
        : `${state.onVisualPauseSec.toFixed(2).replace(/0$/, "")}s`;
      badge.textContent = disp;
      badge.classList.add("breather");
    } else {
      badge.textContent = note;
      badge.classList.remove("breather");
    }
    $("onNextPreview").innerHTML = `Next up: <strong>${nextNote}</strong>`;

    const strip = $("onStringStrip");
    strip.innerHTML = "";
    getOneNoteDisplayStrings().forEach((si) => {
      const s = Theory.STRINGS[si];
      const fret = fretForNoteOnString(pc, s.openMidi);
      const showFret = state.onGuide === "show" || (state.onGuide === "flash" && si === activeStrIdx);
      const div = document.createElement("div");
      div.className = "str-step" + (si === activeStrIdx ? " active" : "");
      const labelTitle = si === 5 ? "Low E" : si === 0 ? "High e" : s.label;
      div.innerHTML = `${labelTitle}<span class="str-fret">${showFret ? "Fret " + fret : "—"}</span>`;
      strip.appendChild(div);
    });
    renderFretboard();
  }

  // v12/v13: Sample-accurate Web Audio lookahead beat scheduler for One Note
  function scheduleOneNoteBeat(beatTime) {
    if (!state.onRunning) return null;
    const epoch = state.onEpoch;

    if (state.onPauseRemaining > 0) {
      const remSec = state.onPauseRemaining;
      const stepSec = Math.min(1.0, remSec);
      const note = currentOneNote();
      const nextNote = nextOneNoteName();
      state.onPauseRemaining = Math.max(0, Math.round((remSec - stepSec) * 1000) / 1000);
      if (remSec <= 2) {
        audio.playStickClickAt(beatTime, false);
      }
      const disp = Number.isInteger(remSec)
        ? `${remSec}s`
        : `${remSec.toFixed(2).replace(/0$/, "")}s`;
      audio.scheduleUiAt(beatTime, () => {
        if (!state.onRunning || state.onEpoch !== epoch) return;
        state.onVisualNote = note;
        state.onVisualNextNote = nextNote;
        state.onVisualStrIdx = -1;
        state.onVisualPauseSec = remSec;
        $("onMain").innerHTML = `Next up: <span class="hl-blue">${note}</span> in <strong>${disp}</strong>…`;
        renderOneNoteStage();
      });
      return stepSec;
    }

    const seq = getOneNoteStringSeq();
    state.onSeqPos++;
    if (state.onSeqPos >= seq.length) {
      if (state.onMode === "manual") {
        const doneNote = currentOneNote();
        const upcoming = nextOneNoteName();
        audio.scheduleUiAt(beatTime, () => {
          if (!state.onRunning || state.onEpoch !== epoch) return;
          stopOneNote(true);
          state.onFinishedManualPass = true;
          $("onMain").innerHTML =
            `Done with <span class="hl-amber">${doneNote}</span> — click <span class="hl-green">Next Note →</span> (<strong>N</strong>) for <span class="hl-blue">${upcoming}</span>, or <strong>Space</strong> to repeat`;
          renderOneNoteStage();
        });
        return null;
      }

      state.onSeqPos = -1;
      if (state.onOrder !== "single") {
        state.onDeckIdx++;
        if (state.onDeckIdx >= state.onDeck.length) {
          state.onDeck = buildOneNoteDeck();
          state.onDeckIdx = 0;
        }
      }
      if (state.onPauseSec > 0) {
        state.onPauseRemaining = state.onPauseSec;
      }
      return scheduleOneNoteBeat(beatTime);
    }

    const si = seq[state.onSeqPos];
    const isAccent = state.onSeqPos === 0;
    const s = Theory.STRINGS[si];
    const note = currentOneNote();
    const nextNote = nextOneNoteName();
    const pc = Theory.DRILL_NOTE_PC[note];
    const fret = fretForNoteOnString(pc, s.openMidi);
    const midi = s.openMidi + fret;

    audio.playStickClickAt(beatTime, isAccent);
    if (state.onRefNote) {
      audio.playDrillNoteAt(midi, beatTime + 0.008, Math.min(1.15, state.onSpeedSec * 0.85), 0.78);
    }

    const sName = si === 5 ? "Low E" : si === 0 ? "High e" : s.label;
    audio.scheduleUiAt(beatTime, () => {
      if (!state.onRunning || state.onEpoch !== epoch) return;
      state.onVisualNote = note;
      state.onVisualNextNote = nextNote;
      state.onVisualStrIdx = si;
      state.onVisualPauseSec = 0;
      $("onMain").innerHTML =
        `Play <span class="hl-amber">${note}</span> on <span class="hl-blue">${sName} string</span>` +
        (state.onGuide !== "hidden" ? ` (Fret ${fret})` : "");
      renderOneNoteStage();
    });
    return state.onSpeedSec;
  }

  function startOneNote() {
    audio.ensureContext();
    state.onEpoch++;
    state.onRunning = true;
    state.onFinishedManualPass = false;
    state.onSeqPos = -1;
    state.onPauseRemaining = 0;
    state.onVisualNote = currentOneNote();
    state.onVisualNextNote = nextOneNoteName();
    state.onVisualStrIdx = -1;
    state.onVisualPauseSec = 0;
    $("onStartBtn").textContent = "■ Stop";
    $("onStartBtn").classList.add("playing");
    updateDrillRunningFlag();
    audio.startMetronome({
      intervalSec: state.onSpeedSec,
      onScheduleBeat: scheduleOneNoteBeat,
    });
  }

  function stopOneNote(keepCustomPrompt) {
    state.onEpoch++;
    state.onRunning = false;
    if (audio.isPlaying && audio.playbackKind === "metronome") {
      audio.stop();
    }
    state.onSeqPos = -1;
    state.onPauseRemaining = 0;
    state.onVisualNote = null;
    state.onVisualNextNote = null;
    state.onVisualStrIdx = -1;
    state.onVisualPauseSec = 0;
    $("onStartBtn").textContent = "▶ Start";
    $("onStartBtn").classList.remove("playing");
    updateDrillRunningFlag();
    if (!keepCustomPrompt && state.mode === "drill" && state.activeDrill === "onenote") {
      state.onFinishedManualPass = false;
      $("onMain").innerHTML = `Ready — press <span class="hl-green">Start</span> to find every <span class="hl-amber">${currentOneNote()}</span>`;
      renderOneNoteStage();
    }
  }

  // --- 2.2 Interval Shapes (From Root Anchor) ---
  function syncShapesModeUi() {
    const isManual = state.shMode === "manual";
    if (isManual && state.shRunning) {
      stopShapes();
    }
    const paceWrap = $("shPaceWrap");
    if (paceWrap) {
      paceWrap.style.opacity = isManual ? "0.4" : "1";
      paceWrap.style.pointerEvents = isManual ? "none" : "";
    }
    $("shTimer").classList.toggle("hidden", isManual);
    $("shStartBtn").classList.toggle("hidden", isManual);
    if (!isManual && !state.shRunning) {
      $("shTimer").textContent = `${state.shSec.toFixed(1)}s`;
    }
    renderShortcutsPopover();
  }

  function generateShapePrompt() {
    const rootPool = state.shStr === "ea" ? [5, 4] : [5, 4, 3, 2];
    const ivPool =
      state.shPool === "blues" ? [3, 4, 5, 6, 7, 10] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const rStr = rootPool[Math.floor(Math.random() * rootPool.length)];
    const rFret = 2 + Math.floor(Math.random() * 7); // 2..8 keeps every ergonomic shape inside 0..12
    const rMidi = Theory.STRINGS[rStr].openMidi + rFret;
    const semi = ivPool[Math.floor(Math.random() * ivPool.length)];
    const tMidi = rMidi + semi;
    const iv = Theory.DRILL_INTERVALS[semi];
    const rName = Theory.FLAT_NAMES[rMidi % 12];
    const tName = Theory.FLAT_NAMES[tMidi % 12];

    const targets = [];
    for (let si = rStr; si >= 0; si--) {
      const f = tMidi - Theory.STRINGS[si].openMidi;
      if (f >= 0 && f <= 12 && Math.abs(f - rFret) <= 4) {
        targets.push({ stringIndex: si, fret: f, midi: tMidi });
      }
    }
    return { rStr, rFret, rMidi, rName, semi, iv, tMidi, tName, targets, revealed: false };
  }

  function nextShapePrompt(auto) {
    audio.ensureContext();
    audio.stopDrillAudio();
    const runAuto = Boolean(auto && state.shMode === "auto");
    state.shCur = generateShapePrompt();
    state.shPhase = "think";
    state.shEndMs = performance.now() + state.shSec * 1000;
    const c = state.shCur;
    const rStrName = c.rStr === 5 ? "Low E" : Theory.STRINGS[c.rStr].label;
    $("shKicker").textContent =
      state.shMode === "manual"
        ? "Manual mode — take your time, Space replays root, R reveals, N/Enter for next"
        : "Root sounded — grab the target interval nearby on your guitar";
    $("shMain").innerHTML =
      `Find the <span class="hl-green">${c.iv.name} (${c.iv.sym})</span> from <span class="hl-amber">${c.rName}</span> (${rStrName}, Fret ${c.rFret})`;
    $("shTimer").textContent = `${state.shSec.toFixed(1)}s`;
    audio.playDrillNote(c.rMidi, 0, 0.9, 0.95);
    renderFretboard();
    if (runAuto && state.shTimerId === null) {
      state.shTimerId = window.setInterval(tickShapes, 100);
    }
  }

  function revealShapeNow() {
    audio.ensureContext();
    audio.stopDrillAudio();
    if (!state.shCur) {
      nextShapePrompt(false);
      return;
    }
    const c = state.shCur;
    if (!c.revealed) {
      c.revealed = true;
      state.shPhase = "reveal";
      state.shEndMs = performance.now() + 2600;
      const spots = c.targets
        .map((t) => `${t.stringIndex === 5 ? "Low E" : t.stringIndex === 0 ? "High e" : Theory.STRINGS[t.stringIndex].label} fret ${t.fret}`)
        .join("  or  ");
      $("shKicker").textContent = `Answer: ${c.tName} (${c.iv.sym}) — ${spots}`;
      renderFretboard();
    }
    audio.playDrillNote(c.rMidi, 0, 0.55, 0.9);
    audio.playDrillNote(c.tMidi, 0.42, 1.05, 1.0);
  }

  function tickShapes() {
    if (!state.shRunning || state.shMode !== "auto") return;
    const rem = Math.max(0, (state.shEndMs - performance.now()) / 1000);
    if (state.shPhase === "think") {
      $("shTimer").textContent = `${rem.toFixed(1)}s`;
      if (rem <= 0) revealShapeNow();
    } else if (state.shPhase === "reveal") {
      $("shTimer").textContent = "✓";
      if (rem <= 0) nextShapePrompt(true);
    }
  }

  function stopShapes() {
    state.shRunning = false;
    window.clearInterval(state.shTimerId);
    state.shTimerId = null;
    $("shStartBtn").textContent = "▶ Start";
    $("shStartBtn").classList.remove("playing");
    updateDrillRunningFlag();
  }

  // --- 2.3 Find by Ear (Pitch Match) ---
  function syncFindEarModeUi() {
    const isManual = state.feMode === "manual";
    if (isManual && state.feRunning) {
      stopFindEar();
    }
    const paceWrap = $("fePaceWrap");
    if (paceWrap) {
      paceWrap.style.opacity = isManual ? "0.4" : "1";
      paceWrap.style.pointerEvents = isManual ? "none" : "";
    }
    $("feTimer").classList.toggle("hidden", isManual);
    $("feStartBtn").classList.toggle("hidden", isManual);
    if (!isManual && !state.feRunning) {
      $("feTimer").textContent = `${state.feSec.toFixed(1)}s`;
    }
    const biasSeg = $("feHintBiasSeg");
    if (biasSeg) {
      biasSeg.classList.toggle("chip-disabled", !state.feStringHint);
    }
    renderShortcutsPopover();
  }

  function pickFindEarHintString(spots, bias) {
    if (!spots || !spots.length) return -1;
    if (bias === "dgb") {
      const dgb = spots.filter((sp) => sp.stringIndex >= 1 && sp.stringIndex <= 3);
      if (dgb.length) {
        const mid = dgb.filter((sp) => sp.fret >= 1 && sp.fret <= 10);
        const pickFrom = mid.length ? mid : dgb;
        return pickFrom[Math.floor(Math.random() * pickFrom.length)].stringIndex;
      }
    }
    return spots[Math.floor(Math.random() * spots.length)].stringIndex;
  }

  function restartFindEarRepeatTimer() {
    window.clearInterval(state.feRepeatTimerId);
    state.feRepeatTimerId = null;
    if (state.feAutoRepeat && state.feCur && !state.feCur.revealed) {
      state.feRepeatTimerId = window.setInterval(() => {
        if (state.feCur && !state.feCur.revealed && state.mode === "drill" && state.activeDrill === "findear") {
          audio.playDrillNote(state.feCur.midi, 0, 1.15, 0.85);
        }
      }, 2600);
    }
  }

  function generateFindEar() {
    const natPcs = new Set([0, 2, 4, 5, 7, 9, 11]);
    const pool = [];
    for (let m = 45; m <= 72; m++) {
      if (state.fePool === "naturals" && !natPcs.has(m % 12)) continue;
      pool.push(m);
    }
    const midi = pool[Math.floor(Math.random() * pool.length)];
    const name = Theory.FLAT_NAMES[midi % 12];
    const spots = [];
    Theory.STRINGS.forEach((s) => {
      const f = midi - s.openMidi;
      if (f >= 0 && f <= 12) spots.push({ stringIndex: s.index, fret: f });
    });
    const hintStringIndex = pickFindEarHintString(spots, state.feHintBias);
    return { midi, name, spots, hintStringIndex, revealed: false };
  }

  function nextFindEar(auto) {
    audio.ensureContext();
    audio.stopDrillAudio();
    window.clearInterval(state.feRepeatTimerId);
    state.feRepeatTimerId = null;
    const runAuto = Boolean(auto && state.feMode === "auto");
    state.feCur = generateFindEar();
    state.fePhase = "think";
    state.feEndMs = performance.now() + state.feSec * 1000;
    const hintStrObj = state.feCur.hintStringIndex >= 0 ? Theory.STRINGS[state.feCur.hintStringIndex] : null;
    const hintStrLabel =
      hintStrObj ? (hintStrObj.index === 5 ? "Low E" : hintStrObj.index === 0 ? "High e" : hintStrObj.label) : "";
    $("feKicker").textContent =
      state.feMode === "manual"
        ? "Manual mode — Space replays pitch, R reveals all octave spots, N/Enter for next"
        : "Listen — match this exact pitch on your guitar, then say the note name";
    $("feMain").innerHTML = state.feStringHint && hintStrLabel
      ? `Hunting by ear on the <span class="hl-amber">${hintStrLabel} string</span>… <span class="hl-blue">(exact octave, frets 0–12)</span>`
      : `Hunting by ear… <span class="hl-blue">(exact octave spots on frets 0–12)</span>`;
    $("feTimer").textContent = runAuto ? `${state.feSec.toFixed(1)}s` : `${state.feSec.toFixed(1)}s`;
    audio.playDrillNote(state.feCur.midi, 0, 1.35, 1.0);
    renderFretboard();

    restartFindEarRepeatTimer();
    if (runAuto && state.feTimerId === null) {
      state.feTimerId = window.setInterval(tickFindEar, 100);
    }
  }

  function revealFindEarNow() {
    audio.ensureContext();
    audio.stopDrillAudio();
    if (!state.feCur) {
      nextFindEar(false);
      return;
    }
    window.clearInterval(state.feRepeatTimerId);
    state.feRepeatTimerId = null;
    const c = state.feCur;
    if (!c.revealed) {
      c.revealed = true;
      state.fePhase = "reveal";
      state.feEndMs = performance.now() + 2800;
      const where = c.spots
        .map((sp) => `${sp.stringIndex === 5 ? "Low E" : sp.stringIndex === 0 ? "High e" : Theory.STRINGS[sp.stringIndex].label} fret ${sp.fret}`)
        .join("  ·  ");
      $("feKicker").textContent = `Exact-octave positions: ${where}`;
      $("feMain").innerHTML = `Answer: <span class="hl-green">${c.name}</span>`;
      renderFretboard();
    }
    audio.playDrillNote(c.midi, 0, 1.25, 0.95);
  }

  function tickFindEar() {
    if (!state.feRunning || state.feMode !== "auto") return;
    const rem = Math.max(0, (state.feEndMs - performance.now()) / 1000);
    if (state.fePhase === "think") {
      $("feTimer").textContent = `${rem.toFixed(1)}s`;
      if (rem <= 0) revealFindEarNow();
    } else if (state.fePhase === "reveal") {
      $("feTimer").textContent = "✓";
      if (rem <= 0) nextFindEar(true);
    }
  }

  function stopFindEar() {
    state.feRunning = false;
    window.clearInterval(state.feTimerId);
    window.clearInterval(state.feRepeatTimerId);
    state.feTimerId = null;
    state.feRepeatTimerId = null;
    $("feStartBtn").textContent = "▶ Start";
    $("feStartBtn").classList.remove("playing");
    updateDrillRunningFlag();
  }

  // --- 2.4 Interval Ear Quiz ---
  function pickQuizRoot(isCompound) {
    const map = isCompound ? Theory.QUIZ_ROOTS_LOW : Theory.QUIZ_ROOTS;
    if (state.eqRootChoice === "random") {
      const list = Object.values(map);
      return list[Math.floor(Math.random() * list.length)];
    }
    return map[state.eqRootChoice] || map.A;
  }

  function renderQuizButtons() {
    const grid = $("eqButtonsGrid");
    if (!grid) return;
    grid.innerHTML = "";
    const semis = Theory.EQ_LEVELS[state.eqLevel] || Theory.EQ_LEVELS.lv1;
    semis.forEach((semi) => {
      const iv = Theory.DRILL_INTERVALS[semi];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-btn";
      if (state.eqAnswered && state.eqCur) {
        if (semi === state.eqCur.semi) btn.classList.add("is-correct");
        else if (semi === state.eqPickedSemi) btn.classList.add("is-wrong");
        if (semi === state.eqCompareSemi) btn.classList.add("is-comparing");
      }
      btn.innerHTML = `<span class="q-sym">${iv.sym}</span><span class="q-name">${iv.name}</span>`;
      btn.addEventListener("click", () => onQuizGuess(semi));
      grid.appendChild(btn);
    });
    const rootName = state.eqCur
      ? state.eqCur.root.name
      : state.eqRootChoice === "random"
        ? "?"
        : state.eqRootChoice;
    $("eqRootBtn").textContent = `♪ Hear Root (${rootName})`;
    const pct = state.eqScoreTot ? Math.round((state.eqScoreOk / state.eqScoreTot) * 100) : 0;
    $("eqScore").textContent = state.eqScoreTot ? `${state.eqScoreOk} / ${state.eqScoreTot} (${pct}%)` : "0 / 0";
  }

  function startNewQuizQuestion() {
    audio.ensureContext();
    const semis = Theory.EQ_LEVELS[state.eqLevel] || Theory.EQ_LEVELS.lv1;
    let semi = semis[Math.floor(Math.random() * semis.length)];
    if (state.eqCur && semis.length > 1 && semi === state.eqCur.semi) {
      semi = semis[(semis.indexOf(semi) + 1 + Math.floor(Math.random() * (semis.length - 1))) % semis.length];
    }
    const octShift =
      state.eqSpan === "plus1" ? 12 : state.eqSpan === "mixed" ? (Math.random() < 0.5 ? 12 : 0) : 0;
    const root = pickQuizRoot(octShift > 0);
    const dir = state.eqDir === "mixed" ? (Math.random() < 0.5 ? "up" : "down") : state.eqDir;
    state.eqCur = { root, semi, dir, octShift };
    state.eqAnswered = false;
    state.eqPickedSemi = null;
    state.eqCompareSemi = null;
    const dirTag =
      state.eqPlay === "harmonic"
        ? "Harmonic"
        : dir === "down"
          ? "Down (Target → Root)"
          : "Up (Root → Target)";
    const spanTag = octShift > 0 ? " · +1 Oct" : "";
    const fb = $("eqFeedback");
    fb.className = "quiz-feedback";
    fb.innerHTML = `<span>Listen and tap the interval you heard</span><span class="quiz-subhint">Root: ${root.name} · ${dirTag}${spanTag}</span>`;
    renderQuizButtons();
    renderFretboard();
    audio.playQuizInterval(root.midi, semi, state.eqPlay, dir, octShift);
  }

  function quizNoteName(rootName, midi, semi) {
    const flatRoots = new Set(["Bb", "C", "Db", "Eb", "F", "Gb", "Ab"]);
    const flatIntervals = new Set([1, 3, 6, 8, 10]); // b2, b3, b5, b6, b7
    const useFlats = flatRoots.has(rootName) || flatIntervals.has(semi);
    return (useFlats ? Theory.FLAT_NAMES : Theory.SHARP_NAMES)[((midi % 12) + 12) % 12];
  }

  function onQuizGuess(semi) {
    audio.ensureContext();
    if (!state.eqCur) {
      startNewQuizQuestion();
      return;
    }
    const { root, semi: targetSemi, dir, octShift } = state.eqCur;
    if (state.eqAnswered) {
      state.eqCompareSemi = semi;
      const iv = Theory.DRILL_INTERVALS[semi];
      const tNote = quizNoteName(root.name, root.midi + semi, semi);
      const spanTag = octShift > 0 ? " (+1 Oct)" : "";
      $("eqFeedback").innerHTML =
        `<span>Comparing: <strong>${iv.name} (${iv.sym} · ${tNote})${spanTag}</strong> from ${root.name}</span><span class="quiz-subhint">Tap Next → when ready</span>`;
      audio.playQuizInterval(root.midi, semi, state.eqPlay === "harmonic" ? "harmonic" : "melodic", dir, octShift);
      renderQuizButtons();
      renderFretboard();
      return;
    }
    state.eqAnswered = true;
    state.eqPickedSemi = semi;
    state.eqScoreTot++;
    const correct = semi === targetSemi;
    if (correct) state.eqScoreOk++;
    const ansIv = Theory.DRILL_INTERVALS[targetSemi];
    const tNote = quizNoteName(root.name, root.midi + targetSemi, targetSemi);
    const spanTag = octShift > 0 ? " + 1 Oct" : "";
    const fb = $("eqFeedback");
    fb.className = "quiz-feedback " + (correct ? "correct" : "wrong");
    if (correct) {
      fb.innerHTML = `<span>✓ Correct! ${ansIv.name} (${ansIv.sym} · ${tNote}${spanTag})</span><span class="quiz-subhint">Tap any interval to A/B compare, or Next →</span>`;
    } else {
      const pickedIv = Theory.DRILL_INTERVALS[semi];
      fb.innerHTML = `<span>✗ You picked ${pickedIv.sym} — it was <strong>${ansIv.name} (${ansIv.sym} · ${tNote}${spanTag})</strong></span><span class="quiz-subhint">Tap ${pickedIv.sym} and ${ansIv.sym} to compare!</span>`;
    }
    renderQuizButtons();
    renderFretboard();
    if (state.eqResolve) {
      audio.playIntervalResolution(root.midi, targetSemi, octShift);
    } else {
      audio.stopDrillAudio();
    }
  }

  // --- 2.5 Chord-Tone Ear Quiz (Hear a degree over sustained I7 or i7 harmony) ---
  function pickChordToneRoot() {
    const map = Theory.QUIZ_ROOTS;
    if (state.ctKeyChoice === "random") {
      const list = Object.values(map);
      return list[Math.floor(Math.random() * list.length)];
    }
    return map[state.ctKeyChoice] || map.A;
  }

  function buildChordToneChordObj(rootName, chordType) {
    return Theory.buildChordToneQuizChord(rootName, chordType);
  }

  function chordToneTargetMidi(chordObj, semi) {
    return Theory.chordToneQuizTargetMidi(chordObj.rootPc, semi);
  }

  function renderChordToneButtons() {
    const grid = $("ctButtonsGrid");
    if (!grid) return;
    grid.innerHTML = "";
    const semis =
      (Theory.CT_POOLS[state.ctChordType] && Theory.CT_POOLS[state.ctChordType][state.ctPool]) ||
      Theory.CT_POOLS.dom7.blues;
    semis.forEach((semi) => {
      const deg = Theory.CT_DEGREES[semi];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-btn";
      if (state.ctAnswered && state.ctCur) {
        if (semi === state.ctCur.semi) btn.classList.add("is-correct");
        else if (semi === state.ctPickedSemi) btn.classList.add("is-wrong");
        if (semi === state.ctCompareSemi) btn.classList.add("is-comparing");
      }
      btn.innerHTML = `<span class="q-sym">${deg.sym}</span><span class="q-name">${deg.name}</span>`;
      btn.addEventListener("click", () => onChordToneGuess(semi));
      grid.appendChild(btn);
    });
    const chordLbl = state.ctCur
      ? state.ctCur.chordObj.name
      : state.ctKeyChoice === "random"
        ? (state.ctChordType === "min7" ? "i7" : "I7")
        : `${state.ctKeyChoice}${state.ctChordType === "min7" ? "m7" : "7"}`;
    $("ctChordBtn").textContent = `♪ Hear ${chordLbl}`;
    const pct = state.ctScoreTot ? Math.round((state.ctScoreOk / state.ctScoreTot) * 100) : 0;
    $("ctScore").textContent = state.ctScoreTot ? `${state.ctScoreOk} / ${state.ctScoreTot} (${pct}%)` : "0 / 0";
  }

  function startNewChordToneQuestion(playMode) {
    audio.ensureContext();
    const semis =
      (Theory.CT_POOLS[state.ctChordType] && Theory.CT_POOLS[state.ctChordType][state.ctPool]) ||
      Theory.CT_POOLS.dom7.blues;
    let semi = semis[Math.floor(Math.random() * semis.length)];
    if (state.ctCur && semis.length > 1 && semi === state.ctCur.semi) {
      semi = semis[(semis.indexOf(semi) + 1 + Math.floor(Math.random() * (semis.length - 1))) % semis.length];
    }
    const root = pickChordToneRoot();
    const chordObj = buildChordToneChordObj(root.name, state.ctChordType);
    const targetMidi = chordToneTargetMidi(chordObj, semi);
    state.ctCur = { root, chordObj, chordType: state.ctChordType, semi, targetMidi };
    state.ctAnswered = false;
    state.ctPickedSemi = null;
    state.ctCompareSemi = null;

    const poolLbl = state.ctPool === "core" ? "Core 4" : "Blues Palette (8)";
    const fb = $("ctFeedback");
    fb.className = "quiz-feedback";
    fb.innerHTML = `<span>Listen to the note over <strong>${chordObj.name}</strong> — tap its chord degree</span><span class="quiz-subhint">${chordObj.name} · ${poolLbl}</span>`;
    renderChordToneButtons();
    renderFretboard();
    audio.playChordToneQuiz(chordObj, targetMidi, playMode || "sequential");
  }

  function onChordToneGuess(semi) {
    audio.ensureContext();
    if (!state.ctCur) {
      startNewChordToneQuestion();
      return;
    }
    const { root, chordObj, chordType, semi: targetSemi, targetMidi } = state.ctCur;
    if (state.ctAnswered) {
      state.ctCompareSemi = semi;
      const deg = Theory.CT_DEGREES[semi];
      const cmpMidi = chordToneTargetMidi(chordObj, semi);
      const tNote = quizNoteName(root.name, cmpMidi, semi);
      $("ctFeedback").innerHTML =
        `<span>Comparing: <strong>${deg.name} (${deg.sym} · ${tNote})</strong> over ${chordObj.name}</span><span class="quiz-subhint">Tap Next → when ready</span>`;
      audio.playChordToneQuiz(chordObj, cmpMidi, false);
      renderChordToneButtons();
      renderFretboard();
      return;
    }
    state.ctAnswered = true;
    state.ctPickedSemi = semi;
    state.ctScoreTot++;
    const correct = semi === targetSemi;
    if (correct) state.ctScoreOk++;
    const ansDeg = Theory.CT_DEGREES[targetSemi];
    const tNote = quizNoteName(root.name, targetMidi, targetSemi);
    const fb = $("ctFeedback");
    fb.className = "quiz-feedback " + (correct ? "correct" : "wrong");
    if (correct) {
      fb.innerHTML = `<span>✓ Correct! ${ansDeg.name} (${ansDeg.sym} · ${tNote}) over ${chordObj.name}</span><span class="quiz-subhint">Tap any degree to A/B compare, or Next →</span>`;
    } else {
      const pickedDeg = Theory.CT_DEGREES[semi];
      fb.innerHTML = `<span>✗ You picked ${pickedDeg.sym} — it was <strong>${ansDeg.name} (${ansDeg.sym} · ${tNote})</strong> over ${chordObj.name}</span><span class="quiz-subhint">Tap ${pickedDeg.sym} and ${ansDeg.sym} to compare!</span>`;
    }
    renderChordToneButtons();
    renderFretboard();
    if (state.ctResolve) {
      const resSteps = chordType === "min7" ? ansDeg.resMin : ansDeg.resDom;
      audio.playChordToneResolution(chordObj, targetMidi - targetSemi, resSteps);
    } else {
      audio.stopDrillAudio();
    }
  }

  function buildDrillFretboardPayload() {
    const markers = [];
    let highlightStringIdx = -1;

    if (state.activeDrill === "onenote") {
      const note = state.onRunning && state.onVisualNote ? state.onVisualNote : currentOneNote();
      const pc = Theory.DRILL_NOTE_PC[note];
      highlightStringIdx = state.onRunning && state.onVisualPauseSec === 0 ? state.onVisualStrIdx : -1;
      if (state.onGuide === "show") {
        getOneNoteDisplayStrings().forEach((si) => {
          const fret = fretForNoteOnString(pc, Theory.STRINGS[si].openMidi);
          const isAct = si === highlightStringIdx;
          markers.push({
            stringIndex: si,
            fret,
            label: note,
            color: isAct ? "#f59e0b" : "#38bdf8",
            textColor: "#0b1120",
            pulse: isAct,
          });
        });
      } else if (state.onGuide === "flash" && highlightStringIdx >= 0) {
        const fret = fretForNoteOnString(pc, Theory.STRINGS[highlightStringIdx].openMidi);
        markers.push({
          stringIndex: highlightStringIdx,
          fret,
          label: note,
          color: "#f59e0b",
          textColor: "#0b1120",
          pulse: true,
        });
      }
    } else if (state.activeDrill === "shapes" && state.shCur) {
      const c = state.shCur;
      markers.push({
        stringIndex: c.rStr,
        fret: c.rFret,
        label: "R",
        color: "#f59e0b",
        textColor: "#140d00",
        pulse: !c.revealed,
      });
      if (c.revealed) {
        c.targets.forEach((t) => {
          markers.push({
            stringIndex: t.stringIndex,
            fret: t.fret,
            label: c.iv.sym,
            color: "#10b981",
            textColor: "#042117",
            pulse: true,
          });
        });
      }
    } else if (state.activeDrill === "findear" && state.feCur) {
      const c = state.feCur;
      if (!c.revealed && state.feStringHint && c.hintStringIndex >= 0) {
        highlightStringIdx = c.hintStringIndex;
      } else if (c.revealed) {
        c.spots.forEach((sp) => {
          const isHinted = Boolean(state.feStringHint && sp.stringIndex === c.hintStringIndex);
          markers.push({
            stringIndex: sp.stringIndex,
            fret: sp.fret,
            label: c.name,
            color: isHinted ? "#f59e0b" : "#10b981",
            textColor: isHinted ? "#140d00" : "#042117",
            pulse: true,
          });
        });
      }
    } else if (state.activeDrill === "earquiz" && state.eqCur && state.eqAnswered) {
      const { root, semi, octShift } = state.eqCur;
      const showSemi = state.eqCompareSemi !== null ? state.eqCompareSemi : semi;
      const color = state.eqCompareSemi !== null ? "#38bdf8" : "#10b981";
      const tMidi = root.midi + showSemi + (octShift || 0);
      markers.push({
        stringIndex: root.stringIndex,
        fret: root.fret,
        label: "R",
        color: "#f59e0b",
        textColor: "#140d00",
      });
      let best = null;
      for (let si = root.stringIndex; si >= 0; si--) {
        const f = tMidi - Theory.STRINGS[si].openMidi;
        if (f >= 0 && f <= 12) {
          const dist = Math.abs(f - root.fret) + (si === root.stringIndex ? 0.5 : 0);
          if (!best || dist < best.dist) best = { stringIndex: si, fret: f, dist };
        }
      }
      if (best) {
        markers.push({
          stringIndex: best.stringIndex,
          fret: best.fret,
          label: Theory.DRILL_INTERVALS[showSemi].sym,
          color,
          textColor: "#041b29",
          pulse: true,
        });
      }
    } else if (state.activeDrill === "chordtone" && state.ctCur && state.ctAnswered) {
      const { chordObj, semi } = state.ctCur;
      const showSemi = state.ctCompareSemi !== null ? state.ctCompareSemi : semi;
      const color = state.ctCompareSemi !== null ? "#38bdf8" : "#10b981";
      const tMidi = chordToneTargetMidi(chordObj, showSemi);
      const rMidi = tMidi - (showSemi === 0 ? 12 : showSemi);
      // Find best ergonomic (Root, Target) pair on frets 0..12
      let bestPair = null;
      for (let rsi = 5; rsi >= 1; rsi--) {
        const rf = rMidi - Theory.STRINGS[rsi].openMidi;
        if (rf < 0 || rf > 12) continue;
        for (let tsi = rsi; tsi >= 0; tsi--) {
          const tf = tMidi - Theory.STRINGS[tsi].openMidi;
          if (tf < 0 || tf > 12) continue;
          const dist = Math.abs(tf - rf) + Math.abs(rf - 5) * 0.2 + (tsi === rsi ? 0.6 : 0);
          if (!bestPair || dist < bestPair.dist) {
            bestPair = { rsi, rf, tsi, tf, dist };
          }
        }
      }
      if (bestPair) {
        markers.push({
          stringIndex: bestPair.rsi,
          fret: bestPair.rf,
          label: "R",
          color: "#f59e0b",
          textColor: "#140d00",
        });
        markers.push({
          stringIndex: bestPair.tsi,
          fret: bestPair.tf,
          label: Theory.CT_DEGREES[showSemi].sym,
          color,
          textColor: "#041b29",
          pulse: true,
        });
      }
    }

    const sig =
      state.activeDrill +
      "|" +
      highlightStringIdx +
      "|" +
      markers.map((m) => `${m.stringIndex}:${m.fret}:${m.label}:${m.color}:${m.pulse ? 1 : 0}`).join(",");
    return { markers, highlightStringIdx, sig };
  }

  function switchDrillSubmode(id) {
    stopDrill();
    audio.stopDrillAudio();
    state.activeDrill = id;
    $("drillSwitcher")
      .querySelectorAll(".drill-pill")
      .forEach((b) => b.classList.toggle("active", b.dataset.drill === id));
    ["onenote", "shapes", "findear", "earquiz", "chordtone"].forEach((k) => {
      $(`cfg-${k}`).classList.toggle("hidden", k !== id);
      $(`stage-${k}`).classList.toggle("hidden", k !== id);
    });
    if (id === "onenote") {
      state.onDeck = buildOneNoteDeck();
      state.onDeckIdx = 0;
      syncOneNoteModeUi();
      $("onMain").innerHTML = `Ready — press <span class="hl-green">Start</span> to find every <span class="hl-amber">${currentOneNote()}</span>`;
      renderOneNoteStage();
    } else if (id === "shapes") {
      syncShapesModeUi();
      renderFretboard();
    } else if (id === "findear") {
      syncFindEarModeUi();
      renderFretboard();
    } else if (id === "earquiz") {
      renderQuizButtons();
      renderFretboard();
    } else if (id === "chordtone") {
      renderChordToneButtons();
      renderFretboard();
    } else {
      renderFretboard();
    }
    renderShortcutsPopover();
  }

  // ===== TAB 4: SCALES & ARPEGGIOS =====
  function stopScalesSweep() {
    state.scalesSweepTimers.forEach((id) => window.clearTimeout(id));
    state.scalesSweepTimers = [];
    state.scalesSweepKey = null;
    audio.stopDrillAudio();
  }

  function getActiveScaleOrArp() {
    return state.scalesSubmode === "arps"
      ? Theory.ARPEGGIOS[state.arpsId] || Theory.ARPEGGIOS.dom7_blues
      : Theory.SCALES[state.scalesId] || Theory.SCALES.minor_pent;
  }

  function buildScalesFretboardPayload() {
    const isArp = state.scalesSubmode === "arps";
    const k = Theory.ALL_12_KEYS[state.scalesKey] || Theory.ALL_12_KEYS.A;
    const itemId = isArp ? state.arpsId : state.scalesId;
    const item = getActiveScaleOrArp();
    const useFlats = Theory.shouldUseFlatsForScaleOrArp(state.scalesKey, itemId, item);
    const noteNames = useFlats ? Theory.FLAT_NAMES : Theory.SHARP_NAMES;
    const roleMap = new Map(item.intervals);
    const addedSet = new Set(item.added || []);
    const hasAdded = addedSet.size > 0;
    const box = state.scalesBox;

    let activeInsts = [];
    let prevInsts = [];
    let nextInsts = [];
    if (box > 0) {
      activeInsts = Theory.computeBoxInstances(k.pc, item, box, isArp);
      if (state.scalesShowPrev) {
        const pb = box === 1 ? 5 : box - 1;
        prevInsts = Theory.computeBoxInstances(k.pc, item, pb, isArp).filter((p) =>
          activeInsts.some((a) => p.maxF <= a.maxF && p.maxF >= a.minF - 1)
        );
      }
      if (state.scalesShowNext) {
        const nb = box === 5 ? 1 : box + 1;
        nextInsts = Theory.computeBoxInstances(k.pc, item, nb, isArp).filter((n) =>
          activeInsts.some((a) => n.minF >= a.minF && n.minF <= a.maxF + 1)
        );
      }
    }

    const primaryNotes = new Set();
    activeInsts.forEach((inst) => inst.notes.forEach((x) => primaryNotes.add(x)));
    const neighborInsts = [...prevInsts, ...nextInsts];
    const neighborNotes = new Set();
    neighborInsts.forEach((inst) => inst.notes.forEach((x) => neighborNotes.add(x)));

    const ghostSet = new Set();
    if (isArp && state.arpGhostScale) {
      const parentPent = item.family === "major" ? Theory.SCALES.major_pent : Theory.SCALES.minor_pent;
      if (box === 0) {
        const pentPcs = new Set(parentPent.intervals.map(([semi]) => (k.pc + semi) % 12));
        Theory.STRINGS.forEach((s) => {
          for (let f = 0; f <= Theory.MAX_FRET; f++) {
            if (pentPcs.has((s.openMidi + f) % 12)) ghostSet.add(`${s.index}:${f}`);
          }
        });
      } else {
        const gInsts = Theory.computeBoxInstances(k.pc, parentPent, box, false);
        gInsts.forEach((inst) => inst.notes.forEach((x) => ghostSet.add(x)));
      }
    }

    // Collect primary visible notes for Play Scale / Play Arp sweep
    const strAllowed =
      isArp && state.arpStringSet !== "all"
        ? {
            gbe: new Set([0, 1, 2]),
            dgb: new Set([1, 2, 3]),
            adg: new Set([2, 3, 4]),
            ead: new Set([3, 4, 5]),
          }[state.arpStringSet] || new Set([0, 1, 2, 3, 4, 5])
        : new Set([0, 1, 2, 3, 4, 5]);
    const visible = [];
    for (const s of Theory.STRINGS) {
      if (!strAllowed.has(s.index)) continue;
      for (let f = 0; f <= Theory.MAX_FRET; f++) {
        const semi = ((s.openMidi + f) % 12 - k.pc + 12) % 12;
        if (!roleMap.has(semi)) continue;
        const keyStr = `${s.index}:${f}`;
        if (box === 0 || primaryNotes.has(keyStr)) {
          visible.push({ keyStr, midi: s.openMidi + f, fret: f });
        }
      }
    }
    state.scalesVisibleNotes = visible;

    const sig = [
      state.scalesSubmode,
      state.scalesKey,
      isArp ? state.arpsId : state.scalesId,
      box,
      state.scalesLabel,
      state.scalesHideOutside ? 1 : 0,
      state.scalesShowPrev ? 1 : 0,
      state.scalesShowNext ? 1 : 0,
      state.scalesHighlightAdded ? 1 : 0,
      state.arpStringSet,
      state.arpGhostScale ? 1 : 0,
      state.scalesSweepKey || "",
    ].join(":");

    return {
      isArp,
      keyPc: k.pc,
      noteNames,
      roleMap,
      addedSet,
      hasAdded,
      box,
      activeInsts,
      prevInsts,
      nextInsts,
      neighborInsts,
      primaryNotes,
      neighborNotes,
      ghostSet,
      hideOutside: state.scalesHideOutside,
      highlightAdded: state.scalesHighlightAdded,
      labelMode: state.scalesLabel,
      stringSet: isArp ? state.arpStringSet : "all",
      activeSweepKey: state.scalesSweepKey,
      sig,
    };
  }

  function renderScalesInfoAndControls() {
    const isArp = state.scalesSubmode === "arps";
    const k = Theory.ALL_12_KEYS[state.scalesKey] || Theory.ALL_12_KEYS.A;
    const itemId = isArp ? state.arpsId : state.scalesId;
    const item = getActiveScaleOrArp();
    const useFlats = Theory.shouldUseFlatsForScaleOrArp(state.scalesKey, itemId, item);
    const noteNames = useFlats ? Theory.FLAT_NAMES : Theory.SHARP_NAMES;
    const noteForSemi = (semi) => noteNames[(k.pc + semi) % 12];
    const addedSet = new Set(item.added || []);
    const hasAdded = addedSet.size > 0;
    const isFull = state.scalesBox === 0;

    $("scaleSelectWrap").classList.toggle("hidden", isArp);
    $("arpSelectWrap").classList.toggle("hidden", !isArp);
    $("scaleHlWrap").classList.toggle("hidden", isArp);
    $("arpStringsWrap").classList.toggle("hidden", !isArp);
    $("scalesSweepBtn").textContent = isArp ? "♪ Play Arp" : "♪ Play Scale";

    $("chkScalesHideOut").disabled = isFull;
    $("scalesHideChip").classList.toggle("chip-disabled", isFull);
    $("chkScalesPrevBox").disabled = isFull;
    $("scalesPrevChip").classList.toggle("chip-disabled", isFull);
    $("chkScalesNextBox").disabled = isFull;
    $("scalesNextChip").classList.toggle("chip-disabled", isFull);
    $("chkHighlightAdded").disabled = !hasAdded;
    $("hlAddedChip").classList.toggle("chip-disabled", !hasAdded);

    const isVamp = state.scalesBacking === "vamp";
    $("scalesFeelWrap").style.opacity = isVamp ? "1" : "0.4";
    $("scalesBpmWrap").style.opacity = isVamp ? "1" : "0.4";

    const payload = buildScalesFretboardPayload();
    state.scalesCachedPayload = payload;

    $("scaleNameBadge").textContent = `${state.scalesKey} ${item.name}`;
    const strLabel =
      isArp && state.arpStringSet !== "all"
        ? ` · ${state.arpStringSet.toUpperCase().split("").join("-")}`
        : "";
    if (isFull) {
      $("scaleBoxPill").textContent = `Full Neck · Frets 0–17${strLabel}`;
    } else {
      const spans = payload.activeInsts.map((i) => `${i.minF}–${i.maxF}`).join(" & ");
      const parts = [];
      if (payload.prevInsts.length) parts.push(`Box ${state.scalesBox === 1 ? 5 : state.scalesBox - 1}`);
      parts.push(`Box ${state.scalesBox}`);
      if (payload.nextInsts.length) parts.push(`Box ${state.scalesBox === 5 ? 1 : state.scalesBox + 1}`);
      $("scaleBoxPill").textContent = `${parts.join(" + ")} · Frets ${spans}${strLabel}`;
    }

    const pillsHost = $("scaleNotePills");
    pillsHost.innerHTML = "";
    item.intervals.forEach(([semi, role]) => {
      const isAdd = hasAdded && (isArp || state.scalesHighlightAdded) && addedSet.has(semi);
      const col = isAdd ? TAB_ROLE_COLORS.added : (TAB_ROLE_COLORS[role] || TAB_ROLE_COLORS.other);
      const pill = document.createElement("span");
      pill.className = "note-pill" + (isAdd ? " is-added" : "");
      pill.innerHTML = `<span class="np-note">${noteForSemi(semi)}</span><span class="np-deg" style="background:${col.fill};color:${col.text}">${role}</span>`;
      pillsHost.appendChild(pill);
    });

    $("scaleVampBadge").innerHTML = isVamp
      ? `Vamp: <strong>${state.scalesKey}${item.vampSuffix}</strong>`
      : `Drone: <strong>${state.scalesKey} + 5th</strong>`;
    $("scaleDescLine").innerHTML = `${item.desc(noteForSemi)} <span class="rel-tag">(${item.rel(k.pc)})</span>`;

    // Live-update running Vamp / Drone seamlessly without stopping!
    if (state.mode === "scales" && audio.isPlaying) {
      if (audio.playbackKind === "vamp") {
        audio.updateVampBar(Theory.buildVampBarObj(state.scalesKey, item.vampQuality));
      } else if (audio.playbackKind === "drone") {
        audio.updateDroneRoot(k.pc);
      }
    }

    syncLegend();
    renderFretboard();
  }

  function playScalesSweep() {
    audio.ensureContext();
    stopScalesSweep();
    if (!state.scalesVisibleNotes.length) buildScalesFretboardPayload();
    const byMidi = new Map();
    const sorted = [...state.scalesVisibleNotes].sort((a, b) => a.midi - b.midi || a.fret - b.fret);
    sorted.forEach((n) => {
      if (!byMidi.has(n.midi)) byMidi.set(n.midi, n);
    });
    const asc = [...byMidi.values()].slice(0, 16);
    if (!asc.length) return;
    const desc = asc.slice(0, -1).reverse();
    const seq = [...asc, ...desc];
    const stepSec = state.scalesSubmode === "arps" ? 0.26 : 0.21;
    const baseTime = audio.ctx.currentTime + 0.04;
    const latMs = audio._outputLatencyMs();

    // v12: Schedule audio notes sample-accurately on Web Audio clock; keep timers only for spotlight ring
    seq.forEach((n, idx) => {
      const noteTime = baseTime + idx * stepSec;
      audio.playDrillNoteAt(n.midi, noteTime, 0.5, 0.9);
      const visDelay = Math.max(0, (noteTime - audio.ctx.currentTime) * 1000 + latMs);
      state.scalesSweepTimers.push(
        window.setTimeout(() => {
          if (state.mode !== "scales") return;
          state.scalesSweepKey = n.keyStr;
          renderFretboard();
        }, visDelay)
      );
    });
    const endDelay = Math.max(0, (baseTime + seq.length * stepSec - audio.ctx.currentTime) * 1000 + latMs + 240);
    state.scalesSweepTimers.push(
      window.setTimeout(() => {
        state.scalesSweepKey = null;
        if (state.mode === "scales") renderFretboard();
      }, endDelay)
    );
  }

  function stopScalesBacking() {
    audio.stop();
    stopScalesSweep();
    releaseWakeLock();
    $("scalesPlayBtn").textContent = "▶ Play";
    $("scalesPlayBtn").classList.remove("playing");
    syncMobileControlsBar();
  }

  function toggleScalesPlay() {
    if (state.mode !== "scales") return;
    if (audio.isPlaying) {
      stopScalesBacking();
      return;
    }
    const k = Theory.ALL_12_KEYS[state.scalesKey] || Theory.ALL_12_KEYS.A;
    const item = getActiveScaleOrArp();
    if (state.scalesBacking === "drone") {
      audio.startDrone(k.pc);
    } else {
      audio.startVamp({
        barObj: Theory.buildVampBarObj(state.scalesKey, item.vampQuality),
        feel: state.scalesFeel,
        bpm: state.scalesBpm,
      });
    }
    requestWakeLock();
    $("scalesPlayBtn").textContent = "■ Stop";
    $("scalesPlayBtn").classList.add("playing");
    syncMobileControlsBar();
  }

  // ===== MODE SWITCHING (JAM | DRILL | LICK | SCALES) =====
  function switchMode(newMode) {
    if (state.mode === newMode) return;
    if (audio.isPlaying) {
      if (state.mode === "lick") stopLickPlayback();
      else if (state.mode === "scales") stopScalesBacking();
      else if (state.mode === "drill") stopDrill();
      else togglePlay();
    }
    stopScalesSweep();
    if (state.drillRunning || state.feRepeatTimerId !== null) stopDrill();
    audio.stopDrillAudio();
    cancelLoopRangePick();
    $("shortcutsWrap").classList.remove("open");

    state.mode = newMode;
    const isJam = newMode === "jam";
    const isDrill = newMode === "drill";
    const isLick = newMode === "lick";
    const isScales = newMode === "scales";

    $("tabJam").classList.toggle("active", isJam);
    $("tabJam").setAttribute("aria-selected", String(isJam));
    $("tabDrill").classList.toggle("active", isDrill);
    $("tabDrill").setAttribute("aria-selected", String(isDrill));
    $("tabLicks").classList.toggle("active", isLick);
    $("tabLicks").setAttribute("aria-selected", String(isLick));
    $("tabScales").classList.toggle("active", isScales);
    $("tabScales").setAttribute("aria-selected", String(isScales));

    $("jamControls").classList.toggle("hidden", !isJam);
    $("progressionSection").classList.toggle("hidden", !isJam);
    $("drillNavSection").classList.toggle("hidden", !isDrill);
    $("drillControls").classList.toggle("hidden", !isDrill);
    $("drillStageSection").classList.toggle("hidden", !isDrill);
    $("licksControls").classList.toggle("hidden", !isLick);
    $("lickTabSection").classList.toggle("hidden", !isLick);
    $("scalesControls").classList.toggle("hidden", !isScales);
    $("scaleInfoSection").classList.toggle("hidden", !isScales);

    if (!isJam && state.hideFretboard) {
      state.hideFretboard = false;
      $("chkHideFretboard").checked = false;
      $("earModeCurtain").classList.add("hidden");
    }

    if (isLick && !state.lickData) {
      populateLickSelect();
      loadSelectedLick(true);
    }

    if (isDrill) {
      switchDrillSubmode(state.activeDrill);
    } else if (isScales) {
      renderScalesInfoAndControls();
    }

    syncMobileControlsBar();
    syncLegend();
    renderFretboard();
    renderBassView();
    if (isJam) scrollFretboardToClamp(false);
  }

  // ===== INITIALIZATION =====
  function initFretSelects() {
    const minSel = $("minFretSelect");
    const maxSel = $("maxFretSelect");
    for (let f = 0; f <= Theory.MAX_FRET; f++) {
      const o1 = document.createElement("option");
      o1.value = String(f);
      o1.textContent = `Fret ${f}`;
      minSel.appendChild(o1);

      const o2 = document.createElement("option");
      o2.value = String(f);
      o2.textContent = `Fret ${f}`;
      maxSel.appendChild(o2);
    }
    syncClampControls();
    syncHideOthersToggle();
  }

  function bindEvents() {
    $("tabJam").addEventListener("click", () => switchMode("jam"));
    $("tabDrill").addEventListener("click", () => switchMode("drill"));
    $("tabLicks").addEventListener("click", () => switchMode("lick"));
    $("tabScales").addEventListener("click", () => switchMode("scales"));

    // Global Shortcuts popover click toggle
    $("shortcutsBtn").addEventListener("click", (ev) => {
      ev.stopPropagation();
      const wrap = $("shortcutsWrap");
      const open = wrap.classList.toggle("open");
      $("shortcutsBtn").setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", (ev) => {
      const wrap = $("shortcutsWrap");
      if (wrap && wrap.classList.contains("open") && !wrap.contains(ev.target)) {
        wrap.classList.remove("open");
        $("shortcutsBtn").setAttribute("aria-expanded", "false");
      }
    });

    // --- Tab 1: Jam Controls ---
    $("keyGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.keyName = btn.dataset.key;
      setSegmentedActive("keyGroup", "key", state.keyName);

      const def = Theory.BLUES_KEYS[state.keyName].defaultClamp;
      state.clampMin = def.min;
      state.clampMax = def.max;
      syncClampControls();

      rebuildProgression();
      scrollFretboardToClamp(false);
    });

    $("styleSelect").addEventListener("change", (ev) => {
      state.styleId = ev.target.value;
      const style = Theory.BLUES_STYLES[state.styleId] || Theory.BLUES_STYLES.classic;
      if (style.hasExtensions) {
        state.showExtensions = true;
      } else if (!styleSupportsExtensions(style)) {
        state.showExtensions = false;
      }
      $("chkExtensions").checked = state.showExtensions;
      rebuildProgression();
    });

    $("feelGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.feel = btn.dataset.feel;
      audio.feel = state.feel;
      setSegmentedActive("feelGroup", "feel", state.feel);
      renderBassView();
    });

    $("bpmSlider").addEventListener("input", (ev) => {
      state.bpm = Number(ev.target.value);
      $("bpmValue").textContent = String(state.bpm);
      audio.bpm = state.bpm;
    });

    $("chkCountIn").addEventListener("change", (ev) => {
      state.countIn = ev.target.checked;
      audio.countInEnabled = state.countIn;
    });

    $("playBtn").addEventListener("click", togglePlay);
    $("resetBtn").addEventListener("click", resetToBarOne);
    $("clearLoopBtn").addEventListener("click", clearBarLoop);
    $("hearChordBtn").addEventListener("click", auditionCurrentChord);

    const loopRangeBtn = $("loopRangeBtn");
    if (loopRangeBtn) {
      loopRangeBtn.addEventListener("click", () => {
        if (state.loopPickStage !== "idle") {
          cancelLoopRangePick();
        } else {
          state.loopPickStage = "start";
          state.loopPickStartIdx = -1;
          syncLoopRangeUi();
          syncBarGridClasses();
        }
      });
    }

    const mobileToggle = $("mobileControlsToggle");
    if (mobileToggle) {
      mobileToggle.addEventListener("click", () => {
        state.mobileControlsCollapsed = !state.mobileControlsCollapsed;
        syncMobileControlsBar();
      });
    }
    const mobileQuickPlay = $("mobileQuickPlayBtn");
    if (mobileQuickPlay) {
      mobileQuickPlay.addEventListener("click", () => {
        if (state.mode === "lick") toggleLickPlay();
        else if (state.mode === "scales") toggleScalesPlay();
        else if (state.mode === "jam") togglePlay();
      });
    }
    const focusViewBtn = $("focusViewBtn");
    if (focusViewBtn) {
      focusViewBtn.addEventListener("click", toggleDesktopFocusView);
    }
    const desktopQuickPlay = $("desktopQuickPlayBtn");
    if (desktopQuickPlay) {
      desktopQuickPlay.addEventListener("click", () => {
        if (state.mode === "lick") toggleLickPlay();
        else if (state.mode === "scales") toggleScalesPlay();
        else if (state.mode === "jam") togglePlay();
      });
    }

    $("focusPromptToggleBtn").addEventListener("click", () => {
      state.focusPromptOpen = !state.focusPromptOpen;
      renderFocusPrompt();
    });
    $("focusPromptNextBtn").addEventListener("click", () => {
      state.focusPromptIndex++;
      renderFocusPrompt();
    });
    $("focusPromptCloseBtn").addEventListener("click", () => {
      state.focusPromptOpen = false;
      renderFocusPrompt();
    });

    $("focusGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.focus = btn.dataset.focus;
      if (state.focus !== "guide") {
        state.lastNonGuideFocus = state.focus;
      }
      setSegmentedActive("focusGroup", "focus", state.focus);
      syncExtensionToggle();
      updateStatusStrip();
      renderFretboard();
    });

    $("stringGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.stringFilter = btn.dataset.strings;
      setSegmentedActive("stringGroup", "strings", state.stringFilter);
      syncHideOthersToggle();
      renderFretboard();
    });

    $("chkHideOthers").addEventListener("change", (ev) => {
      state.hideFilteredStrings = ev.target.checked;
      renderFretboard();
    });

    $("labelGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.labelMode = btn.dataset.label;
      setSegmentedActive("labelGroup", "label", state.labelMode);
      renderFretboard();
      renderBassView();
    });

    // Opt-in Bass Fretboard controls
    $("chkShowBass").addEventListener("change", (ev) => {
      state.showBass = ev.target.checked;
      renderBassView();
    });

    $("bassPosGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.bassPosMode = btn.dataset.bpos;
      setSegmentedActive("bassPosGroup", "bpos", state.bassPosMode);
      renderBassView();
    });

    $("lookaheadGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.lookaheadMode = btn.dataset.lookahead;
      setSegmentedActive("lookaheadGroup", "lookahead", state.lookaheadMode);
      syncLegend();
      updateStatusStrip();
      renderFretboard();
    });

    $("chkPentatonic").addEventListener("change", (ev) => {
      state.showPentatonic = ev.target.checked;
      renderFretboard();
    });

    $("chkExtensions").addEventListener("change", (ev) => {
      state.showExtensions = ev.target.checked;
      syncLegend();
      updateStatusStrip();
      renderFretboard();
    });

    $("chkHideFretboard").addEventListener("change", (ev) => {
      state.hideFretboard = ev.target.checked;
      $("earModeCurtain").classList.toggle("hidden", !state.hideFretboard);
    });

    $("clampPresets").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.clampMin = Number(btn.dataset.min);
      state.clampMax = Number(btn.dataset.max);
      syncClampControls();
      renderFretboard();
      scrollFretboardToClamp(false);
    });

    $("minFretSelect").addEventListener("change", (ev) => {
      const v = Number(ev.target.value);
      state.clampMin = v;
      if (state.clampMax < v) state.clampMax = v;
      syncClampControls();
      renderFretboard();
      scrollFretboardToClamp(false);
    });

    $("maxFretSelect").addEventListener("change", (ev) => {
      const v = Number(ev.target.value);
      state.clampMax = v;
      if (state.clampMin > v) state.clampMin = v;
      syncClampControls();
      renderFretboard();
      scrollFretboardToClamp(false);
    });

    $("chkChords").addEventListener("change", (ev) => { audio.mix.chords = ev.target.checked; });
    $("chkBass").addEventListener("change", (ev) => { audio.mix.bass = ev.target.checked; });
    $("chkDrums").addEventListener("change", (ev) => { audio.mix.drums = ev.target.checked; });
    $("chkClick").addEventListener("change", (ev) => { audio.mix.click = ev.target.checked; });

    // v16: Collapsible Band & Mix Studio Drawer
    const bandMixBtn = $("bandMixToggleBtn");
    const bandMixDrawer = $("bandMixDrawer");
    if (bandMixBtn && bandMixDrawer) {
      bandMixBtn.addEventListener("click", () => {
        const open = bandMixDrawer.classList.toggle("hidden") === false;
        bandMixBtn.classList.toggle("active", open);
        bandMixBtn.setAttribute("aria-expanded", String(open));
        bandMixBtn.textContent = open ? "Band & Mix ▴" : "Band & Mix ▾";
      });
    }
    $("keysToneSelect").addEventListener("change", (ev) => { audio.keysTone = ev.target.value; });
    $("keysStyleSelect").addEventListener("change", (ev) => { audio.keysStyle = ev.target.value; });
    $("bassToneSelect").addEventListener("change", (ev) => { audio.bassTone = ev.target.value; });
    $("bassStyleSelect").addEventListener("change", (ev) => { audio.bassStyle = ev.target.value; });
    $("drumKitSelect").addEventListener("change", (ev) => { audio.drumKit = ev.target.value; });

    const bindVolSlider = (sliderId, valId, key) => {
      const s = $(sliderId);
      const v = $(valId);
      if (!s || !v) return;
      s.addEventListener("input", (ev) => {
        const pct = Number(ev.target.value);
        v.textContent = `${pct}%`;
        audio.volumes[key] = pct / 100;
      });
    };
    bindVolSlider("volChordsSlider", "volChordsVal", "chords");
    bindVolSlider("volBassSlider", "volBassVal", "bass");
    bindVolSlider("volDrumsSlider", "volDrumsVal", "drums");
    bindVolSlider("volClickSlider", "volClickVal", "click");

    $("bandMixResetBtn").addEventListener("click", () => {
      audio.keysTone = "rhodes";
      audio.keysStyle = "comp";
      audio.bassTone = "upright";
      audio.bassStyle = "walk";
      audio.drumKit = "studio";
      audio.volumes = { chords: 1.0, bass: 1.0, drums: 1.0, click: 1.0 };
      $("keysToneSelect").value = "rhodes";
      $("keysStyleSelect").value = "comp";
      $("bassToneSelect").value = "upright";
      $("bassStyleSelect").value = "walk";
      $("drumKitSelect").value = "studio";
      $("volChordsSlider").value = "100"; $("volChordsVal").textContent = "100%";
      $("volBassSlider").value = "100";   $("volBassVal").textContent = "100%";
      $("volDrumsSlider").value = "100";  $("volDrumsVal").textContent = "100%";
      $("volClickSlider").value = "100";  $("volClickVal").textContent = "100%";
    });

    // --- Tab 2: Drills Controls (All 4 Drills) ---
    function bindSegVal(containerId, cb) {
      const el = $(containerId);
      if (!el) return;
      el.addEventListener("click", (ev) => {
        const b = ev.target.closest(".seg-btn");
        if (!b) return;
        el.querySelectorAll(".seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        cb(b.dataset.val);
      });
    }

    $("drillSwitcher").addEventListener("click", (ev) => {
      const b = ev.target.closest(".drill-pill");
      if (b) switchDrillSubmode(b.dataset.drill);
    });

    // 2.1 One Note bindings
    bindSegVal("onOrderSeg", (v) => {
      state.onOrder = v;
      $("onSingleWrap").classList.toggle("hidden", v !== "single");
      $("onPoolWrap").classList.toggle("hidden", v === "single");
      state.onDeck = buildOneNoteDeck();
      state.onDeckIdx = 0;
      state.onSeqPos = -1;
      state.onPauseRemaining = 0;
      renderOneNoteStage();
    });
    bindSegVal("onPoolSeg", (v) => {
      state.onPool = v;
      state.onDeck = buildOneNoteDeck();
      state.onDeckIdx = 0;
      renderOneNoteStage();
    });
    bindSegVal("onSingleSeg", (v) => {
      state.onSingle = v;
      state.onDeck = [v];
      state.onDeckIdx = 0;
      renderOneNoteStage();
    });
    bindSegVal("onStrSetSeg", (v) => {
      state.onStrSet = v;
      state.onSeqPos = -1;
      state.onPauseRemaining = 0;
      renderOneNoteStage();
    });
    bindSegVal("onDirSeg", (v) => {
      state.onDir = v;
      state.onSeqPos = -1;
      renderOneNoteStage();
    });
    bindSegVal("onGuideSeg", (v) => {
      state.onGuide = v;
      renderOneNoteStage();
    });
    $("onSpeedSelect").addEventListener("change", (ev) => {
      state.onSpeedSec = Number(ev.target.value);
      if (state.onRunning && audio.playbackKind === "metronome") {
        audio.setMetronomeIntervalSec(state.onSpeedSec);
      }
    });
    bindSegVal("onModeSeg", (v) => {
      state.onMode = v;
      state.onFinishedManualPass = false;
      syncOneNoteModeUi();
    });
    $("onPauseSelect").addEventListener("change", (ev) => {
      state.onPauseSec = Number(ev.target.value);
      // Apply live on the fly even if currently inside a Note Pause countdown
      if (state.onRunning && state.onPauseRemaining > 0) {
        state.onPauseRemaining = Math.min(state.onPauseRemaining, state.onPauseSec);
        if (state.onPauseRemaining <= 0) {
          audio.pullMetronomeSoon(0.12);
        } else {
          audio.pullMetronomeSoon(Math.min(1.0, state.onPauseRemaining));
        }
      }
    });
    $("onRefNote").addEventListener("change", (ev) => {
      state.onRefNote = ev.target.checked;
    });
    $("onStartBtn").addEventListener("click", () => (state.onRunning ? stopOneNote() : startOneNote()));
    $("onSkipBtn").addEventListener("click", () => {
      const wasRunning = state.onRunning;
      const shouldStartAfter = wasRunning || (state.onMode === "manual" && state.onFinishedManualPass);
      if (wasRunning) stopOneNote(true);
      state.onEpoch++;
      if (state.onOrder !== "single") state.onDeckIdx++;
      state.onSeqPos = -1;
      state.onPauseRemaining = 0;
      state.onVisualNote = null;
      state.onVisualNextNote = null;
      state.onVisualStrIdx = -1;
      state.onVisualPauseSec = 0;
      state.onFinishedManualPass = false;
      if (shouldStartAfter) {
        startOneNote();
      } else {
        $("onMain").innerHTML = `Ready — press <span class="hl-green">Start</span> to find every <span class="hl-amber">${currentOneNote()}</span>`;
        renderOneNoteStage();
      }
    });

    // 2.2 Interval Shapes bindings
    bindSegVal("shPoolSeg", (v) => { state.shPool = v; });
    bindSegVal("shStrSeg", (v) => { state.shStr = v; });
    bindSegVal("shModeSeg", (v) => {
      state.shMode = v;
      syncShapesModeUi();
    });
    bindSegVal("shPaceSeg", (v) => {
      state.shSec = Number(v);
      if (!state.shRunning) $("shTimer").textContent = `${state.shSec.toFixed(1)}s`;
    });
    $("shReplayBtn").addEventListener("click", () => {
      audio.ensureContext();
      if (state.shCur) {
        audio.stopDrillAudio();
        audio.playDrillNote(state.shCur.rMidi, 0, 0.9, 0.95);
      } else {
        nextShapePrompt(false);
      }
    });
    $("shStartBtn").addEventListener("click", () => {
      if (state.shRunning) stopShapes();
      else {
        state.shRunning = true;
        $("shStartBtn").textContent = "■ Stop";
        $("shStartBtn").classList.add("playing");
        updateDrillRunningFlag();
        nextShapePrompt(true);
      }
    });
    $("shNextBtn").addEventListener("click", () => nextShapePrompt(state.shMode === "auto" && state.shRunning));
    $("shRevealBtn").addEventListener("click", revealShapeNow);

    // 2.3 Find by Ear bindings
    bindSegVal("fePoolSeg", (v) => { state.fePool = v; });
    bindSegVal("feModeSeg", (v) => {
      state.feMode = v;
      syncFindEarModeUi();
    });
    bindSegVal("fePaceSeg", (v) => {
      state.feSec = Number(v);
      if (!state.feRunning) $("feTimer").textContent = `${state.feSec.toFixed(1)}s`;
    });
    $("feAutoRepeat").addEventListener("change", (ev) => {
      state.feAutoRepeat = ev.target.checked;
      if (!state.feAutoRepeat) {
        window.clearInterval(state.feRepeatTimerId);
        state.feRepeatTimerId = null;
      } else {
        restartFindEarRepeatTimer();
      }
    });
    $("feStringHint").addEventListener("change", (ev) => {
      state.feStringHint = ev.target.checked;
      syncFindEarModeUi();
      if (state.feCur && !state.feCur.revealed) {
        const hs = state.feCur.hintStringIndex >= 0 ? Theory.STRINGS[state.feCur.hintStringIndex] : null;
        const lbl = hs ? (hs.index === 5 ? "Low E" : hs.index === 0 ? "High e" : hs.label) : "";
        $("feMain").innerHTML = state.feStringHint && lbl
          ? `Hunting by ear on the <span class="hl-amber">${lbl} string</span>… <span class="hl-blue">(exact octave, frets 0–12)</span>`
          : `Hunting by ear… <span class="hl-blue">(exact octave spots on frets 0–12)</span>`;
      }
      renderFretboard();
    });
    bindSegVal("feHintBiasSeg", (v) => {
      state.feHintBias = v;
      if (state.feCur && !state.feCur.revealed) {
        state.feCur.hintStringIndex = pickFindEarHintString(state.feCur.spots, state.feHintBias);
        if (state.feStringHint) {
          const hs = state.feCur.hintStringIndex >= 0 ? Theory.STRINGS[state.feCur.hintStringIndex] : null;
          const lbl = hs ? (hs.index === 5 ? "Low E" : hs.index === 0 ? "High e" : hs.label) : "";
          $("feMain").innerHTML = `Hunting by ear on the <span class="hl-amber">${lbl} string</span>… <span class="hl-blue">(exact octave, frets 0–12)</span>`;
        }
        renderFretboard();
      }
    });
    $("feStartBtn").addEventListener("click", () => {
      if (state.feRunning) stopFindEar();
      else {
        state.feRunning = true;
        $("feStartBtn").textContent = "■ Stop";
        $("feStartBtn").classList.add("playing");
        updateDrillRunningFlag();
        nextFindEar(true);
      }
    });
    $("feNextBtn").addEventListener("click", () => nextFindEar(state.feMode === "auto" && state.feRunning));
    $("feRevealBtn").addEventListener("click", revealFindEarNow);
    $("feReplayBtn").addEventListener("click", () => {
      if (state.feCur) {
        audio.stopDrillAudio();
        audio.playDrillNote(state.feCur.midi, 0, 1.35, 1.0);
        restartFindEarRepeatTimer();
      } else {
        nextFindEar(false);
      }
    });

    // 2.4 Interval Ear Quiz bindings
    bindSegVal("eqLevelSeg", (v) => {
      state.eqLevel = v;
      state.eqCur = null;
      state.eqAnswered = false;
      renderQuizButtons();
      renderFretboard();
    });
    $("eqRootSelect").addEventListener("change", (ev) => {
      state.eqRootChoice = ev.target.value;
      state.eqCur = null;
      state.eqAnswered = false;
      const lbl = state.eqRootChoice === "random" ? "Random Root" : `Fixed Root ${state.eqRootChoice}`;
      const fb = $("eqFeedback");
      fb.className = "quiz-feedback";
      fb.innerHTML = `<span>Tap <strong>♪ Play Interval</strong> (or <strong>Next →</strong>) to hear an interval</span><span class="quiz-subhint">${lbl}</span>`;
      renderQuizButtons();
      renderFretboard();
    });
    bindSegVal("eqPlaySeg", (v) => {
      state.eqPlay = v;
      const dw = $("eqDirWrap");
      dw.style.opacity = v === "harmonic" ? "0.42" : "1";
      dw.style.pointerEvents = v === "harmonic" ? "none" : "";
    });
    bindSegVal("eqDirSeg", (v) => {
      state.eqDir = v;
      if (state.eqCur) {
        const nextDir = v === "mixed" ? (Math.random() < 0.5 ? "up" : "down") : v;
        state.eqCur.dir = nextDir;
        if (!state.eqAnswered) {
          const dirTag =
            state.eqPlay === "harmonic"
              ? "Harmonic"
              : nextDir === "down"
                ? "Down (Target → Root)"
                : "Up (Root → Target)";
          const spanTag = state.eqCur.octShift > 0 ? " · +1 Oct" : "";
          $("eqFeedback").innerHTML =
            `<span>Listen and tap the interval you heard</span><span class="quiz-subhint">Root: ${state.eqCur.root.name} · ${dirTag}${spanTag}</span>`;
        }
        audio.playQuizInterval(state.eqCur.root.midi, state.eqCur.semi, state.eqPlay, state.eqCur.dir, state.eqCur.octShift);
      }
    });
    bindSegVal("eqSpanSeg", (v) => {
      state.eqSpan = v;
      if (state.eqCur) {
        const nextOct = v === "plus1" ? 12 : v === "mixed" ? (Math.random() < 0.5 ? 12 : 0) : 0;
        const map = nextOct > 0 ? Theory.QUIZ_ROOTS_LOW : Theory.QUIZ_ROOTS;
        state.eqCur.octShift = nextOct;
        state.eqCur.root = map[state.eqCur.root.name] || map.A;
        if (!state.eqAnswered) {
          const dirTag =
            state.eqPlay === "harmonic"
              ? "Harmonic"
              : state.eqCur.dir === "down"
                ? "Down (Target → Root)"
                : "Up (Root → Target)";
          const spanTag = nextOct > 0 ? " · +1 Oct" : "";
          $("eqFeedback").innerHTML =
            `<span>Listen and tap the interval you heard</span><span class="quiz-subhint">Root: ${state.eqCur.root.name} · ${dirTag}${spanTag}</span>`;
        } else {
          renderFretboard();
        }
        audio.playQuizInterval(state.eqCur.root.midi, state.eqCur.semi, state.eqPlay, state.eqCur.dir, nextOct);
      }
    });
    $("eqResolve").addEventListener("change", (ev) => { state.eqResolve = ev.target.checked; });
    $("eqPlayBtn").addEventListener("click", () => {
      if (!state.eqCur) startNewQuizQuestion();
      else audio.playQuizInterval(state.eqCur.root.midi, state.eqCur.semi, state.eqPlay, state.eqCur.dir, state.eqCur.octShift);
    });
    $("eqRootBtn").addEventListener("click", () => {
      audio.stopDrillAudio();
      const r = state.eqCur ? state.eqCur.root : pickQuizRoot(state.eqSpan === "plus1");
      audio.playDrillNote(r.midi, 0, 1.0, 0.95);
    });
    $("eqNextBtn").addEventListener("click", startNewQuizQuestion);
    $("eqResetScore").addEventListener("click", () => {
      state.eqScoreOk = 0;
      state.eqScoreTot = 0;
      renderQuizButtons();
    });

    // 2.5 Chord-Tone Ear Quiz bindings
    function resetChordToneIdlePrompt() {
      state.ctCur = null;
      state.ctAnswered = false;
      state.ctPickedSemi = null;
      state.ctCompareSemi = null;
      audio.stopDrillAudio();
      const keyLbl =
        state.ctKeyChoice === "random"
          ? `Random Key (${state.ctChordType === "min7" ? "i7" : "I7"})`
          : `${state.ctKeyChoice}${state.ctChordType === "min7" ? "m7" : "7"}`;
      const poolLbl = state.ctPool === "core" ? "Core 4" : "Blues Palette (8)";
      const fb = $("ctFeedback");
      fb.className = "quiz-feedback";
      fb.innerHTML = `<span>Tap <strong>♪ Chord → Note</strong> (or <strong>Next →</strong>) to hear a degree over the chord</span><span class="quiz-subhint">${keyLbl} · ${poolLbl}</span>`;
      renderChordToneButtons();
      renderFretboard();
    }
    bindSegVal("ctChordSeg", (v) => {
      state.ctChordType = v;
      resetChordToneIdlePrompt();
    });
    bindSegVal("ctPoolSeg", (v) => {
      state.ctPool = v;
      resetChordToneIdlePrompt();
    });
    $("ctKeySelect").addEventListener("change", (ev) => {
      state.ctKeyChoice = ev.target.value;
      resetChordToneIdlePrompt();
    });
    $("ctResolve").addEventListener("change", (ev) => {
      state.ctResolve = ev.target.checked;
    });
    $("ctPlayBtn").addEventListener("click", () => {
      if (!state.ctCur) startNewChordToneQuestion("sequential");
      else audio.playChordToneQuiz(state.ctCur.chordObj, state.ctCur.targetMidi, "sequential");
    });
    $("ctTogetherBtn").addEventListener("click", () => {
      if (!state.ctCur) startNewChordToneQuestion("together");
      else audio.playChordToneQuiz(state.ctCur.chordObj, state.ctCur.targetMidi, "together");
    });
    $("ctNoteBtn").addEventListener("click", () => {
      if (!state.ctCur) startNewChordToneQuestion("note");
      else audio.playChordToneQuiz(state.ctCur.chordObj, state.ctCur.targetMidi, "note");
    });
    $("ctChordBtn").addEventListener("click", () => {
      const root = state.ctCur ? state.ctCur.root : pickChordToneRoot();
      const chordObj = state.ctCur ? state.ctCur.chordObj : buildChordToneChordObj(root.name, state.ctChordType);
      audio.playChordToneQuiz(chordObj, root.midi, "chord");
    });
    $("ctNextBtn").addEventListener("click", () => startNewChordToneQuestion("sequential"));
    $("ctResetScore").addEventListener("click", () => {
      state.ctScoreOk = 0;
      state.ctScoreTot = 0;
      renderChordToneButtons();
    });

    // --- Tab 4: Scales & Arpeggios Controls ---
    $("scalesSubmodeGroup").addEventListener("click", (ev) => {
      const b = ev.target.closest(".seg-btn");
      if (!b) return;
      stopScalesSweep();
      state.scalesSubmode = b.dataset.sub;
      setSegmentedActive("scalesSubmodeGroup", "sub", state.scalesSubmode);
      renderScalesInfoAndControls();
    });
    $("scalesKeyGroup").addEventListener("click", (ev) => {
      const b = ev.target.closest(".seg-btn");
      if (!b) return;
      stopScalesSweep();
      state.scalesKey = b.dataset.key;
      setSegmentedActive("scalesKeyGroup", "key", state.scalesKey);
      renderScalesInfoAndControls();
    });
    $("scaleSelect").addEventListener("change", (ev) => {
      stopScalesSweep();
      state.scalesId = ev.target.value;
      renderScalesInfoAndControls();
    });
    $("arpSelect").addEventListener("change", (ev) => {
      stopScalesSweep();
      state.arpsId = ev.target.value;
      renderScalesInfoAndControls();
    });
    $("scalesLabelGroup").addEventListener("click", (ev) => {
      const b = ev.target.closest(".seg-btn");
      if (!b) return;
      state.scalesLabel = b.dataset.slabel;
      setSegmentedActive("scalesLabelGroup", "slabel", state.scalesLabel);
      renderScalesInfoAndControls();
    });
    $("scalesBoxGroup").addEventListener("click", (ev) => {
      const b = ev.target.closest(".seg-btn");
      if (!b) return;
      stopScalesSweep();
      state.scalesBox = Number(b.dataset.box);
      setSegmentedActive("scalesBoxGroup", "box", state.scalesBox);
      renderScalesInfoAndControls();
    });
    $("chkScalesHideOut").addEventListener("change", (ev) => {
      state.scalesHideOutside = ev.target.checked;
      renderScalesInfoAndControls();
    });
    $("chkScalesPrevBox").addEventListener("change", (ev) => {
      state.scalesShowPrev = ev.target.checked;
      renderScalesInfoAndControls();
    });
    $("chkScalesNextBox").addEventListener("change", (ev) => {
      state.scalesShowNext = ev.target.checked;
      renderScalesInfoAndControls();
    });
    $("chkHighlightAdded").addEventListener("change", (ev) => {
      state.scalesHighlightAdded = ev.target.checked;
      renderScalesInfoAndControls();
    });
    $("arpStrGroup").addEventListener("click", (ev) => {
      const b = ev.target.closest(".seg-btn");
      if (!b) return;
      stopScalesSweep();
      state.arpStringSet = b.dataset.astr;
      setSegmentedActive("arpStrGroup", "astr", state.arpStringSet);
      renderScalesInfoAndControls();
    });
    $("chkGhostScale").addEventListener("change", (ev) => {
      state.arpGhostScale = ev.target.checked;
      renderScalesInfoAndControls();
    });
    $("scalesBackingGroup").addEventListener("click", (ev) => {
      const b = ev.target.closest(".seg-btn");
      if (!b) return;
      const wasPlaying = state.mode === "scales" && audio.isPlaying;
      state.scalesBacking = b.dataset.sback;
      setSegmentedActive("scalesBackingGroup", "sback", state.scalesBacking);
      if (wasPlaying) {
        stopScalesBacking();
        toggleScalesPlay();
      }
      renderScalesInfoAndControls();
    });
    $("scalesFeelGroup").addEventListener("click", (ev) => {
      const b = ev.target.closest(".seg-btn");
      if (!b) return;
      state.scalesFeel = b.dataset.sfeel;
      setSegmentedActive("scalesFeelGroup", "sfeel", state.scalesFeel);
      if (state.mode === "scales" && audio.isPlaying && audio.playbackKind === "vamp") {
        audio.feel = state.scalesFeel;
      }
    });
    $("scalesBpmSlider").addEventListener("input", (ev) => {
      state.scalesBpm = Number(ev.target.value);
      $("scalesBpmVal").textContent = String(state.scalesBpm);
      if (state.mode === "scales" && audio.isPlaying && audio.playbackKind === "vamp") {
        audio.bpm = state.scalesBpm;
      }
    });
    $("scalesSweepBtn").addEventListener("click", playScalesSweep);
    $("scalesPlayBtn").addEventListener("click", toggleScalesPlay);

    // --- Tab 3: Blues Phrasing & Turnarounds Controls ---
    $("lickKeyGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.lickKey = btn.dataset.key;
      setSegmentedActive("lickKeyGroup", "key", state.lickKey);
      loadSelectedLick(false);
    });

    $("lickCatGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.lickCategory = btn.dataset.cat;
      setSegmentedActive("lickCatGroup", "cat", state.lickCategory);
      populateLickSelect();
      loadSelectedLick(true);
    });

    $("lickSelect").addEventListener("change", (ev) => {
      state.lickId = ev.target.value;
      loadSelectedLick(true);
    });

    $("lickPrevBtn").addEventListener("click", () => cycleLickInCategory(-1));
    $("lickNextBtn").addEventListener("click", () => cycleLickInCategory(1));

    $("lickAudioGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.lickAudioMode = btn.dataset.laudio;
      setSegmentedActive("lickAudioGroup", "laudio", state.lickAudioMode);
      if (audio.isPlaying && audio.lickConfig) {
        audio.lickConfig.audioMode = state.lickAudioMode;
        if (state.lickAudioMode === "echo") {
          audio.lickConfig.echoPhase = "call";
          state.lickEchoPhase = "call";
        } else {
          state.lickEchoPhase = null;
        }
        syncLickBeatDots();
      }
    });

    $("lickToneGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.lickTone = btn.dataset.ltone;
      audio.lickTone = state.lickTone;
      setSegmentedActive("lickToneGroup", "ltone", state.lickTone);
    });

    $("lickVolSlider").addEventListener("input", (ev) => {
      const pct = Number(ev.target.value);
      state.lickVolume = pct / 100;
      audio.lickVolume = state.lickVolume;
      $("lickVolValue").textContent = String(pct);
    });

    $("lickFeelGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.lickFeel = btn.dataset.lfeel;
      setSegmentedActive("lickFeelGroup", "lfeel", state.lickFeel);
      audio.feel = state.lickFeel;
      if (state.lickData) {
        state.lickData.feel = state.lickFeel;
        renderTabSvg();
      }
      renderBassView();
    });

    $("lickSpeedGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn || !state.lickData) return;
      state.lickSpeedRatio = Number(btn.dataset.speed);
      setSegmentedActive("lickSpeedGroup", "speed", btn.dataset.speed);
      state.lickBpm = Math.max(45, Math.min(140, Math.round(state.lickData.defaultBpm * state.lickSpeedRatio)));
      $("lickBpmSlider").value = String(state.lickBpm);
      $("lickBpmValue").textContent = String(state.lickBpm);
      audio.bpm = state.lickBpm;
    });

    $("lickBpmSlider").addEventListener("input", (ev) => {
      state.lickBpm = Number(ev.target.value);
      $("lickBpmValue").textContent = String(state.lickBpm);
      audio.bpm = state.lickBpm;
      // Clear speed preset highlight if custom BPM differs
      $("lickSpeedGroup").querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
    });

    $("chkLickLoop").addEventListener("change", (ev) => {
      state.lickLoop = ev.target.checked;
      if (audio.isPlaying && audio.lickConfig) {
        audio.lickConfig.loop = state.lickLoop;
      }
    });

    $("chkLickCountIn").addEventListener("change", (ev) => {
      state.lickCountIn = ev.target.checked;
    });

    $("lickPlayBtn").addEventListener("click", toggleLickPlay);

    // v12: Blur <select> after picking an option so Space/hotkeys immediately work again on desktop
    document.addEventListener("change", (ev) => {
      if (ev.target && ev.target.tagName === "SELECT") {
        ev.target.blur();
      }
    });

    // --- Keyboard Shortcuts ---
    window.addEventListener("keydown", (ev) => {
      const tgt = ev.target;
      const tag = tgt ? tgt.tagName : "";
      const inputType = tag === "INPUT" ? (tgt.type || "text").toLowerCase() : "";
      const isTextEntry =
        tag === "TEXTAREA" ||
        (tgt && tgt.isContentEditable) ||
        (tag === "INPUT" && ["text", "search", "email", "number", "password", "url"].includes(inputType));
      if (isTextEntry) return;
      if (tag === "INPUT" && inputType === "range" && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) {
        return;
      }
      if (tag === "SELECT" && ["ArrowUp", "ArrowDown", "Enter", "Escape"].includes(ev.key)) {
        return;
      }
      if (ev.key === "?") {
        const wrap = $("shortcutsWrap");
        if (wrap) {
          const open = wrap.classList.toggle("open");
          $("shortcutsBtn").setAttribute("aria-expanded", String(open));
        }
        return;
      }
      if (ev.key === "f" || ev.key === "F") {
        toggleDesktopFocusView();
        return;
      }
      if (ev.code === "Space") {
        ev.preventDefault();
        if (state.mode === "jam") togglePlay();
        else if (state.mode === "lick") toggleLickPlay();
        else if (state.mode === "scales") toggleScalesPlay();
        else if (state.mode === "drill") {
          if (state.activeDrill === "onenote") state.onRunning ? stopOneNote() : startOneNote();
          else if (state.activeDrill === "shapes") {
            if (state.shMode === "manual") $("shReplayBtn").click();
            else $("shStartBtn").click();
          } else if (state.activeDrill === "findear") {
            if (state.feMode === "manual") $("feReplayBtn").click();
            else $("feStartBtn").click();
          } else if (state.activeDrill === "chordtone") $("ctPlayBtn").click();
          else $("eqPlayBtn").click();
        }
      } else if (state.mode === "drill") {
        if (ev.key === "n" || ev.key === "N" || ev.key === "Enter") {
          if (ev.key === "Enter" && tag === "BUTTON") return;
          ev.preventDefault();
          if (state.activeDrill === "onenote") $("onSkipBtn").click();
          else if (state.activeDrill === "shapes") $("shNextBtn").click();
          else if (state.activeDrill === "findear") $("feNextBtn").click();
          else if (state.activeDrill === "chordtone") $("ctNextBtn").click();
          else $("eqNextBtn").click();
        } else if (ev.key === "r" || ev.key === "R") {
          if (state.activeDrill === "shapes") revealShapeNow();
          else if (state.activeDrill === "findear") revealFindEarNow();
        } else if (ev.key >= "1" && ev.key <= "9") {
          const idx = Number(ev.key) - 1;
          if (state.activeDrill === "earquiz") {
            const btns = $("eqButtonsGrid").querySelectorAll(".quiz-btn");
            if (btns[idx]) btns[idx].click();
          } else if (state.activeDrill === "chordtone") {
            const btns = $("ctButtonsGrid").querySelectorAll(".quiz-btn");
            if (btns[idx]) btns[idx].click();
          }
        }
      } else if (state.mode === "jam") {
        if (ev.key === "h" || ev.key === "H") {
          state.hideFretboard = !state.hideFretboard;
          $("chkHideFretboard").checked = state.hideFretboard;
          $("earModeCurtain").classList.toggle("hidden", !state.hideFretboard);
        } else if (ev.key === "g" || ev.key === "G") {
          state.focus = state.focus === "guide" ? state.lastNonGuideFocus : "guide";
          setSegmentedActive("focusGroup", "focus", state.focus);
          syncExtensionToggle();
          updateStatusStrip();
          renderFretboard();
        } else if (ev.key === "c" || ev.key === "C") {
          auditionCurrentChord();
        } else if (ev.key === "r" || ev.key === "R") {
          resetToBarOne();
        } else if (ev.key === "Escape") {
          cancelLoopRangePick();
        }
      } else if (state.mode === "lick") {
        if (ev.key === "ArrowRight") {
          ev.preventDefault();
          stepLickEvent(1);
        } else if (ev.key === "ArrowLeft") {
          ev.preventDefault();
          stepLickEvent(-1);
        } else if (ev.key === "]") {
          cycleLickInCategory(1);
        } else if (ev.key === "[") {
          cycleLickInCategory(-1);
        } else if (ev.key === "m" || ev.key === "M") {
          const order = ["lick", "both", "echo", "band"];
          state.lickAudioMode = order[(order.indexOf(state.lickAudioMode) + 1) % order.length];
          setSegmentedActive("lickAudioGroup", "laudio", state.lickAudioMode);
          if (audio.isPlaying && audio.lickConfig) {
            audio.lickConfig.audioMode = state.lickAudioMode;
            if (state.lickAudioMode === "echo") {
              audio.lickConfig.echoPhase = "call";
              state.lickEchoPhase = "call";
            } else {
              state.lickEchoPhase = null;
            }
            syncLickBeatDots();
          }
        }
      } else if (state.mode === "scales") {
        if (ev.key >= "0" && ev.key <= "5") {
          stopScalesSweep();
          state.scalesBox = Number(ev.key);
          setSegmentedActive("scalesBoxGroup", "box", state.scalesBox);
          renderScalesInfoAndControls();
        }
      }
    });

    // Jam visual beat sync
    audio.onBeatVisual = ({ barIndex, beatIndex, nextBarIndex, isCountIn }) => {
      state.currentBarIndex = barIndex;
      state.currentBeatIndex = beatIndex;
      state.nextBarIndex = nextBarIndex;
      state.isCountInBeat = Boolean(isCountIn);
      syncBarGridClasses();
      updateStatusStrip();
      renderFretboard();
    };
    // Live bass note sync (works in Shuffle & Straight across Tab 1 & Tab 3)
    audio.onBassNoteVisual = ({ barObj, nextBarObj, feel, stepIndex }) => {
      state.bassLiveBarObj = barObj;
      state.bassLiveNextBarObj = nextBarObj;
      state.bassLiveFeel = feel;
      state.bassActiveStepIndex = stepIndex;
      if (state.showBass) {
        renderBassView();
      }
    };
    // Re-acquire Wake Lock and resume AudioContext if user returns to tab while playback/drill is running
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && (audio.isPlaying || state.drillRunning)) {
        audio.ensureContext();
        requestWakeLock();
      }
    });

    // Auto-collapse controls when rotating a touch phone into landscape (and restore when leaving)
    if (phoneLandscapeMq) {
      if (typeof phoneLandscapeMq.addEventListener === "function") {
        phoneLandscapeMq.addEventListener("change", applyAutoCollapseForViewport);
      } else if (typeof phoneLandscapeMq.addListener === "function") {
        phoneLandscapeMq.addListener(applyAutoCollapseForViewport);
      }
    }
  }

  function init() {
    fretboard = new GCT.Fretboard($("fretboardHost"), ({ midi }) => {
      audio.playGuitarNote(midi, 0.85);
    });
    bassFretboard = new GCT.BassFretboard($("bassFretboardHost"), ({ midi }) => {
      audio.playBassNote(midi);
    });
    initFretSelects();
    initOneNoteSinglePicker();
    populateLickSelect();
    bindEvents();
    rebuildProgression();
    renderQuizButtons();
    renderChordToneButtons();
    syncOneNoteModeUi();
    syncShapesModeUi();
    syncFindEarModeUi();
    syncLoopRangeUi();
    applyAutoCollapseForViewport();
    syncMobileControlsBar();
    window.requestAnimationFrame(() => scrollFretboardToClamp(true));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
