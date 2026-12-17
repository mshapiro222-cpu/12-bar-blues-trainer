(function () {
  "use strict";

  const GCT = (window.GCT = window.GCT || {});

  class BluesAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.limiter = null;
      this.dspBus = null;
      this.roomSend = null;
      this.roomWet = null;
      this.transportBus = null;
      this.transportRoomSend = null;
      this.transportLeadBus = null;
      this.noiseBuffer = null;
      this.tubeCurve = null;

      this.isPlaying = false;
      this.playbackKind = "jam"; // "jam" | "lick" | "vamp" | "drone" | "metronome"
      this.timerId = null;
      this.pendingTimers = [];

      this.bpm = 92;
      this.feel = "shuffle"; // "shuffle" | "straight"
      this.countInEnabled = false;
      this.countInRemaining = 0;

      // Tab 3 lead-only voice settings (does not affect backing band or Tabs 1/2)
      this.lickTone = "amp"; // "amp" | "clean" | "rhodes"
      this.lickVolume = 1.0; // 0.0 .. 1.5

      this.mix = {
        chords: true,
        bass: true,
        drums: true,
        click: false,
      };

      // v16: Live Band Tone, Groove Style & Per-Instrument Volume Controls
      this.volumes = {
        chords: 1.0, // 0.0 .. 1.5
        bass: 1.0,   // 0.0 .. 1.5
        drums: 1.0,  // 0.0 .. 1.5
        click: 1.0,  // 0.0 .. 1.5
      };
      this.keysTone = "rhodes";   // "rhodes" | "wurli" | "piano" | "organ" | "pad"
      this.keysStyle = "comp";    // "comp" | "pad" | "backbeat" | "sparse" | "stabs"
      this.bassTone = "upright";  // "upright" (relaxed default) | "pbass" | "finger" | "muted"
      this.bassStyle = "walk";    // "walk" | "root5" | "pulse" | "boogie"
      this.drumKit = "studio";    // "studio" | "brushes" | "dry" | "rim"

      this.progression = [];
      this.loopStartBar = 0;
      this.loopEndBar = 11;

      this.currentBar = 0;
      this.currentBeat = 0;
      this.nextBeatTime = 0;

      this.lickConfig = null;
      this.vampBarObj = null;
      this.metronomeConfig = null;
      this.droneNodes = null;
      this.activeDrillVoices = [];
      this.activeQuizChordBuses = [];
      this.ksCache = new Map();
      this.onBeatVisual = null;
      this.onBassNoteVisual = null; // callback({ barObj, nextBarObj, feel, stepIndex })
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.78;

        // v12: Transparent safety limiter preventing digital clipping on hot lick/chord peaks
        this.limiter = this.ctx.createDynamicsCompressor();
        this.limiter.threshold.value = -2.5;
        this.limiter.knee.value = 6;
        this.limiter.ratio.value = 12;
        this.limiter.attack.value = 0.003;
        this.limiter.release.value = 0.08;
        this.masterGain.connect(this.limiter);
        this.limiter.connect(this.ctx.destination);

        // v11: Calibrated groove bus (-2.5 dB trim) matching v10 perceived baseline loudness
        this.dspBus = this.ctx.createGain();
        this.dspBus.gain.value = 0.75;
        this.dspBus.connect(this.masterGain);

        this.noiseBuffer = this._createNoiseBuffer(0.3);
        this.tubeCurve = this._makeTubeCurve(2.4);

        // v11: Subtle warm wood-room algorithmic impulse response (~0.38s)
        const irLen = Math.floor(this.ctx.sampleRate * 0.38);
        const ir = this.ctx.createBuffer(2, irLen, this.ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const data = ir.getChannelData(ch);
          let lp = 0;
          for (let i = 0; i < irLen; i++) {
            const env = Math.pow(1 - i / irLen, 3.0);
            lp = lp * 0.72 + (Math.random() * 2 - 1) * env * 0.28;
            data[i] = lp;
          }
        }
        const conv = this.ctx.createConvolver();
        conv.buffer = ir;
        this.roomSend = this.ctx.createGain();
        this.roomSend.gain.value = 1.0;
        this.roomWet = this.ctx.createGain();
        this.roomWet.gain.value = 0.14;
        this.roomSend.connect(conv);
        conv.connect(this.roomWet);
        this.roomWet.connect(this.dspBus);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    _initTransportBuses() {
      this._fadeOutTransportBuses();
      if (!this.ctx) return;
      this.transportBus = this.ctx.createGain();
      this.transportBus.gain.value = 1.0;
      this.transportBus.connect(this.dspBus);

      this.transportRoomSend = this.ctx.createGain();
      this.transportRoomSend.gain.value = 1.0;
      this.transportRoomSend.connect(this.roomSend);

      this.transportLeadBus = this.ctx.createGain();
      this.transportLeadBus.gain.value = 1.0;
      this.transportLeadBus.connect(this.masterGain);
    }

    _fadeOutTransportBuses() {
      if (!this.ctx) return;
      const oldBuses = [this.transportBus, this.transportRoomSend, this.transportLeadBus].filter(Boolean);
      this.transportBus = null;
      this.transportRoomSend = null;
      this.transportLeadBus = null;
      if (!oldBuses.length) return;
      const now = this.ctx.currentTime;
      for (const bus of oldBuses) {
        try {
          bus.gain.cancelScheduledValues(now);
          bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
          bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
        } catch (_) {}
      }
      window.setTimeout(() => {
        for (const bus of oldBuses) {
          try { bus.disconnect(); } catch (_) {}
        }
      }, 45);
    }

    _outputLatencyMs() {
      if (!this.ctx) return 0;
      const lat =
        typeof this.ctx.outputLatency === "number" && this.ctx.outputLatency > 0
          ? this.ctx.outputLatency
          : typeof this.ctx.baseLatency === "number" && this.ctx.baseLatency > 0
            ? this.ctx.baseLatency
            : 0;
      return Math.min(350, lat * 1000);
    }

    _createNoiseBuffer(durationSec) {
      const length = Math.floor(this.ctx.sampleRate * durationSec);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    // Soft-clip asymmetric tube saturation curve for Warm Blues Amp tone
    _makeTubeCurve(drive) {
      const n = 256;
      const curve = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
      }
      return curve;
    }

    _scheduleUiTimeout(fn, delayMs) {
      const totalMs = Math.max(0, delayMs + this._outputLatencyMs());
      const id = window.setTimeout(() => {
        this.pendingTimers = this.pendingTimers.filter((t) => t !== id);
        if (this.isPlaying) fn();
      }, totalMs);
      this.pendingTimers.push(id);
    }

    scheduleUiAt(audioTime, fn) {
      if (!this.ctx) return;
      const delayMs = (audioTime - this.ctx.currentTime) * 1000;
      this._scheduleUiTimeout(fn, delayMs);
    }

    _clearPendingTimers() {
      for (const id of this.pendingTimers) {
        window.clearTimeout(id);
      }
      this.pendingTimers = [];
    }

    setProgression(prog) {
      this.progression = prog;
    }

    setLoopRange(startBarIdx, endBarIdx) {
      this.loopStartBar = Math.max(0, Math.min(11, startBarIdx));
      this.loopEndBar = Math.max(this.loopStartBar, Math.min(11, endBarIdx));
      if (this.currentBar < this.loopStartBar || this.currentBar > this.loopEndBar) {
        this.currentBar = this.loopStartBar;
        this.currentBeat = 0;
      }
    }

    jumpToBar(barIdx) {
      this.currentBar = Math.max(0, Math.min(11, barIdx));
      this.currentBeat = 0;
    }

    start() {
      this.ensureContext();
      if (this.isPlaying) this.stop();
      this._initTransportBuses();
      this.playbackKind = "jam";
      this.lickConfig = null;
      this.metronomeConfig = null;
      this.isPlaying = true;
      if (this.currentBar < this.loopStartBar || this.currentBar > this.loopEndBar) {
        this.currentBar = this.loopStartBar;
        this.currentBeat = 0;
      }
      this.countInRemaining = this.countInEnabled ? 4 : 0;
      this.nextBeatTime = this.ctx.currentTime + 0.06;
      this.timerId = window.setInterval(() => this._scheduler(), 25);
    }

    startLick({ lick, audioMode, loop, feel, bpm, countIn, onBeatVisual, onEventVisual, onStop }) {
      this.ensureContext();
      if (this.isPlaying) this.stop();
      this._initTransportBuses();

      this.playbackKind = "lick";
      this.bpm = bpm || lick.defaultBpm || 90;
      this.feel = feel || lick.feel || "shuffle";
      this.countInEnabled = Boolean(countIn);
      this.metronomeConfig = null;
      this.lickConfig = {
        lick,
        audioMode: audioMode || "both",
        echoPhase: "call", // "call" | "response" (used when audioMode === "echo")
        loop: Boolean(loop),
        onBeatVisual: onBeatVisual || null,
        onEventVisual: onEventVisual || null,
        onStop: onStop || null,
        finishedScheduling: false,
      };

      this.isPlaying = true;
      this.currentBar = 0;
      this.currentBeat = 0;
      this.countInRemaining = this.countInEnabled ? 4 : 0;
      this.nextBeatTime = this.ctx.currentTime + 0.06;
      this.timerId = window.setInterval(() => this._scheduler(), 25);
    }

    startVamp({ barObj, feel, bpm }) {
      this.ensureContext();
      if (this.isPlaying) this.stop();
      this._initTransportBuses();
      this.playbackKind = "vamp";
      this.vampBarObj = barObj;
      this.metronomeConfig = null;
      this.bpm = bpm || 92;
      this.feel = feel || "shuffle";
      this.countInRemaining = 0;
      this.isPlaying = true;
      this.currentBar = 0;
      this.currentBeat = 0;
      this.nextBeatTime = this.ctx.currentTime + 0.05;
      this.timerId = window.setInterval(() => this._scheduler(), 25);
    }

    // v12/v13: Sample-accurate Web Audio lookahead metronome supporting exact second steps & variable pauses
    startMetronome({ intervalSec, bpm, onScheduleBeat }) {
      this.ensureContext();
      if (this.isPlaying) this.stop();
      this._initTransportBuses();
      this.playbackKind = "metronome";
      this.bpm = bpm || (intervalSec ? 60.0 / intervalSec : 50);
      this.countInRemaining = 0;
      this.metronomeConfig = {
        intervalSec: intervalSec || 60.0 / this.bpm,
        onScheduleBeat,
      };
      this.isPlaying = true;
      this.nextBeatTime = this.ctx.currentTime + 0.04;
      this._scheduler();
      this.timerId = window.setInterval(() => this._scheduler(), 25);
    }

    setMetronomeIntervalSec(sec) {
      if (!this.metronomeConfig) return;
      this.metronomeConfig.intervalSec = sec;
      this.bpm = 60.0 / sec;
      // If switching from a very slow step (e.g. 7s) to a faster one (1s), pull nextBeatTime closer
      if (this.ctx && this.nextBeatTime > this.ctx.currentTime + sec + 0.08) {
        this.nextBeatTime = this.ctx.currentTime + Math.min(sec, 0.25);
      }
    }

    pullMetronomeSoon(maxWaitSec) {
      if (!this.ctx || !this.isPlaying || this.playbackKind !== "metronome") return;
      const cap = Math.max(0.05, maxWaitSec || 0.15);
      if (this.nextBeatTime > this.ctx.currentTime + cap) {
        this.nextBeatTime = this.ctx.currentTime + cap;
      }
    }

    updateVampBar(barObj) {
      this.vampBarObj = barObj;
    }

    startDrone(rootPc) {
      this.ensureContext();
      if (this.isPlaying) this.stop();
      this.playbackKind = "drone";
      this.isPlaying = true;
      const now = this.ctx.currentTime;
      const rootMidi = 36 + ((rootPc % 12) + 12) % 12; // C2..B2 warm low drone
      const freqs = [
        GCT.Theory.midiToFreq(rootMidi),
        GCT.Theory.midiToFreq(rootMidi + 7),
        GCT.Theory.midiToFreq(rootMidi + 12),
      ];
      const master = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(620, now);
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.24, now + 0.35);
      filter.connect(master);
      master.connect(this.masterGain);

      const oscs = freqs.map((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, now);
        g.gain.value = idx === 0 ? 0.55 : idx === 1 ? 0.28 : 0.2;
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        return osc;
      });
      this.droneNodes = { oscs, master, filter };
    }

    updateDroneRoot(rootPc) {
      if (!this.droneNodes || !this.ctx) return;
      const now = this.ctx.currentTime;
      const rootMidi = 36 + ((rootPc % 12) + 12) % 12;
      const freqs = [
        GCT.Theory.midiToFreq(rootMidi),
        GCT.Theory.midiToFreq(rootMidi + 7),
        GCT.Theory.midiToFreq(rootMidi + 12),
      ];
      this.droneNodes.oscs.forEach((osc, i) => {
        osc.frequency.cancelScheduledValues(now);
        osc.frequency.setValueAtTime(osc.frequency.value, now);
        osc.frequency.exponentialRampToValueAtTime(freqs[i], now + 0.08);
      });
    }

    _stopDroneNodes() {
      if (!this.droneNodes || !this.ctx) return;
      const { oscs, master } = this.droneNodes;
      this.droneNodes = null;
      const now = this.ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        oscs.forEach((o) => {
          try { o.stop(now + 0.15); } catch (_) {}
        });
      } catch (_) {}
    }

    stopDrillAudio() {
      if (!this.ctx) {
        this.activeDrillVoices = [];
        this.activeQuizChordBuses = [];
        return;
      }
      const now = this.ctx.currentTime;
      const voices = this.activeDrillVoices;
      this.activeDrillVoices = [];
      for (const v of voices) {
        try {
          v.outG.gain.cancelScheduledValues(now);
          if (v.startTime > now + 0.005) {
            v.outG.gain.setValueAtTime(0.0001, now);
            v.src.stop(now);
          } else {
            v.outG.gain.setValueAtTime(Math.max(0.0001, v.outG.gain.value), now);
            v.outG.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
            v.src.stop(now + 0.025);
          }
        } catch (_) {}
      }
      const chordBuses = this.activeQuizChordBuses;
      this.activeQuizChordBuses = [];
      for (const b of chordBuses) {
        try {
          b.gain.cancelScheduledValues(now);
          b.gain.setValueAtTime(Math.max(0.0001, b.gain.value), now);
          b.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
        } catch (_) {}
      }
      if (chordBuses.length) {
        window.setTimeout(() => {
          for (const b of chordBuses) {
            try { b.disconnect(); } catch (_) {}
          }
        }, 45);
      }
    }

    stop() {
      this.isPlaying = false;
      this.countInRemaining = 0;
      this.lickConfig = null;
      this.metronomeConfig = null;
      this._fadeOutTransportBuses();
      this._stopDroneNodes();
      this.stopDrillAudio();
      this._clearPendingTimers();
      if (this.timerId !== null) {
        window.clearInterval(this.timerId);
        this.timerId = null;
      }
    }

    _getNextBarIndex(barIdx) {
      if (this.playbackKind === "lick" && this.lickConfig) {
        const total = this.lickConfig.lick.totalBars;
        return barIdx + 1 >= total ? 0 : barIdx + 1;
      }
      return barIdx >= this.loopEndBar ? this.loopStartBar : barIdx + 1;
    }

    _scheduler() {
      if (!this.isPlaying || !this.ctx) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
        return;
      }
      // v12: Stall/throttle resync guard (prevents past-beat catch-up bursts on Android/background tabs)
      if (this.nextBeatTime < this.ctx.currentTime - 0.15) {
        this.nextBeatTime = this.ctx.currentTime + 0.05;
      }
      const scheduleAhead = 0.14;
      while (this.nextBeatTime < this.ctx.currentTime + scheduleAhead) {
        if (this.countInRemaining > 0) {
          const countBeatIdx = 4 - this.countInRemaining;
          this._scheduleCountInBeat(countBeatIdx, this.nextBeatTime);
          this.countInRemaining--;
          this.nextBeatTime += 60.0 / this.bpm;
        } else if (this.playbackKind === "metronome" && this.metronomeConfig) {
          const beatTime = this.nextBeatTime;
          let stepSec = this.metronomeConfig.intervalSec || 60.0 / this.bpm;
          if (this.metronomeConfig.onScheduleBeat) {
            const customStep = this.metronomeConfig.onScheduleBeat(beatTime);
            if (customStep === null) {
              // Callback signaled end of finite pass (e.g. One Note Manual mode)
              this.nextBeatTime = Infinity;
              break;
            }
            if (typeof customStep === "number" && customStep > 0) {
              stepSec = customStep;
            }
          }
          this.nextBeatTime += stepSec;
        } else if (this.playbackKind === "lick" && this.lickConfig) {
          if (this.lickConfig.finishedScheduling) break;
          this._scheduleLickBeat(this.currentBar, this.currentBeat, this.nextBeatTime);
          this._advanceLickBeat();
        } else if (this.playbackKind === "vamp" && this.vampBarObj) {
          this._scheduleGrooveParts(this.vampBarObj, this.vampBarObj, this.currentBeat, this.nextBeatTime, false, 0.88, false);
          this.nextBeatTime += 60.0 / this.bpm;
          this.currentBeat = (this.currentBeat + 1) % 4;
        } else {
          this._scheduleBeat(this.currentBar, this.currentBeat, this.nextBeatTime);
          this._advanceBeat();
        }
      }
    }

    _advanceBeat() {
      const secPerBeat = 60.0 / this.bpm;
      this.nextBeatTime += secPerBeat;
      this.currentBeat++;
      if (this.currentBeat >= 4) {
        this.currentBeat = 0;
        this.currentBar = this._getNextBarIndex(this.currentBar);
      }
    }

    _advanceLickBeat() {
      const cfg = this.lickConfig;
      const secPerBeat = 60.0 / this.bpm;
      this.nextBeatTime += secPerBeat;
      this.currentBeat++;
      if (this.currentBeat >= 4) {
        this.currentBeat = 0;
        this.currentBar++;
        if (this.currentBar >= cfg.lick.totalBars) {
          if (cfg.audioMode === "echo") {
            if (cfg.echoPhase === "call") {
              cfg.echoPhase = "response";
              this.currentBar = 0;
            } else if (cfg.loop) {
              cfg.echoPhase = "call";
              this.currentBar = 0;
            } else {
              cfg.finishedScheduling = true;
              const stopDelayMs = Math.max(80, (this.nextBeatTime - this.ctx.currentTime) * 1000);
              const onStop = cfg.onStop;
              this._scheduleUiTimeout(() => {
                this.stop();
                if (onStop) onStop();
              }, stopDelayMs);
            }
          } else if (cfg.loop) {
            this.currentBar = 0;
          } else {
            cfg.finishedScheduling = true;
            const stopDelayMs = Math.max(80, (this.nextBeatTime - this.ctx.currentTime) * 1000);
            const onStop = cfg.onStop;
            this._scheduleUiTimeout(() => {
              this.stop();
              if (onStop) onStop();
            }, stopDelayMs);
          }
        }
      }
    }

    _scheduleCountInBeat(countBeatIdx, time) {
      this._playStickClick(time, countBeatIdx === 0, this.transportLeadBus || this.masterGain);
      const delayMs = (time - this.ctx.currentTime) * 1000;

      if (this.playbackKind === "lick" && this.lickConfig && this.lickConfig.onBeatVisual) {
        const cb = this.lickConfig.onBeatVisual;
        const echoPhase = this.lickConfig.audioMode === "echo" ? this.lickConfig.echoPhase : null;
        this._scheduleUiTimeout(() => {
          cb({ barIndex: 0, beatIndex: countBeatIdx, isCountIn: true, echoPhase });
        }, delayMs);
      } else if (this.onBeatVisual) {
        const startBar = this.currentBar;
        const nextBarIdx = this._getNextBarIndex(startBar);
        this._scheduleUiTimeout(() => {
          this.onBeatVisual({
            barIndex: startBar,
            beatIndex: countBeatIdx,
            nextBarIndex: nextBarIdx,
            isCountIn: true,
          });
        }, delayMs);
      }
    }

    _scheduleGrooveParts(barObj, nextBarObj, beatIdx, time, includeClick, bandGainScale, useMix) {
      const secPerBeat = 60.0 / this.bpm;
      const isShuffle = this.feel === "shuffle";
      const offRatio = isShuffle ? 2 / 3 : 0.5;
      const offTime = time + secPerBeat * offRatio;
      const scale = bandGainScale !== undefined ? bandGainScale : 1.0;
      const respectMix = useMix !== false;

      const playChords = respectMix ? this.mix.chords : true;
      const playBass = respectMix ? this.mix.bass : true;
      const playDrums = respectMix ? this.mix.drums : true;
      const kScale = scale * (respectMix ? this.volumes.chords : 1.0);
      const bScale = scale * (respectMix ? this.volumes.bass : 1.0);
      const dScale = scale * (respectMix ? this.volumes.drums : 1.0);
      const dest = this.transportBus || this.dspBus;
      const roomDest = this.transportRoomSend || this.roomSend;

      const root = barObj.chord.bassRoot;
      const walkType = barObj.chord.bassWalk || "dom";
      const nextRoot = nextBarObj ? nextBarObj.chord.bassRoot : root;

      let thirdStep = 4;
      let fifthStep = 7;
      let steadyFourthStep = 9;
      let straightBeat4Step = 10;
      if (walkType === "maj") {
        thirdStep = 4; fifthStep = 7; steadyFourthStep = 9; straightBeat4Step = 9;
      } else if (walkType === "sus4") {
        thirdStep = 5; fifthStep = 7; steadyFourthStep = 5; straightBeat4Step = 5;
      } else if (walkType === "aug") {
        thirdStep = 4; fifthStep = 8; steadyFourthStep = 12; straightBeat4Step = 4;
      } else if (walkType === "min") {
        thirdStep = 3; fifthStep = 7; steadyFourthStep = 10; straightBeat4Step = 3;
      } else if (walkType === "min_triad") {
        thirdStep = 3; fifthStep = 7; steadyFourthStep = 12; straightBeat4Step = 3;
      } else if (walkType === "halfdim") {
        thirdStep = 3; fifthStep = 6; steadyFourthStep = 10; straightBeat4Step = 3;
      } else if (walkType === "dim") {
        thirdStep = 3; fifthStep = 6; steadyFourthStep = 9; straightBeat4Step = 9;
      }

      // --- Keys / Piano Rhythm Scheduling (supports 5 styles across Shuffle & Straight) ---
      const kStyle = respectMix ? this.keysStyle : "comp";
      if (playChords && kScale > 0.001) {
        if (kStyle === "pad") {
          if (beatIdx === 0) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 3.78, 0.24 * kScale, dest, roomDest);
          }
        } else if (kStyle === "backbeat") {
          if (beatIdx === 0) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 0.48, 0.10 * kScale, dest, roomDest);
          } else if (beatIdx === 1 || beatIdx === 3) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 0.52, 0.23 * kScale, dest, roomDest);
          }
        } else if (kStyle === "sparse") {
          if (beatIdx === 0) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 1.85, 0.23 * kScale, dest, roomDest);
          } else if (beatIdx === 2) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 1.45, 0.16 * kScale, dest, roomDest);
          }
        } else if (kStyle === "stabs") {
          if (beatIdx === 0) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 0.65, 0.23 * kScale, dest, roomDest);
          } else if (beatIdx === 1 || beatIdx === 2 || beatIdx === 3) {
            this._playEpianoChord(barObj.chord.voicing, offTime, secPerBeat * 0.42, (beatIdx === 2 ? 0.17 : 0.15) * kScale, dest, roomDest);
          }
        } else if (isShuffle) {
          if (beatIdx === 0) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 1.45, 0.24 * kScale, dest, roomDest);
          } else if (beatIdx === 1) {
            this._playEpianoChord(barObj.chord.voicing, offTime, secPerBeat * 0.65, 0.14 * kScale, dest, roomDest);
          } else if (beatIdx === 2) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 0.75, 0.16 * kScale, dest, roomDest);
          } else if (beatIdx === 3) {
            this._playEpianoChord(barObj.chord.voicing, offTime, secPerBeat * 0.45, 0.13 * kScale, dest, roomDest);
          }
        } else {
          if (beatIdx === 0) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 1.55, 0.25 * kScale, dest, roomDest);
          } else if (beatIdx === 1) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 0.55, 0.11 * kScale, dest, roomDest);
          } else if (beatIdx === 2) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 1.15, 0.18 * kScale, dest, roomDest);
          } else if (beatIdx === 3) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 0.55, 0.12 * kScale, dest, roomDest);
          }
        }
      }

      // --- Bass Player Style Scheduling (Walking | Root-5th | Steady Roots | Boogie Shuffle) ---
      const bStyle = respectMix ? this.bassStyle : "walk";
      const approachMidi = nextRoot !== root ? (nextRoot > root ? nextRoot - 1 : nextRoot + 1) : null;
      if (playBass && bScale > 0.001) {
        if (bStyle === "root5") {
          if (beatIdx === 0) {
            this._playBass(root, time, secPerBeat * 1.78, 0.34 * bScale, dest);
          } else if (beatIdx === 2) {
            this._playBass(root + fifthStep, time, secPerBeat * (approachMidi !== null ? 1.45 : 1.75), 0.29 * bScale, dest);
          } else if (beatIdx === 3 && approachMidi !== null) {
            this._playBass(approachMidi, offTime, secPerBeat * 0.48, 0.24 * bScale, dest);
          }
        } else if (bStyle === "pulse") {
          const noteMidi = beatIdx === 3 && approachMidi !== null ? approachMidi : root;
          this._playBass(noteMidi, time, secPerBeat * 0.86, (beatIdx === 0 ? 0.34 : 0.26) * bScale, dest);
        } else if (bStyle === "boogie") {
          const onDur = secPerBeat * (isShuffle ? 0.58 : 0.46);
          const offDur = secPerBeat * (isShuffle ? 0.34 : 0.44);
          if (beatIdx === 0) {
            this._playBass(root, time, onDur, 0.34 * bScale, dest);
            this._playBass(root, offTime, offDur, 0.24 * bScale, dest);
          } else if (beatIdx === 1) {
            this._playBass(root + thirdStep, time, onDur, 0.28 * bScale, dest);
            this._playBass(root + fifthStep, offTime, offDur, 0.25 * bScale, dest);
          } else if (beatIdx === 2) {
            this._playBass(root + steadyFourthStep, time, onDur, 0.29 * bScale, dest);
            this._playBass(root + straightBeat4Step, offTime, offDur, 0.25 * bScale, dest);
          } else if (beatIdx === 3) {
            this._playBass(root + steadyFourthStep, time, onDur, 0.27 * bScale, dest);
            this._playBass(approachMidi !== null ? approachMidi : root + fifthStep, offTime, offDur, 0.24 * bScale, dest);
          }
        } else if (isShuffle) {
          let bassMidi = root;
          if (beatIdx === 0) bassMidi = root;
          else if (beatIdx === 1) bassMidi = root + thirdStep;
          else if (beatIdx === 2) bassMidi = root + fifthStep;
          else if (beatIdx === 3) {
            bassMidi = approachMidi !== null ? approachMidi : root + steadyFourthStep;
          }
          this._playBass(bassMidi, time, secPerBeat * 0.88, (beatIdx === 0 ? 0.34 : 0.28) * bScale, dest);
        } else {
          const eighthDur = secPerBeat * 0.46;
          if (beatIdx === 0) {
            this._playBass(root, time, secPerBeat * 1.35, 0.35 * bScale, dest);
          } else if (beatIdx === 1) {
            this._playBass(root, offTime, eighthDur, 0.25 * bScale, dest);
          } else if (beatIdx === 2) {
            this._playBass(root + fifthStep, time, eighthDur, 0.3 * bScale, dest);
            this._playBass(root, offTime, eighthDur, 0.27 * bScale, dest);
          } else if (beatIdx === 3) {
            this._playBass(root + straightBeat4Step, time, eighthDur, 0.27 * bScale, dest);
            this._playBass(approachMidi !== null ? approachMidi : root + fifthStep, offTime, eighthDur, (approachMidi !== null ? 0.25 : 0.22) * bScale, dest);
          }
        }
      }

      if (isShuffle) {
        // Emit live bass step sync even if bass track is muted (great for playing along on real bass!)
        if (this.onBassNoteVisual) {
          const bCb = this.onBassNoteVisual;
          const delayMs = (time - this.ctx.currentTime) * 1000;
          this._scheduleUiTimeout(() => {
            bCb({ barObj, nextBarObj, feel: "shuffle", stepIndex: beatIdx });
          }, delayMs);
        }

        if (playDrums && dScale > 0.001) {
          if (beatIdx === 0 || beatIdx === 2) {
            this._playKick(time, (beatIdx === 0 ? 0.46 : 0.36) * dScale, dest);
          }
          if (beatIdx === 1 || beatIdx === 3) {
            this._playSnare(time, 0.2 * dScale, dest, roomDest);
          }
          this._playHat(time, (beatIdx === 0 ? 0.11 : 0.08) * dScale, dest, roomDest);
          if (beatIdx === 1 || beatIdx === 3) {
            this._playHat(offTime, 0.065 * dScale, dest, roomDest);
          }
        }
      } else {
        // Emit exact Straight-8th bass step sync (steps 0..5 across the bar)
        if (this.onBassNoteVisual) {
          const bCb = this.onBassNoteVisual;
          const dOn = (time - this.ctx.currentTime) * 1000;
          const dOff = (offTime - this.ctx.currentTime) * 1000;
          if (beatIdx === 0) {
            this._scheduleUiTimeout(() => bCb({ barObj, nextBarObj, feel: "straight", stepIndex: 0 }), dOn);
          } else if (beatIdx === 1) {
            this._scheduleUiTimeout(() => bCb({ barObj, nextBarObj, feel: "straight", stepIndex: 1 }), dOff);
          } else if (beatIdx === 2) {
            this._scheduleUiTimeout(() => bCb({ barObj, nextBarObj, feel: "straight", stepIndex: 2 }), dOn);
            this._scheduleUiTimeout(() => bCb({ barObj, nextBarObj, feel: "straight", stepIndex: 3 }), dOff);
          } else if (beatIdx === 3) {
            this._scheduleUiTimeout(() => bCb({ barObj, nextBarObj, feel: "straight", stepIndex: 4 }), dOn);
            this._scheduleUiTimeout(() => bCb({ barObj, nextBarObj, feel: "straight", stepIndex: 5 }), dOff);
          }
        }

        if (playDrums && dScale > 0.001) {
          if (beatIdx === 0) {
            this._playKick(time, 0.48 * dScale, dest);
          } else if (beatIdx === 2) {
            this._playKick(time, 0.38 * dScale, dest);
            this._playKick(offTime, 0.32 * dScale, dest);
          }
          if (beatIdx === 1 || beatIdx === 3) {
            this._playSnare(time, 0.23 * dScale, dest, roomDest);
          }
          this._playHat(time, (beatIdx === 0 ? 0.11 : 0.085) * dScale, dest, roomDest);
          this._playHat(offTime, 0.055 * dScale, dest, roomDest);
        }
      }

      if (includeClick && this.mix.click && this.volumes.click > 0.001) {
        this._playClick(time, beatIdx === 0, this.transportLeadBus || this.masterGain, this.volumes.click);
      }
    }

    _scheduleBeat(barIdx, beatIdx, time) {
      const barObj = this.progression[barIdx];
      if (!barObj) return;
      const nextBarIdx = this._getNextBarIndex(barIdx);
      const nextBarObj = this.progression[nextBarIdx];

      const delayMs = (time - this.ctx.currentTime) * 1000;
      if (this.onBeatVisual) {
        this._scheduleUiTimeout(() => {
          this.onBeatVisual({
            barIndex: barIdx,
            beatIndex: beatIdx,
            nextBarIndex: nextBarIdx,
            isCountIn: false,
          });
        }, delayMs);
      }

      this._scheduleGrooveParts(barObj, nextBarObj, beatIdx, time, true, 1.0, true);
    }

    _scheduleLickBeat(barIdx, beatIdx, time) {
      const cfg = this.lickConfig;
      if (!cfg) return;
      const lick = cfg.lick;
      const barObj = lick.bars[barIdx];
      if (!barObj) return;
      const nextBarObj = lick.bars[(barIdx + 1) % lick.totalBars];
      const secPerBeat = 60.0 / this.bpm;
      const isEcho = cfg.audioMode === "echo";
      const echoPhase = isEcho ? cfg.echoPhase : null;

      const beatDelayMs = (time - this.ctx.currentTime) * 1000;
      if (cfg.onBeatVisual) {
        const cb = cfg.onBeatVisual;
        this._scheduleUiTimeout(() => {
          cb({ barIndex: barIdx, beatIndex: beatIdx, isCountIn: false, echoPhase });
        }, beatDelayMs);
      }

      const playBand = cfg.audioMode === "both" || cfg.audioMode === "band" || isEcho;
      const playLeadAudio =
        cfg.audioMode === "lick" || cfg.audioMode === "both" || (isEcho && echoPhase === "call");

      if (playBand) {
        const bandScale = playLeadAudio ? 0.78 : 1.0;
        this._scheduleGrooveParts(barObj, nextBarObj, beatIdx, time, false, bandScale, false);
      }

      const leadDest = this.transportLeadBus || this.masterGain;
      for (const ev of lick.events) {
        const effBeat =
          GCT.Licks && GCT.Licks.getEffectiveEventBeat
            ? GCT.Licks.getEffectiveEventBeat(ev, lick.events, this.feel)
            : ev.beat;
        if (ev.bar === barIdx && effBeat >= beatIdx - 0.001 && effBeat < beatIdx + 0.999) {
          const offsetBeats = Math.max(0, effBeat - beatIdx);
          const evTime = time + offsetBeats * secPerBeat;
          // Fuller singing guitar legato ring duration (prevents staccato clipping)
          const durSec = Math.max(0.24, ev.dur * secPerBeat * 1.12);

          if (playLeadAudio && this.lickVolume > 0.001) {
            const perVoiceGain = (ev.notes.length > 1 ? 0.72 : 1.0) * this.lickVolume;
            for (const nt of ev.notes) {
              this.playLeadLickNoteAt(nt.midi, evTime, durSec, {
                tone: this.lickTone,
                bendSemitones: nt.bendSemitones,
                bendRelease: nt.bendRelease,
                slideFromMidi: nt.slideFromMidi,
                legato: nt.legato,
                vibrato: nt.vibrato,
                gainScale: perVoiceGain,
                dest: leadDest,
              });
            }
          }

          if (cfg.onEventVisual) {
            const evCb = cfg.onEventVisual;
            const evIdx = ev.index;
            const evDelayMs = (evTime - this.ctx.currentTime) * 1000;
            this._scheduleUiTimeout(() => {
              evCb(evIdx);
            }, evDelayMs);
          }
        }
      }
    }

    // Immediate audition of a single TAB event (click note or arrow-step while paused)
    playLickEvent(ev, bpm) {
      if (!ev || !ev.notes) return;
      this.ensureContext();
      const secPerBeat = 60.0 / (bpm || 90);
      const durSec = Math.max(0.55, Math.min(2.1, ev.dur * secPerBeat * 1.15));
      const now = this.ctx.currentTime + 0.01;
      const vol = Math.max(0.25, this.lickVolume);
      const perVoiceGain = (ev.notes.length > 1 ? 0.74 : 1.0) * vol;
      for (const nt of ev.notes) {
        this.playLeadLickNoteAt(nt.midi, now, durSec, {
          tone: this.lickTone,
          bendSemitones: nt.bendSemitones,
          bendRelease: nt.bendRelease,
          slideFromMidi: nt.slideFromMidi,
          legato: nt.legato,
          vibrato: nt.vibrato,
          gainScale: perVoiceGain,
        });
      }
    }

    // Immediate audition for clicking a fret on the 4-string Bass Fretboard
    playBassNote(midi) {
      this.ensureContext();
      const now = this.ctx.currentTime + 0.01;
      // Blend fundamental + gentle octave harmonic so low E1..A1 stay clear on PC speakers
      const playableMidi = midi < 36 ? midi + 12 : midi;
      this._playBass(playableMidi, now, 0.95, 0.62);
      if (midi < 36) {
        this._playBass(midi, now, 0.95, 0.36);
      }
    }

    // Plays a warm, 4-second sustained FM Rhodes audition of the selected chord (Tab 1) — preserves v10 +20% boost
    playChordAudition(chord) {
      if (!chord) return;
      this.ensureContext();
      const now = this.ctx.currentTime + 0.015;
      this._playEpianoChord(chord.voicing, now, 4.0, 0.58);
      this._playBass(chord.bassRoot, now, 3.4, 0.44);
    }

    // Metronome click for Tab 2 One Note (All 6 Strings) warmup (immediate or sample-accurate at time)
    playMetronomeClick(accent) {
      this.ensureContext();
      this._playStickClick(this.ctx.currentTime + 0.008, Boolean(accent), this.masterGain);
    }

    playStickClickAt(time, accent) {
      if (!this.ctx) return;
      this._playStickClick(time, Boolean(accent), this.transportLeadBus || this.masterGain);
    }

    // v11/v12/v13: Karplus-Strong physical-modeled clean plucked guitar with PCM buffer cache
    _getKsBuffer(midi, dur) {
      const sr = this.ctx.sampleRate;
      const durBucket = Math.round(dur * 10) / 10;
      const cacheKey = `${midi}:${durBucket}`;
      if (this.ksCache.has(cacheKey)) {
        return this.ksCache.get(cacheKey);
      }
      const fr = GCT.Theory.midiToFreq(midi);
      const bright = 0.56;
      const period = sr / fr - (1 - bright); // compensate 1-sample lowpass phase delay for exact pitch
      const N = Math.max(2, Math.floor(period));
      const len = Math.floor(sr * (durBucket + 0.15));
      const buf = this.ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);

      let mean = 0;
      let lp = 0;
      const pickOffset = Math.floor(N * 0.22);
      for (let i = 0; i < N; i++) {
        lp = lp * 0.42 + (Math.random() * 2 - 1) * 0.58;
        const pick = i > pickOffset ? lp - 0.35 * d[i - pickOffset] : lp;
        d[i] = pick;
        mean += pick;
      }
      mean /= N;
      for (let i = 0; i < N; i++) d[i] -= mean;

      const decay = Math.min(0.9982, Math.max(0.9925, 1 - 0.0032 * (220 / Math.max(82, fr))));
      for (let i = N; i < len; i++) {
        const idx0 = i - period;
        const i0 = Math.floor(idx0);
        const frac0 = idx0 - i0;
        const s0 = i0 >= 0 && i0 + 1 < len ? d[i0] + frac0 * (d[i0 + 1] - d[i0]) : 0;
        const idx1 = idx0 - 1;
        const i1 = Math.floor(idx1);
        const frac1 = idx1 - i1;
        const s1 = i1 >= 0 && i1 + 1 < len ? d[i1] + frac1 * (d[i1 + 1] - d[i1]) : 0;
        d[i] = decay * (bright * s0 + (1 - bright) * s1);
      }

      if (this.ksCache.size >= 160) {
        const firstKey = this.ksCache.keys().next().value;
        this.ksCache.delete(firstKey);
      }
      this.ksCache.set(cacheKey, buf);
      return buf;
    }

    playDrillNoteAt(midi, startTime, durationSec, gainScale) {
      this.ensureContext();
      const t = Math.max(this.ctx.currentTime + 0.004, startTime);
      const dur = Math.max(0.24, durationSec || 0.95);
      const scale = gainScale !== undefined ? gainScale : 1.0;
      const buf = this._getKsBuffer(midi, dur);

      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const body = this.ctx.createBiquadFilter();
      body.type = "peaking";
      body.frequency.setValueAtTime(195, t);
      body.Q.setValueAtTime(1.3, t);
      body.gain.setValueAtTime(3.5, t);

      const air = this.ctx.createBiquadFilter();
      air.type = "lowpass";
      air.frequency.setValueAtTime(4200, t);

      const outG = this.ctx.createGain();
      const peak = 0.72 * scale;
      outG.gain.setValueAtTime(peak, t);
      outG.gain.setValueAtTime(peak * 0.9, t + Math.max(0.05, dur - 0.14));
      outG.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.1);

      src.connect(body);
      body.connect(air);
      air.connect(outG);
      outG.connect(this.masterGain);
      if (this.roomSend) outG.connect(this.roomSend);

      src.start(t);
      src.stop(t + dur + 0.14);

      const entry = { src, outG, startTime: t };
      this.activeDrillVoices.push(entry);
      src.onended = () => {
        const idx = this.activeDrillVoices.indexOf(entry);
        if (idx !== -1) this.activeDrillVoices.splice(idx, 1);
      };
    }

    playDrillNote(midi, delaySec, durationSec, gainScale) {
      this.ensureContext();
      this.playDrillNoteAt(midi, this.ctx.currentTime + 0.01 + (delaySec || 0), durationSec, gainScale);
    }

    // v12: Chord-Tone Ear Quiz — plays sustained I7/i7 chord + target note cleanly above it
    _playTrackedQuizChord(chordObj, startTime, durationSec, chordVol, bassVol) {
      const qBus = this.ctx.createGain();
      qBus.gain.setValueAtTime(1.0, startTime);
      qBus.connect(this.dspBus);
      this.activeQuizChordBuses.push(qBus);
      this._playEpianoChord(chordObj.voicing, startTime, durationSec, chordVol, qBus, null);
      this._playBass(chordObj.bassRoot, startTime, Math.max(0.8, durationSec - 0.35), bassVol, qBus);
      window.setTimeout(() => {
        const idx = this.activeQuizChordBuses.indexOf(qBus);
        if (idx !== -1) this.activeQuizChordBuses.splice(idx, 1);
      }, (durationSec + 0.4) * 1000);
    }

    playChordToneQuiz(chordObj, targetMidi, mode) {
      if (!chordObj) return;
      this.ensureContext();
      this.stopDrillAudio();
      const now = this.ctx.currentTime + 0.015;
      if (mode === true || mode === "chord") {
        this._playTrackedQuizChord(chordObj, now, 2.3, 0.50, 0.38);
      } else if (mode === "note") {
        this.playDrillNoteAt(targetMidi, now, 1.45, 1.04);
      } else if (mode === "together") {
        this._playTrackedQuizChord(chordObj, now, 2.35, 0.44, 0.34);
        this.playDrillNoteAt(targetMidi, now, 1.85, 1.04);
      } else {
        this._playTrackedQuizChord(chordObj, now, 2.6, 0.44, 0.34);
        this.playDrillNoteAt(targetMidi, now + 0.72, 1.45, 1.04);
      }
    }

    playChordToneResolution(chordObj, rootMidi, resSteps) {
      if (!chordObj || !resSteps || !resSteps.length) return;
      this.ensureContext();
      this.stopDrillAudio();
      const now = this.ctx.currentTime + 0.015;
      const totalDur = Math.max(1.8, 0.3 + resSteps.length * 0.34 + 0.85);
      this._playTrackedQuizChord(chordObj, now, totalDur, 0.36, 0.28);
      resSteps.forEach((semi, idx) => {
        const isLast = idx === resSteps.length - 1;
        this.playDrillNoteAt(rootMidi + semi, now + 0.16 + idx * 0.33, isLast ? 0.95 : 0.42, 0.94);
      });
    }

    // Interval Ear Quiz playback: cancels any prior ringing/scheduled quiz audio so notes never collide
    playQuizInterval(rootMidi, semi, style, dir, octShift) {
      this.ensureContext();
      this.stopDrillAudio();
      const shift = octShift || 0;
      const tMidi = rootMidi + semi + shift;
      const first = dir === "down" ? tMidi : rootMidi;
      const second = dir === "down" ? rootMidi : tMidi;
      if (style === "harmonic") {
        this.playDrillNote(rootMidi, 0, 1.35, 0.85);
        this.playDrillNote(tMidi, 0, 1.35, 0.85);
      } else if (style === "both") {
        this.playDrillNote(first, 0, 0.85, 1.0);
        this.playDrillNote(second, 0.58, 1.2, 1.0);
        this.playDrillNote(rootMidi, 1.82, 1.35, 0.85);
        this.playDrillNote(tMidi, 1.82, 1.35, 0.85);
      } else {
        this.playDrillNote(first, 0, 0.85, 1.0);
        this.playDrillNote(second, 0.58, 1.2, 1.0);
      }
    }

    // Melodic resolution back to the Root (cancels any pending Both/Harmonic notes first!)
    playIntervalResolution(rootMidi, semi, octShift) {
      this.ensureContext();
      this.stopDrillAudio();
      const iv = GCT.Theory.DRILL_INTERVALS[semi];
      if (!iv || !iv.res) return;
      const shift = octShift || 0;
      iv.res.forEach((stepSemi, idx) => {
        const isLast = idx === iv.res.length - 1;
        this.playDrillNote(rootMidi + shift + stepSemi, 0.16 + idx * 0.34, isLast ? 0.95 : 0.42, 0.88);
      });
    }

    // Singing ADSR lead voice exclusively for Tab 3 Licks (Warm Amp | Clean | Rhodes)
    playLeadLickNoteAt(midi, startTime, durationSec, opts) {
      const o = opts || {};
      const tone = o.tone || "amp";
      const dur = Math.max(0.18, durationSec || 0.85);
      const now = startTime;
      const baseFreq = GCT.Theory.midiToFreq(midi);
      const initialFreq = o.slideFromMidi ? GCT.Theory.midiToFreq(o.slideFromMidi) : baseFreq;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const o2Gain = this.ctx.createGain();
      const envGain = this.ctx.createGain();

      // Configure oscillator blend per lead tone
      let peakGain = 0.28 * (o.gainScale || 1.0);
      if (tone === "amp") {
        osc1.type = "triangle";
        osc2.type = "sawtooth";
        o2Gain.gain.setValueAtTime(o.legato ? 0.32 : 0.42, now);
      } else if (tone === "clean") {
        osc1.type = "triangle";
        osc2.type = "sine";
        o2Gain.gain.setValueAtTime(0.28, now);
        peakGain = 0.3 * (o.gainScale || 1.0);
      } else {
        // "rhodes" lead
        osc1.type = "sine";
        osc2.type = "triangle";
        o2Gain.gain.setValueAtTime(0.26, now);
        o2Gain.gain.exponentialRampToValueAtTime(0.05, now + Math.min(0.22, dur));
        peakGain = 0.32 * (o.gainScale || 1.0);
      }

      const harmonicMult = tone === "rhodes" ? 2 : 1;
      osc1.frequency.setValueAtTime(initialFreq, now);
      osc2.frequency.setValueAtTime(initialFreq * harmonicMult, now);

      if (o.slideFromMidi) {
        const slideEnd = now + Math.min(0.065, dur * 0.35);
        osc1.frequency.exponentialRampToValueAtTime(baseFreq, slideEnd);
        osc2.frequency.exponentialRampToValueAtTime(baseFreq * harmonicMult, slideEnd);
      }

      // Smooth continuous pitch bend / quarter-step blues curl
      if (o.bendSemitones && o.bendSemitones > 0) {
        const targetFreq = GCT.Theory.midiToFreq(midi + o.bendSemitones);
        const isCurl = o.bendSemitones < 0.6;
        const rampStart = now + (isCurl ? Math.min(0.05, dur * 0.14) : 0.025);
        const rampEnd = now + Math.min(isCurl ? 0.16 : 0.17, dur * 0.44);
        osc1.frequency.setValueAtTime(baseFreq, rampStart);
        osc2.frequency.setValueAtTime(baseFreq * harmonicMult, rampStart);
        osc1.frequency.exponentialRampToValueAtTime(targetFreq, rampEnd);
        osc2.frequency.exponentialRampToValueAtTime(targetFreq * harmonicMult, rampEnd);

        if (o.bendRelease && dur > 0.25) {
          const relStart = now + dur * 0.56;
          const relEnd = now + dur * 0.85;
          osc1.frequency.setValueAtTime(targetFreq, relStart);
          osc2.frequency.setValueAtTime(targetFreq * harmonicMult, relStart);
          osc1.frequency.exponentialRampToValueAtTime(baseFreq, relEnd);
          osc2.frequency.exponentialRampToValueAtTime(baseFreq * harmonicMult, relEnd);
        }
      }

      // Delayed subtle vocal vibrato LFO on held notes (modulates both oscillators to prevent beating)
      if (o.vibrato && dur >= 0.4) {
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.type = "sine";
        lfo.frequency.setValueAtTime(5.3, now);
        const depthHz = baseFreq * 0.0085;
        const rampEnd = now + Math.min(0.35, dur * 0.45);
        lfoGain.gain.setValueAtTime(0.0001, now);
        lfoGain.gain.setValueAtTime(0.0001, now + 0.15);
        lfoGain.gain.linearRampToValueAtTime(depthHz, rampEnd);
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.frequency);
        if (harmonicMult === 1) {
          lfoGain.connect(osc2.frequency);
        } else {
          const lfoGain2 = this.ctx.createGain();
          lfoGain2.gain.setValueAtTime(0.0001, now);
          lfoGain2.gain.setValueAtTime(0.0001, now + 0.15);
          lfoGain2.gain.linearRampToValueAtTime(depthHz * harmonicMult, rampEnd);
          lfo.connect(lfoGain2);
          lfoGain2.connect(osc2.frequency);
        }
        lfo.start(now);
        lfo.stop(now + dur + 0.14);
      }

      // Singing ADSR Sustain Envelope (holds ~65% body across 85% of duration + 85ms smooth tail)
      const attackSec = o.legato ? 0.018 : 0.008;
      const decayEnd = now + attackSec + Math.min(0.09, dur * 0.22);
      const releaseStart = now + Math.max(attackSec + 0.05, dur * 0.86);
      const releaseEnd = now + dur + 0.085;

      envGain.gain.setValueAtTime(0.0001, now);
      envGain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
      envGain.gain.linearRampToValueAtTime(peakGain * 0.68, decayEnd);
      envGain.gain.linearRampToValueAtTime(peakGain * 0.54, releaseStart);
      envGain.gain.exponentialRampToValueAtTime(0.0008, releaseEnd);

      // Tone-shaping chain
      if (tone === "amp") {
        // Warm Blues Amp: soft-clip tube shaper -> cabinet mid-warmth -> cabinet lowpass
        const shaper = this.ctx.createWaveShaper();
        shaper.curve = this.tubeCurve;
        shaper.oversample = "2x";

        const cabMid = this.ctx.createBiquadFilter();
        cabMid.type = "peaking";
        cabMid.frequency.setValueAtTime(1050, now);
        cabMid.Q.setValueAtTime(1.1, now);
        cabMid.gain.setValueAtTime(3.2, now);

        const cabLp = this.ctx.createBiquadFilter();
        cabLp.type = "lowpass";
        cabLp.frequency.setValueAtTime(o.legato ? 2400 : 2950, now);
        cabLp.frequency.linearRampToValueAtTime(1850, releaseStart);

        osc1.connect(shaper);
        osc2.connect(o2Gain);
        o2Gain.connect(shaper);
        shaper.connect(cabMid);
        cabMid.connect(cabLp);
        cabLp.connect(envGain);
      } else if (tone === "clean") {
        const cleanLp = this.ctx.createBiquadFilter();
        cleanLp.type = "lowpass";
        cleanLp.frequency.setValueAtTime(o.legato ? 1900 : 2400, now);
        cleanLp.frequency.linearRampToValueAtTime(1400, releaseStart);

        osc1.connect(cleanLp);
        osc2.connect(o2Gain);
        o2Gain.connect(cleanLp);
        cleanLp.connect(envGain);
      } else {
        const epLp = this.ctx.createBiquadFilter();
        epLp.type = "lowpass";
        epLp.frequency.setValueAtTime(2200, now);
        epLp.frequency.exponentialRampToValueAtTime(980, releaseEnd);

        osc1.connect(epLp);
        osc2.connect(o2Gain);
        o2Gain.connect(epLp);
        epLp.connect(envGain);
      }

      envGain.connect(o.dest || this.masterGain);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(releaseEnd + 0.03);
      osc2.stop(releaseEnd + 0.03);
    }

    // v11/v16: Multi-voice Keys / Synth chord engine (FM Rhodes | Wurlitzer EP | Acoustic Piano | Warm Jazz Organ | Warm Synth Pad)
    _playEpianoChord(midiNotes, time, duration, volume, dest, roomDest) {
      const outDest = dest || this.dspBus;
      const wetDest = roomDest === undefined ? this.roomSend : roomDest;
      const tone = this.keysTone || "rhodes";
      const bus = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";

      if (tone === "wurli") {
        lp.frequency.setValueAtTime(2600, time);
        lp.frequency.exponentialRampToValueAtTime(920, time + duration);
      } else if (tone === "piano") {
        lp.frequency.setValueAtTime(3800, time);
        lp.frequency.exponentialRampToValueAtTime(1150, time + duration);
      } else if (tone === "organ") {
        lp.frequency.setValueAtTime(2100, time);
      } else if (tone === "pad") {
        lp.frequency.setValueAtTime(1250, time);
        lp.frequency.linearRampToValueAtTime(900, time + duration);
      } else {
        lp.frequency.setValueAtTime(3000, time);
        lp.frequency.exponentialRampToValueAtTime(1050, time + duration);
      }

      const trem = this.ctx.createGain();
      trem.gain.setValueAtTime(1.0, time);
      if (tone === "rhodes" || tone === "wurli" || tone === "organ") {
        const lfo = this.ctx.createOscillator();
        const lfoG = this.ctx.createGain();
        lfo.type = "sine";
        lfo.frequency.setValueAtTime(tone === "organ" ? 5.8 : tone === "wurli" ? 5.3 : 4.5, time);
        lfoG.gain.setValueAtTime(tone === "organ" ? 0.08 : tone === "wurli" ? 0.09 : 0.07, time);
        lfo.connect(lfoG);
        lfoG.connect(trem.gain);
        lfo.start(time);
        lfo.stop(time + duration + 0.08);
      }

      const peak = (volume * (tone === "organ" ? 0.64 : tone === "pad" ? 0.72 : 0.78)) / Math.sqrt(midiNotes.length);
      bus.gain.setValueAtTime(0.0001, time);
      if (tone === "organ") {
        bus.gain.linearRampToValueAtTime(peak, time + 0.015);
        bus.gain.setValueAtTime(peak * 0.92, time + Math.max(0.04, duration - 0.06));
        bus.gain.exponentialRampToValueAtTime(0.0008, time + duration + 0.03);
      } else if (tone === "pad") {
        const atk = Math.min(0.095, duration * 0.25);
        bus.gain.linearRampToValueAtTime(peak, time + atk);
        bus.gain.linearRampToValueAtTime(peak * 0.78, time + Math.max(atk + 0.05, duration * 0.75));
        bus.gain.exponentialRampToValueAtTime(0.0008, time + duration + 0.08);
      } else if (tone === "piano") {
        bus.gain.linearRampToValueAtTime(peak * 1.12, time + 0.006);
        bus.gain.exponentialRampToValueAtTime(peak * 0.45, time + Math.min(0.24, duration * 0.35));
        bus.gain.exponentialRampToValueAtTime(0.0008, time + duration);
      } else {
        bus.gain.linearRampToValueAtTime(peak, time + 0.01);
        bus.gain.linearRampToValueAtTime(peak * 0.65, time + Math.min(0.28, duration * 0.42));
        bus.gain.exponentialRampToValueAtTime(0.0008, time + duration);
      }

      lp.connect(trem);
      trem.connect(bus);
      bus.connect(outDest);
      if (wetDest) bus.connect(wetDest);

      midiNotes.forEach((midi, idx) => {
        const nt = time + idx * (tone === "organ" || tone === "pad" ? 0.003 : 0.007);
        const fr = GCT.Theory.midiToFreq(midi);

        if (tone === "organ") {
          // Clean drawbar sine harmonics (8' + 4' + 2-2/3') — warm, zero crackle
          const drawbars = [[1, 0.68], [2, 0.34], [3, 0.14]];
          for (const [mult, amp] of drawbars) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(fr * mult, nt);
            g.gain.setValueAtTime(amp, nt);
            osc.connect(g);
            g.connect(lp);
            osc.start(nt);
            osc.stop(time + duration + 0.06);
          }
        } else if (tone === "piano") {
          const o1 = this.ctx.createOscillator();
          const o2 = this.ctx.createOscillator();
          const g2 = this.ctx.createGain();
          o1.type = "triangle";
          o2.type = "sine";
          o1.frequency.setValueAtTime(fr, nt);
          o2.frequency.setValueAtTime(fr * 2.0, nt);
          g2.gain.setValueAtTime(0.32, nt);
          g2.gain.exponentialRampToValueAtTime(0.04, nt + Math.min(0.35, duration));
          o1.connect(lp);
          o2.connect(g2);
          g2.connect(lp);
          o1.start(nt);
          o2.start(nt);
          o1.stop(time + duration + 0.05);
          o2.stop(time + duration + 0.05);
        } else if (tone === "pad") {
          const o1 = this.ctx.createOscillator();
          const o2 = this.ctx.createOscillator();
          const g2 = this.ctx.createGain();
          o1.type = "triangle";
          o2.type = "sine";
          o1.frequency.setValueAtTime(fr * 0.997, nt);
          o2.frequency.setValueAtTime(fr * 1.003, nt);
          g2.gain.setValueAtTime(0.65, nt);
          o1.connect(lp);
          o2.connect(g2);
          g2.connect(lp);
          o1.start(nt);
          o2.start(nt);
          o1.stop(time + duration + 0.1);
          o2.stop(time + duration + 0.1);
        } else {
          // "rhodes" (2-Op FM bell tine) or "wurli" (reed 2x FM bark)
          const isWurli = tone === "wurli";
          const car = this.ctx.createOscillator();
          const mod = this.ctx.createOscillator();
          const modG = this.ctx.createGain();
          const tine = this.ctx.createOscillator();
          const tineG = this.ctx.createGain();

          car.type = "sine";
          car.frequency.setValueAtTime(fr, nt);
          mod.type = "sine";
          mod.frequency.setValueAtTime(fr * (isWurli ? 2.0 : 1.0), nt);
          modG.gain.setValueAtTime(fr * (isWurli ? 1.85 : 1.35), nt);
          modG.gain.exponentialRampToValueAtTime(fr * (isWurli ? 0.16 : 0.1), nt + Math.min(isWurli ? 0.22 : 0.3, duration));
          mod.connect(modG);
          modG.connect(car.frequency);

          tine.type = "sine";
          tine.frequency.setValueAtTime(fr * (isWurli ? 4.0 : 7.0), nt);
          tineG.gain.setValueAtTime(isWurli ? 0.04 : 0.05, nt);
          tineG.gain.exponentialRampToValueAtTime(0.0005, nt + 0.07);

          car.connect(lp);
          tine.connect(tineG);
          tineG.connect(lp);

          car.start(nt);
          mod.start(nt);
          tine.start(nt);
          car.stop(time + duration + 0.05);
          mod.stop(time + duration + 0.05);
          tine.stop(nt + 0.085);
        }
      });
    }

    // v11/v16: Multi-tone Bass engine (Relaxed Upright [default] | Vintage P-Bass | Deep Finger | Muted Flatwound)
    _playBass(midi, time, duration, volume, dest) {
      const outDest = dest || this.dspBus;
      const tone = this.bassTone || "upright";
      const fr = GCT.Theory.midiToFreq(midi);
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      let effDur = duration;
      let atk = 0.032;
      let peak = volume * 0.62;

      if (tone === "pbass") {
        o1.type = "triangle";
        o2.type = "sawtooth";
        o1.frequency.setValueAtTime(fr, time);
        o2.frequency.setValueAtTime(fr, time);
        g2.gain.setValueAtTime(0.1, time);
        g2.gain.exponentialRampToValueAtTime(0.03, time + 0.18);
        lp.frequency.setValueAtTime(460, time);
        lp.frequency.exponentialRampToValueAtTime(195, time + Math.min(0.32, duration));
        atk = 0.02;
      } else if (tone === "finger") {
        o1.type = "sine";
        o2.type = "sine";
        o1.frequency.setValueAtTime(fr, time);
        o2.frequency.setValueAtTime(fr * 2.0, time);
        g2.gain.setValueAtTime(0.14, time);
        g2.gain.exponentialRampToValueAtTime(0.04, time + 0.22);
        lp.frequency.setValueAtTime(280, time);
        lp.frequency.exponentialRampToValueAtTime(140, time + Math.min(0.35, duration));
        atk = 0.026;
        peak = volume * 0.68;
      } else if (tone === "muted") {
        o1.type = "triangle";
        o2.type = "sine";
        o1.frequency.setValueAtTime(fr, time);
        o2.frequency.setValueAtTime(fr * 0.5, time);
        g2.gain.setValueAtTime(0.12, time);
        lp.frequency.setValueAtTime(360, time);
        lp.frequency.exponentialRampToValueAtTime(155, time + Math.min(0.2, duration));
        effDur = Math.max(0.16, duration * 0.58);
        atk = 0.016;
      } else {
        // "upright" — relaxed, warm, un-punchy acoustic upright bass (v16 default)
        o1.type = "sine";
        o2.type = "triangle";
        o1.frequency.setValueAtTime(fr, time);
        o2.frequency.setValueAtTime(fr, time);
        g2.gain.setValueAtTime(0.22, time);
        g2.gain.exponentialRampToValueAtTime(0.07, time + 0.25);
        lp.frequency.setValueAtTime(320, time);
        lp.frequency.exponentialRampToValueAtTime(145, time + Math.min(0.36, duration));
        atk = 0.034;
        peak = volume * 0.64;
      }

      lp.type = "lowpass";
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + atk);
      gain.gain.linearRampToValueAtTime(peak * 0.82, time + Math.min(atk + 0.14, effDur * 0.55));
      gain.gain.exponentialRampToValueAtTime(0.001, time + effDur);

      o1.connect(lp);
      o2.connect(g2);
      g2.connect(lp);
      lp.connect(gain);
      gain.connect(outDest);

      o1.start(time);
      o2.start(time);
      o1.stop(time + effDur + 0.04);
      o2.stop(time + effDur + 0.04);
    }

    // v11/v16: Multi-kit Kick (Studio | Jazz Brushes | Tight Dry | Rimshot Lounge)
    _playKick(time, volume, dest) {
      const outDest = dest || this.dspBus;
      const kit = this.drumKit || "studio";
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";

      if (kit === "brushes") {
        osc.frequency.setValueAtTime(112, time);
        osc.frequency.exponentialRampToValueAtTime(48, time + 0.09);
        gain.gain.setValueAtTime(volume * 0.68, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
      } else if (kit === "dry") {
        osc.frequency.setValueAtTime(165, time);
        osc.frequency.exponentialRampToValueAtTime(54, time + 0.045);
        osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
        gain.gain.setValueAtTime(volume * 0.94, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
      } else if (kit === "rim") {
        osc.frequency.setValueAtTime(125, time);
        osc.frequency.exponentialRampToValueAtTime(50, time + 0.075);
        gain.gain.setValueAtTime(volume * 0.78, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
      } else {
        osc.frequency.setValueAtTime(150, time);
        osc.frequency.exponentialRampToValueAtTime(52, time + 0.065);
        osc.frequency.exponentialRampToValueAtTime(38, time + 0.21);
        gain.gain.setValueAtTime(volume * 0.92, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
      }

      osc.connect(gain);
      gain.connect(outDest);
      osc.start(time);
      osc.stop(time + 0.26);

      if (kit === "studio" || kit === "dry") {
        const click = this.ctx.createBufferSource();
        click.buffer = this.noiseBuffer;
        const cf = this.ctx.createBiquadFilter();
        cf.type = "bandpass";
        cf.frequency.setValueAtTime(kit === "dry" ? 2300 : 1900, time);
        cf.Q.setValueAtTime(1.4, time);
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(volume * (kit === "dry" ? 0.24 : 0.2), time);
        cg.gain.exponentialRampToValueAtTime(0.001, time + 0.014);
        click.connect(cf);
        cf.connect(cg);
        cg.connect(outDest);
        click.start(time);
        click.stop(time + 0.022);
      }
    }

    // v11/v16: Multi-kit Snare (Studio | Jazz Brushes | Tight Dry | Rimshot Lounge)
    _playSnare(time, volume, dest, roomDest) {
      const outDest = dest || this.dspBus;
      const kit = this.drumKit || "studio";
      const wetDest = kit === "dry" ? null : (roomDest === undefined ? this.roomSend : roomDest);

      if (kit === "brushes") {
        // Soft brushed swish (no sharp crack)
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(2800, time);
        bp.Q.setValueAtTime(0.85, time);
        const wg = this.ctx.createGain();
        wg.gain.setValueAtTime(0.0001, time);
        wg.gain.linearRampToValueAtTime(volume * 0.62, time + 0.018);
        wg.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
        src.connect(bp);
        bp.connect(wg);
        wg.connect(outDest);
        if (wetDest) wg.connect(wetDest);
        src.start(time);
        src.stop(time + 0.21);
        return;
      }

      if (kit === "rim") {
        // Woody cross-stick rimshot
        const rim = this.ctx.createOscillator();
        const bp = this.ctx.createBiquadFilter();
        const rg = this.ctx.createGain();
        rim.type = "triangle";
        rim.frequency.setValueAtTime(1180, time);
        rim.frequency.exponentialRampToValueAtTime(640, time + 0.022);
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1450, time);
        bp.Q.setValueAtTime(2.6, time);
        rg.gain.setValueAtTime(volume * 0.95, time);
        rg.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
        rim.connect(bp);
        bp.connect(rg);
        rg.connect(outDest);
        if (wetDest) rg.connect(wetDest);
        rim.start(time);
        rim.stop(time + 0.055);
        return;
      }

      const isDry = kit === "dry";
      const sh1 = this.ctx.createOscillator();
      const sh2 = this.ctx.createOscillator();
      const shG = this.ctx.createGain();
      sh1.type = "triangle";
      sh2.type = "sine";
      sh1.frequency.setValueAtTime(isDry ? 225 : 205, time);
      sh1.frequency.exponentialRampToValueAtTime(isDry ? 158 : 142, time + 0.055);
      sh2.frequency.setValueAtTime(340, time);
      sh2.frequency.exponentialRampToValueAtTime(235, time + 0.045);
      shG.gain.setValueAtTime(volume * 0.52, time);
      shG.gain.exponentialRampToValueAtTime(0.001, time + (isDry ? 0.075 : 0.11));
      sh1.connect(shG);
      sh2.connect(shG);
      shG.connect(outDest);
      if (wetDest) shG.connect(wetDest);
      sh1.start(time);
      sh2.start(time);
      sh1.stop(time + 0.12);
      sh2.stop(time + 0.12);

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(isDry ? 1400 : 1100, time);
      const pk = this.ctx.createBiquadFilter();
      pk.type = "peaking";
      pk.frequency.setValueAtTime(3400, time);
      pk.Q.setValueAtTime(1.2, time);
      pk.gain.setValueAtTime(4.5, time);
      const wg = this.ctx.createGain();
      wg.gain.setValueAtTime(volume * 0.78, time);
      wg.gain.exponentialRampToValueAtTime(0.001, time + (isDry ? 0.095 : 0.16));
      src.connect(hp);
      hp.connect(pk);
      pk.connect(wg);
      wg.connect(outDest);
      if (wetDest) wg.connect(wetDest);
      src.start(time);
      src.stop(time + 0.18);
    }

    // v11/v16: Multi-kit Hi-Hat / Ride shimmer (Studio | Jazz Brushes | Tight Dry | Rimshot Lounge)
    _playHat(time, volume, dest, roomDest) {
      const outDest = dest || this.dspBus;
      const kit = this.drumKit || "studio";
      const wetDest = kit === "dry" ? null : (roomDest === undefined ? this.roomSend : roomDest);
      const partials = kit === "brushes" ? [340, 485, 618, 842, 920, 1290] : [296, 421, 514, 712, 756, 1088];
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(kit === "brushes" ? 7200 : kit === "dry" ? 9600 : 8800, time);
      bp.Q.setValueAtTime(1.1, time);
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(kit === "brushes" ? 5200 : 6500, time);
      const g = this.ctx.createGain();
      const dur = kit === "brushes" ? 0.115 : kit === "dry" ? 0.042 : 0.068;
      const lvl = kit === "brushes" ? 0.78 : kit === "rim" ? 0.85 : 1.15;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(volume * lvl, time + (kit === "brushes" ? 0.008 : 0.003));
      g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
      bp.connect(hp);
      hp.connect(g);
      g.connect(outDest);
      if (wetDest) g.connect(wetDest);
      for (const f of partials) {
        const osc = this.ctx.createOscillator();
        osc.type = "square";
        osc.frequency.setValueAtTime(f, time);
        osc.connect(bp);
        osc.start(time);
        osc.stop(time + dur + 0.015);
      }
    }

    _playStickClick(time, isAccent, dest) {
      const outDest = dest || this.masterGain;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isAccent ? 1850 : 1420, time);
      osc.frequency.exponentialRampToValueAtTime(isAccent ? 920 : 720, time + 0.025);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(isAccent ? 2100 : 1600, time);
      filter.Q.setValueAtTime(2.2, time);

      gain.gain.setValueAtTime(isAccent ? 0.32 : 0.23, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.042);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(outDest);
      osc.start(time);
      osc.stop(time + 0.05);
    }

    _playClick(time, isAccent, dest, volScale) {
      const outDest = dest || this.masterGain;
      const scale = volScale !== undefined ? volScale : 1.0;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isAccent ? 1320 : 880, time);
      gain.gain.setValueAtTime((isAccent ? 0.18 : 0.11) * scale, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);
      osc.connect(gain);
      gain.connect(outDest);
      osc.start(time);
      osc.stop(time + 0.045);
    }

    // v11: Karplus-Strong clean plucked guitar for fretboard clicks across Tabs 1, 2, 3, and 4
    playGuitarNote(midi, durationSec) {
      this.playDrillNote(midi, 0, durationSec || 0.95, 0.88);
    }
  }

  GCT.Audio = BluesAudioEngine;
})();
