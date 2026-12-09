(function () {
  "use strict";

  const GCT = (window.GCT = window.GCT || {});
  const Theory = GCT.Theory;
  const Licks = GCT.Licks;
  const SVG_NS = "http://www.w3.org/2000/svg";

  const D_G_B_STRINGS = [1, 2, 3]; // B (1), G (2), D (3) in TAB order

  const TAB_ROLE_COLORS = {
    R: { fill: "#f59e0b", text: "#140d00" },
    "3": { fill: "#10b981", text: "#042117" },
    b3: { fill: "#10b981", text: "#042117" },
    b7: { fill: "#38bdf8", text: "#041b29" },
    "7": { fill: "#38bdf8", text: "#041b29" },
    "5": { fill: "#a78bfa", text: "#180f2e" },
    b5: { fill: "#a78bfa", text: "#180f2e" },
    pass: { fill: "#f1f5f9", text: "#0f172a" },
  };

  const state = {
    mode: "jam", // "jam" | "drill" | "lick"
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

    // D/G/B Reflex Drill state
    drillKey: "A",
    drillType: "chordtone",
    drillZoneMin: 1,
    drillZoneMax: 12,
    drillThinkSec: 3.5,
    drillRunning: false,
    drillTarget: null,
    drillTimerId: null,
    drillPhaseEndMs: 0,
    drillPhase: "idle",
    lastDrillSignature: "",

    // Tab 3: Blues Phrasing & Turnarounds state
    lickKey: "A",
    lickCategory: "turnarounds",
    lickId: "turn_chromatic_pedal",
    lickData: null,
    lickAudioMode: "both", // "lick" | "both" | "band"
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

    const showBar = state.mode === "jam" || state.mode === "lick";
    bar.classList.toggle("hidden", !showBar);

    const collapsed = Boolean(state.mobileControlsCollapsed);
    $("jamControls").classList.toggle("mobile-collapsed", collapsed);
    $("licksControls").classList.toggle("mobile-collapsed", collapsed);
    toggleBtn.textContent = collapsed ? "Controls ▾" : "Controls ▴";
    toggleBtn.setAttribute("aria-expanded", String(!collapsed));

    const isPlayingNow = audio.isPlaying;
    quickPlay.classList.toggle("hidden", !collapsed);
    quickPlay.textContent = isPlayingNow ? "■ Stop" : "▶ Play";
    quickPlay.classList.toggle("playing", isPlayingNow);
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

  function syncExtensionToggle() {
    const style = Theory.BLUES_STYLES[state.styleId] || Theory.BLUES_STYLES.classic;
    const hasExt = Boolean(style.hasExtensions);
    const chk = $("chkExtensions");
    const chip = $("extChip");
    chk.disabled = !hasExt;
    chip.classList.toggle("chip-disabled", !hasExt);
    syncLegend();
  }

  function syncLegend() {
    const isJam = state.mode === "jam";
    const style = Theory.BLUES_STYLES[state.styleId] || Theory.BLUES_STYLES.classic;
    const extActive = Boolean(isJam && style.hasExtensions && state.showExtensions);
    $("legFlavor3").classList.toggle("hidden", !isJam || state.focus !== "blues");
    $("legExt").classList.toggle("hidden", !extActive);
    $("legPent").classList.toggle("hidden", !isJam);
    $("legNext").classList.toggle("hidden", !isJam);
    $("legNext").classList.toggle("leg-dim", state.lookaheadMode === "off");

    if (state.mode === "lick") {
      $("fretboardTip").textContent =
        "Click any fret or TAB note to hear · Space = Play · ←/→ = Step · [ / ] = Prev/Next · M = Audio Mode";
    } else if (state.mode === "drill") {
      $("fretboardTip").textContent =
        "Click any fret to hear pitch · Space = Start/Stop Drill";
    } else {
      $("fretboardTip").textContent =
        "Click fret to hear · Space = Play · C = Hear Chord · G = Guide Only · H = Hide";
    }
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

    const coreText = curr.chord.tones.map((t) => `${t.role}: ${t.note}`).join(" · ");
    const extText =
      curr.chord.extensions && curr.chord.extensions.length > 0
        ? " · +" + curr.chord.extensions.map((e) => `${e.role}: ${e.note}`).join(", ")
        : "";
    $("currentToneSummary").textContent = coreText + extText;

    if (next) {
      $("nextChordBadge").textContent =
        next.chordName === curr.chordName ? `${next.chordName} (same)` : next.chordName;
      $("voiceLeadHint").textContent = Theory.getVoiceLeadingHint(curr, next, state.focus);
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
    const style = Theory.BLUES_STYLES[state.styleId] || Theory.BLUES_STYLES.classic;

    const activeKey =
      state.mode === "jam"
        ? state.keyName
        : state.mode === "drill"
          ? state.drillKey
          : state.lickKey;

    fretboard.setMaxFret(state.mode === "drill" ? 12 : Theory.MAX_FRET);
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
      showExtensions: Boolean(style.hasExtensions && state.showExtensions),
      lookaheadActive: isLookaheadBeatNow(),
      clampMin: state.clampMin,
      clampMax: state.clampMax,
      drillTarget: state.drillTarget,
      lickData: state.lickData,
      lickActiveEventIdx: state.lickActiveEventIdx,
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
      const x = xForBarBeat(ev.bar, ev.beat);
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

      g.addEventListener("pointerdown", (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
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
      onBeatVisual: ({ barIndex, beatIndex, isCountIn }) => {
        state.lickCurrentBar = barIndex;
        state.lickCurrentBeat = beatIndex;
        state.lickIsCountIn = Boolean(isCountIn);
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
    syncMobileControlsBar();
  }

  // ===== D / G / B REFLEX DRILL =====
  function stopDrill() {
    state.drillRunning = false;
    state.drillPhase = "idle";
    releaseWakeLock();
    if (state.drillTimerId !== null) {
      window.clearInterval(state.drillTimerId);
      state.drillTimerId = null;
    }
    $("drillStartBtn").textContent = "▶ Start Drill";
    $("drillStartBtn").classList.remove("playing");
    $("drillTimer").textContent = "—";
  }

  function generateDrillTarget() {
    const keyCfg = Theory.BLUES_KEYS[state.drillKey] || Theory.BLUES_KEYS.A;
    const minF = state.drillZoneMin;
    const maxF = state.drillZoneMax;

    for (let attempt = 0; attempt < 25; attempt++) {
      const stringIndex = D_G_B_STRINGS[Math.floor(Math.random() * D_G_B_STRINGS.length)];
      const stringObj = Theory.STRINGS[stringIndex];

      if (state.drillType === "chordtone") {
        const chordChoices = [keyCfg.I, keyCfg.IV, keyCfg.V];
        const chordName = chordChoices[Math.floor(Math.random() * chordChoices.length)];
        const chord = Theory.CHORDS[chordName];
        const tonePool = chord.tones.filter(
          (t) => t.role === "3" || t.role === "b3" || t.role === "b7" || t.role === "R"
        );
        const tone = tonePool[Math.floor(Math.random() * tonePool.length)];

        const matchingFrets = [];
        for (let f = minF; f <= maxF; f++) {
          if ((stringObj.openMidi + f) % 12 === tone.pc) {
            matchingFrets.push(f);
          }
        }
        if (matchingFrets.length === 0) continue;
        const fret = matchingFrets[Math.floor(Math.random() * matchingFrets.length)];
        const sig = `${stringIndex}-${fret}-${chordName}-${tone.role}`;
        if (sig === state.lastDrillSignature && attempt < 20) continue;
        state.lastDrillSignature = sig;

        const roleFull =
          tone.role === "3"
            ? "Major 3rd"
            : tone.role === "b3"
              ? "Minor 3rd (b3)"
              : tone.role === "b7"
                ? "Minor 7th (b7)"
                : "Root";

        return {
          stringIndex,
          fret,
          midi: stringObj.openMidi + fret,
          noteName: tone.note,
          promptHtml: `Find the <span class="hl-target">${roleFull} of ${chordName}</span> on the <span class="hl-string">${stringObj.label} string</span>`,
          answerText: `${tone.note} — ${stringObj.label} string, Fret ${fret}`,
          revealed: false,
        };
      } else {
        const fret = minF + Math.floor(Math.random() * (maxF - minF + 1));
        const midi = stringObj.openMidi + fret;
        const noteName = Theory.pcToName(midi % 12, keyCfg.preferFlats);
        const sig = `${stringIndex}-${fret}`;
        if (sig === state.lastDrillSignature && attempt < 20) continue;
        state.lastDrillSignature = sig;

        return {
          stringIndex,
          fret,
          midi,
          noteName,
          promptHtml: `Find <span class="hl-target">${noteName}</span> on the <span class="hl-string">${stringObj.label} string</span>`,
          answerText: `${noteName} — ${stringObj.label} string, Fret ${fret}`,
          revealed: false,
        };
      }
    }
    return null;
  }

  function startNewDrillPrompt(autoSchedule) {
    const target = generateDrillTarget();
    if (!target) return;
    state.drillTarget = target;
    state.drillPhase = "think";
    state.drillPhaseEndMs = performance.now() + state.drillThinkSec * 1000;

    $("drillStatus").textContent = "Play it on your guitar before the reveal…";
    $("drillPrompt").innerHTML = target.promptHtml;
    $("drillTimer").textContent = `${state.drillThinkSec.toFixed(1)}s`;
    renderFretboard();

    if (autoSchedule && state.drillTimerId === null) {
      state.drillTimerId = window.setInterval(tickDrill, 100);
    }
  }

  function revealDrillNow() {
    if (!state.drillTarget) {
      startNewDrillPrompt(false);
      return;
    }
    if (!state.drillTarget.revealed) {
      state.drillTarget.revealed = true;
      state.drillPhase = "reveal";
      state.drillPhaseEndMs = performance.now() + 2100;
      $("drillStatus").textContent = `Answer: ${state.drillTarget.answerText}`;
      audio.playGuitarNote(state.drillTarget.midi, 1.15);
      renderFretboard();
    } else {
      audio.playGuitarNote(state.drillTarget.midi, 1.15);
    }
  }

  function tickDrill() {
    if (!state.drillRunning) return;
    const now = performance.now();
    const remSec = Math.max(0, (state.drillPhaseEndMs - now) / 1000);

    if (state.drillPhase === "think") {
      $("drillTimer").textContent = `${remSec.toFixed(1)}s`;
      if (remSec <= 0) {
        revealDrillNow();
      }
    } else if (state.drillPhase === "reveal") {
      $("drillTimer").textContent = "✓";
      if (remSec <= 0) {
        startNewDrillPrompt(true);
      }
    }
  }

  function toggleDrillRunning() {
    if (state.drillRunning) {
      stopDrill();
    } else {
      audio.ensureContext();
      state.drillRunning = true;
      requestWakeLock();
      $("drillStartBtn").textContent = "■ Stop Drill";
      $("drillStartBtn").classList.add("playing");
      startNewDrillPrompt(true);
    }
  }

  // ===== MODE SWITCHING (JAM | DRILL | LICK) =====
  function switchMode(newMode) {
    if (state.mode === newMode) return;
    if (audio.isPlaying) {
      if (state.mode === "lick") stopLickPlayback();
      else togglePlay();
    }
    if (state.drillRunning) stopDrill();
    cancelLoopRangePick();

    state.mode = newMode;
    const isJam = newMode === "jam";
    const isDrill = newMode === "drill";
    const isLick = newMode === "lick";

    $("tabJam").classList.toggle("active", isJam);
    $("tabJam").setAttribute("aria-selected", String(isJam));
    $("tabDrill").classList.toggle("active", isDrill);
    $("tabDrill").setAttribute("aria-selected", String(isDrill));
    $("tabLicks").classList.toggle("active", isLick);
    $("tabLicks").setAttribute("aria-selected", String(isLick));

    $("jamControls").classList.toggle("hidden", !isJam);
    $("progressionSection").classList.toggle("hidden", !isJam);
    $("drillControls").classList.toggle("hidden", !isDrill);
    $("licksControls").classList.toggle("hidden", !isLick);
    $("lickTabSection").classList.toggle("hidden", !isLick);

    if (!isJam && state.hideFretboard) {
      state.hideFretboard = false;
      $("chkHideFretboard").checked = false;
      $("earModeCurtain").classList.add("hidden");
    }

    if (isLick && !state.lickData) {
      populateLickSelect();
      loadSelectedLick(true);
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
      syncLegend();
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

    // --- Tab 2: D/G/B Drill Controls ---
    $("drillKeyGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.drillKey = btn.dataset.key;
      setSegmentedActive("drillKeyGroup", "key", state.drillKey);
      if (state.drillTarget) startNewDrillPrompt(state.drillRunning);
    });

    $("drillTypeGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.drillType = btn.dataset.dtype;
      setSegmentedActive("drillTypeGroup", "dtype", state.drillType);
      if (state.drillTarget) startNewDrillPrompt(state.drillRunning);
    });

    $("drillZoneGroup").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.drillZoneMin = Number(btn.dataset.zmin);
      state.drillZoneMax = Number(btn.dataset.zmax);
      $("drillZoneGroup")
        .querySelectorAll(".seg-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      if (state.drillTarget) startNewDrillPrompt(state.drillRunning);
    });

    $("drillSecSlider").addEventListener("input", (ev) => {
      state.drillThinkSec = Number(ev.target.value);
      $("drillSecVal").textContent = state.drillThinkSec.toFixed(1);
    });

    $("drillStartBtn").addEventListener("click", toggleDrillRunning);
    $("drillNextBtn").addEventListener("click", () => {
      audio.ensureContext();
      startNewDrillPrompt(state.drillRunning);
    });
    $("drillRevealBtn").addEventListener("click", () => {
      audio.ensureContext();
      revealDrillNow();
    });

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

    // --- Keyboard Shortcuts ---
    window.addEventListener("keydown", (ev) => {
      if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "SELECT")) {
        return;
      }
      if (ev.code === "Space") {
        ev.preventDefault();
        if (state.mode === "jam") togglePlay();
        else if (state.mode === "drill") toggleDrillRunning();
        else toggleLickPlay();
      } else if (state.mode === "jam") {
        if (ev.key === "h" || ev.key === "H") {
          state.hideFretboard = !state.hideFretboard;
          $("chkHideFretboard").checked = state.hideFretboard;
          $("earModeCurtain").classList.toggle("hidden", !state.hideFretboard);
        } else if (ev.key === "g" || ev.key === "G") {
          state.focus = state.focus === "guide" ? state.lastNonGuideFocus : "guide";
          setSegmentedActive("focusGroup", "focus", state.focus);
          syncLegend();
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
          const order = ["lick", "both", "band"];
          state.lickAudioMode = order[(order.indexOf(state.lickAudioMode) + 1) % order.length];
          setSegmentedActive("lickAudioGroup", "laudio", state.lickAudioMode);
          if (audio.isPlaying && audio.lickConfig) {
            audio.lickConfig.audioMode = state.lickAudioMode;
          }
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
    // Re-acquire Wake Lock if user returns to tab while playback/drill is still running
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && (audio.isPlaying || state.drillRunning)) {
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
    populateLickSelect();
    bindEvents();
    rebuildProgression();
    syncLoopRangeUi();
    applyAutoCollapseForViewport();
    syncMobileControlsBar();
    window.requestAnimationFrame(() => scrollFretboardToClamp(true));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
