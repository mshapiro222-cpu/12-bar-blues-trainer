(function () {
  "use strict";

  const GCT = (window.GCT = window.GCT || {});

  class BluesAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
      this.tubeCurve = null;

      this.isPlaying = false;
      this.playbackKind = "jam"; // "jam" | "lick"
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

      this.progression = [];
      this.loopStartBar = 0;
      this.loopEndBar = 11;

      this.currentBar = 0;
      this.currentBeat = 0;
      this.nextBeatTime = 0;

      this.lickConfig = null;
      this.vampBarObj = null;
      this.droneNodes = null;
      this.onBeatVisual = null;
      this.onBassNoteVisual = null; // callback({ barObj, nextBarObj, feel, stepIndex })
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.78;
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer(0.25);
        this.tubeCurve = this._makeTubeCurve(2.4);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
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
      const id = window.setTimeout(() => {
        this.pendingTimers = this.pendingTimers.filter((t) => t !== id);
        if (this.isPlaying) fn();
      }, Math.max(0, delayMs));
      this.pendingTimers.push(id);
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
      this.playbackKind = "jam";
      this.lickConfig = null;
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

      this.playbackKind = "lick";
      this.bpm = bpm || lick.defaultBpm || 90;
      this.feel = feel || lick.feel || "shuffle";
      this.countInEnabled = Boolean(countIn);
      this.lickConfig = {
        lick,
        audioMode: audioMode || "both",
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
      this.playbackKind = "vamp";
      this.vampBarObj = barObj;
      this.bpm = bpm || 92;
      this.feel = feel || "shuffle";
      this.countInRemaining = 0;
      this.isPlaying = true;
      this.currentBar = 0;
      this.currentBeat = 0;
      this.nextBeatTime = this.ctx.currentTime + 0.05;
      this.timerId = window.setInterval(() => this._scheduler(), 25);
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

    stop() {
      this.isPlaying = false;
      this.countInRemaining = 0;
      this.lickConfig = null;
      this._stopDroneNodes();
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
      const scheduleAhead = 0.14;
      while (this.nextBeatTime < this.ctx.currentTime + scheduleAhead) {
        if (this.countInRemaining > 0) {
          const countBeatIdx = 4 - this.countInRemaining;
          this._scheduleCountInBeat(countBeatIdx, this.nextBeatTime);
          this.countInRemaining--;
          this.nextBeatTime += 60.0 / this.bpm;
        } else if (this.playbackKind === "lick" && this.lickConfig) {
          if (this.lickConfig.finishedScheduling) break;
          this._scheduleLickBeat(this.currentBar, this.currentBeat, this.nextBeatTime);
          this._advanceLickBeat();
        } else if (this.playbackKind === "vamp" && this.vampBarObj) {
          this._scheduleGrooveParts(this.vampBarObj, this.vampBarObj, this.currentBeat, this.nextBeatTime, false, 0.88);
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
          if (cfg.loop) {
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
      this._playStickClick(time, countBeatIdx === 0);
      const delayMs = (time - this.ctx.currentTime) * 1000;

      if (this.playbackKind === "lick" && this.lickConfig && this.lickConfig.onBeatVisual) {
        const cb = this.lickConfig.onBeatVisual;
        this._scheduleUiTimeout(() => {
          cb({ barIndex: 0, beatIndex: countBeatIdx, isCountIn: true });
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

    _scheduleGrooveParts(barObj, nextBarObj, beatIdx, time, includeClick, bandGainScale) {
      const secPerBeat = 60.0 / this.bpm;
      const isShuffle = this.feel === "shuffle";
      const offRatio = isShuffle ? 2 / 3 : 0.5;
      const offTime = time + secPerBeat * offRatio;
      const scale = bandGainScale !== undefined ? bandGainScale : 1.0;

      const root = barObj.chord.bassRoot;
      const walkType = barObj.chord.bassWalk || "dom";
      const nextRoot = nextBarObj ? nextBarObj.chord.bassRoot : root;
      const thirdStep = walkType === "dom" ? 4 : 3;
      const fifthStep = walkType === "halfdim" ? 6 : 7;
      const steadyFourthStep = walkType === "dom" ? 9 : 10;

      if (isShuffle) {
        if (this.mix.chords) {
          if (beatIdx === 0) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 1.45, 0.24 * scale);
          } else if (beatIdx === 1) {
            this._playEpianoChord(barObj.chord.voicing, offTime, secPerBeat * 0.65, 0.14 * scale);
          } else if (beatIdx === 2) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 0.75, 0.16 * scale);
          } else if (beatIdx === 3) {
            this._playEpianoChord(barObj.chord.voicing, offTime, secPerBeat * 0.45, 0.13 * scale);
          }
        }

        if (this.mix.bass) {
          let bassMidi = root;
          if (beatIdx === 0) bassMidi = root;
          else if (beatIdx === 1) bassMidi = root + thirdStep;
          else if (beatIdx === 2) bassMidi = root + fifthStep;
          else if (beatIdx === 3) {
            if (nextRoot !== root) {
              bassMidi = nextRoot > root ? nextRoot - 1 : nextRoot + 1;
            } else {
              bassMidi = root + steadyFourthStep;
            }
          }
          this._playBass(bassMidi, time, secPerBeat * 0.88, (beatIdx === 0 ? 0.34 : 0.28) * scale);
        }
        // Emit live bass step sync even if bass track is muted (great for playing along on real bass!)
        if (this.onBassNoteVisual) {
          const bCb = this.onBassNoteVisual;
          const delayMs = (time - this.ctx.currentTime) * 1000;
          this._scheduleUiTimeout(() => {
            bCb({ barObj, nextBarObj, feel: "shuffle", stepIndex: beatIdx });
          }, delayMs);
        }

        if (this.mix.drums) {
          if (beatIdx === 0 || beatIdx === 2) {
            this._playKick(time, (beatIdx === 0 ? 0.46 : 0.36) * scale);
          }
          if (beatIdx === 1 || beatIdx === 3) {
            this._playSnare(time, 0.2 * scale);
          }
          this._playHat(time, (beatIdx === 0 ? 0.11 : 0.08) * scale);
          if (beatIdx === 1 || beatIdx === 3) {
            this._playHat(offTime, 0.065 * scale);
          }
        }
      } else {
        if (this.mix.chords) {
          if (beatIdx === 0) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 1.55, 0.25 * scale);
          } else if (beatIdx === 1) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 0.55, 0.11 * scale);
          } else if (beatIdx === 2) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 1.15, 0.18 * scale);
          } else if (beatIdx === 3) {
            this._playEpianoChord(barObj.chord.voicing, time, secPerBeat * 0.55, 0.12 * scale);
          }
        }

        if (this.mix.bass) {
          const eighthDur = secPerBeat * 0.46;
          if (beatIdx === 0) {
            this._playBass(root, time, secPerBeat * 1.35, 0.35 * scale);
          } else if (beatIdx === 1) {
            this._playBass(root, offTime, eighthDur, 0.25 * scale);
          } else if (beatIdx === 2) {
            this._playBass(root + fifthStep, time, eighthDur, 0.3 * scale);
            this._playBass(root, offTime, eighthDur, 0.27 * scale);
          } else if (beatIdx === 3) {
            this._playBass(root + (walkType === "dom" ? 10 : thirdStep), time, eighthDur, 0.27 * scale);
            if (nextRoot !== root) {
              const approach = nextRoot > root ? nextRoot - 1 : nextRoot + 1;
              this._playBass(approach, offTime, eighthDur, 0.25 * scale);
            } else {
              this._playBass(root + fifthStep, offTime, eighthDur, 0.22 * scale);
            }
          }
        }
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

        if (this.mix.drums) {
          if (beatIdx === 0) {
            this._playKick(time, 0.48 * scale);
          } else if (beatIdx === 2) {
            this._playKick(time, 0.38 * scale);
            this._playKick(offTime, 0.32 * scale);
          }
          if (beatIdx === 1 || beatIdx === 3) {
            this._playSnare(time, 0.23 * scale);
          }
          this._playHat(time, (beatIdx === 0 ? 0.11 : 0.085) * scale);
          this._playHat(offTime, 0.055 * scale);
        }
      }

      if (includeClick && this.mix.click) {
        this._playClick(time, beatIdx === 0);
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

      this._scheduleGrooveParts(barObj, nextBarObj, beatIdx, time, true, 1.0);
    }

    _scheduleLickBeat(barIdx, beatIdx, time) {
      const cfg = this.lickConfig;
      if (!cfg) return;
      const lick = cfg.lick;
      const barObj = lick.bars[barIdx];
      if (!barObj) return;
      const nextBarObj = lick.bars[(barIdx + 1) % lick.totalBars];
      const secPerBeat = 60.0 / this.bpm;

      const beatDelayMs = (time - this.ctx.currentTime) * 1000;
      if (cfg.onBeatVisual) {
        const cb = cfg.onBeatVisual;
        this._scheduleUiTimeout(() => {
          cb({ barIndex: barIdx, beatIndex: beatIdx, isCountIn: false });
        }, beatDelayMs);
      }

      if (cfg.audioMode === "both" || cfg.audioMode === "band") {
        const bandScale = cfg.audioMode === "both" ? 0.78 : 1.0;
        this._scheduleGrooveParts(barObj, nextBarObj, beatIdx, time, false, bandScale);
      }

      const playLeadAudio = cfg.audioMode === "lick" || cfg.audioMode === "both";
      for (const ev of lick.events) {
        if (ev.bar === barIdx && ev.beat >= beatIdx - 0.001 && ev.beat < beatIdx + 0.999) {
          const offsetBeats = Math.max(0, ev.beat - beatIdx);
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
      this._playBass(playableMidi, now, 0.95, 0.36);
      if (midi < 36) {
        this._playBass(midi, now, 0.95, 0.2);
      }
    }

    // Plays a warm, 4-second sustained audition of the selected chord (Tab 1) — +20% gain in v10
    playChordAudition(chord) {
      if (!chord) return;
      this.ensureContext();
      const now = this.ctx.currentTime + 0.015;
      this._playEpianoChord(chord.voicing, now, 4.0, 0.372);
      this._playBass(chord.bassRoot, now, 3.4, 0.288);
    }

    // Metronome click for Tab 2 One Note (All 6 Strings) warmup
    playMetronomeClick(accent) {
      this.ensureContext();
      this._playStickClick(this.ctx.currentTime + 0.008, Boolean(accent));
    }

    // Clear, full-volume plucked guitar note with balanced sustain plateau (Drills, Ear Quiz, Scale/Arp Sweep)
    playDrillNote(midi, delaySec, durationSec, gainScale) {
      this.ensureContext();
      const t = this.ctx.currentTime + 0.01 + (delaySec || 0);
      const dur = Math.max(0.22, durationSec || 0.95);
      const vol = 0.56 * (gainScale !== undefined ? gainScale : 1.0);
      const freq = GCT.Theory.midiToFreq(midi);

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const o2Gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = "triangle";
      osc2.type = "sawtooth";
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq, t);
      o2Gain.gain.setValueAtTime(0.32, t);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(3600, freq * 6.5), t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(680, freq * 2.3), t + dur * 0.78);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.012);
      gain.gain.linearRampToValueAtTime(vol * 0.65, t + dur * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc1.connect(filter);
      osc2.connect(o2Gain);
      o2Gain.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + dur + 0.04);
      osc2.stop(t + dur + 0.04);
    }

    // Interval Ear Quiz playback: Harmonic (1.35s), Melodic (0.85s -> 0.58s 1.2s), Both (exact Melodic + exact Harmonic)
    playQuizInterval(rootMidi, semi, style, dir, octShift) {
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

    // Melodic resolution back to the Root (shifted by octShift for +1 Oct compound intervals)
    playIntervalResolution(rootMidi, semi, octShift) {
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

      // Delayed subtle vocal vibrato LFO on held notes
      if (o.vibrato && dur >= 0.4) {
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.type = "sine";
        lfo.frequency.setValueAtTime(5.3, now);
        const depthHz = baseFreq * 0.0085;
        lfoGain.gain.setValueAtTime(0.0001, now);
        lfoGain.gain.setValueAtTime(0.0001, now + 0.15);
        lfoGain.gain.linearRampToValueAtTime(depthHz, now + Math.min(0.35, dur * 0.45));
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.frequency);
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

      envGain.connect(this.masterGain);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(releaseEnd + 0.03);
      osc2.stop(releaseEnd + 0.03);
    }

    _playEpianoChord(midiNotes, time, duration, volume) {
      const chordGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1900, time);
      filter.frequency.exponentialRampToValueAtTime(750, time + duration);

      chordGain.gain.setValueAtTime(0.0001, time);
      chordGain.gain.linearRampToValueAtTime(volume / Math.sqrt(midiNotes.length), time + 0.015);
      chordGain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

      filter.connect(chordGain);
      chordGain.connect(this.masterGain);

      for (const midi of midiNotes) {
        const freq = GCT.Theory.midiToFreq(midi);
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = "triangle";
        osc2.type = "sine";
        osc1.frequency.setValueAtTime(freq, time);
        osc2.frequency.setValueAtTime(freq * 2, time);

        const o2Gain = this.ctx.createGain();
        o2Gain.gain.setValueAtTime(0.18, time);
        o2Gain.gain.exponentialRampToValueAtTime(0.01, time + Math.min(0.25, duration));

        osc1.connect(filter);
        osc2.connect(o2Gain);
        o2Gain.connect(filter);

        osc1.start(time);
        osc2.start(time);
        osc1.stop(time + duration + 0.03);
        osc2.stop(time + duration + 0.03);
      }
    }

    _playBass(midi, time, duration, volume) {
      const freq = GCT.Theory.midiToFreq(midi);
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(520, time);
      filter.frequency.exponentialRampToValueAtTime(190, time + duration);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(time);
      osc.stop(time + duration + 0.03);
    }

    _playKick(time, volume) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);

      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.17);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.19);
    }

    _playSnare(time, volume) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1750, time);
      filter.Q.setValueAtTime(0.9, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(time);
      src.stop(time + 0.16);

      const body = this.ctx.createOscillator();
      const bodyGain = this.ctx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(190, time);
      body.frequency.exponentialRampToValueAtTime(115, time + 0.07);
      bodyGain.gain.setValueAtTime(volume * 0.45, time);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      body.connect(bodyGain);
      bodyGain.connect(this.masterGain);
      body.start(time);
      body.stop(time + 0.09);
    }

    _playHat(time, volume) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(6800, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(time);
      src.stop(time + 0.065);
    }

    _playStickClick(time, isAccent) {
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
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.05);
    }

    _playClick(time, isAccent) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isAccent ? 1320 : 880, time);
      gain.gain.setValueAtTime(isAccent ? 0.18 : 0.11, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.045);
    }

    // Standard plucked clean guitar tone (Tabs 1 & 2 fretboard clicks & drill reveals — unchanged)
    playGuitarNote(midi, durationSec) {
      this.ensureContext();
      const dur = durationSec || 0.95;
      const now = this.ctx.currentTime + 0.01;
      const freq = GCT.Theory.midiToFreq(midi);

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = "sawtooth";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);

      const o2Gain = this.ctx.createGain();
      o2Gain.gain.setValueAtTime(0.22, now);
      o2Gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(3600, freq * 6.5), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.6), now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc1.connect(filter);
      osc2.connect(o2Gain);
      o2Gain.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.04);
      osc2.stop(now + dur + 0.04);
    }
  }

  GCT.Audio = BluesAudioEngine;
})();
