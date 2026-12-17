(function () {
  "use strict";

  const GCT = (window.GCT = window.GCT || {});
  const SVG_NS = "http://www.w3.org/2000/svg";

  const ROLE_COLORS = {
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
    pass: { fill: "#e2e8f0", text: "#0f172a" },
  };

  const EXT_COLOR = { fill: "#e879f9", text: "#230728" };
  const EXT_SWEET_COLOR = { fill: "#222119", stroke: "#facc15", text: "#fde047" };

  // String filter sets in TAB order (0=e, 1=B, 2=G, 3=D, 4=A, 5=E)
  const STRING_SETS = {
    all: new Set([0, 1, 2, 3, 4, 5]),
    dgb: new Set([1, 2, 3]),
    dgbe: new Set([0, 1, 2, 3]),
    gbe: new Set([0, 1, 2]),
    adg: new Set([2, 3, 4]),
    ead: new Set([3, 4, 5]),
  };

  function el(tag, attrs, textContent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    if (textContent !== undefined) {
      node.textContent = String(textContent);
    }
    return node;
  }

  // Shared tapered fret math (0.968 taper across 0..17 frets) so Guitar and Bass
  // necks align pixel-for-pixel from Nut (0) through Fret 17.
  function computeTaperedFretXs(width, padLeft, padRight, maxFret) {
    const nutX = padLeft + 34;
    const neckWidth = width - nutX - padRight;
    const weights = [];
    let sum = 0;
    for (let f = 1; f <= maxFret; f++) {
      const w = Math.pow(0.968, f - 1);
      weights.push(w);
      sum += w;
    }
    const xs = [nutX];
    let cursor = nutX;
    for (let f = 1; f <= maxFret; f++) {
      cursor += (weights[f - 1] / sum) * neckWidth;
      xs.push(cursor);
    }
    return xs;
  }

  class FretboardView {
    constructor(hostEl, onFretClick) {
      this.hostEl = hostEl;
      this.onFretClick = onFretClick;
      this.width = 1220;
      this.height = 290;
      this.padLeft = 64;
      this.padRight = 24;
      this.padTop = 36;
      this.padBottom = 42;
      this.maxFret = GCT.Theory.MAX_FRET;

      this.fretXs = this._computeFretPositions();
      this.stringYs = this._computeStringPositions();

      this.svg = null;
      this.clampBgLayer = null;
      this.stringsLayer = null;
      this.markersLayer = null;
      this.curtainsLayer = null;
      this.hitboxesLayer = null;
      this._lastRenderKey = "";

      this._initPersistentSvg();
    }

    _computeFretPositions() {
      return computeTaperedFretXs(this.width, this.padLeft, this.padRight, this.maxFret);
    }

    setMaxFret(newMaxFret) {
      if (newMaxFret === this.maxFret) return;
      this.maxFret = newMaxFret;
      this.fretXs = this._computeFretPositions();
      this._lastRenderKey = "";
      this._initPersistentSvg();
    }

    _computeStringPositions() {
      const usableH = this.height - this.padTop - this.padBottom;
      const ys = [];
      for (let i = 0; i < 6; i++) {
        ys.push(this.padTop + (usableH * i) / 5);
      }
      return ys;
    }

    _fretCenterX(fret) {
      if (fret === 0) {
        return this.fretXs[0] - 24;
      }
      return (this.fretXs[fret - 1] + this.fretXs[fret]) / 2;
    }

    _fretBandBounds(minFret, maxFret) {
      const x1 = minFret === 0 ? this.fretXs[0] - 44 : this.fretXs[minFret - 1];
      const x2 = maxFret === 0 ? this.fretXs[0] : this.fretXs[maxFret];
      return { x1, x2 };
    }

    _initPersistentSvg() {
      const neckTop = this.stringYs[0] - 18;
      const neckBottom = this.stringYs[5] + 18;
      const neckH = neckBottom - neckTop;
      const nutX = this.fretXs[0];
      const endX = this.fretXs[this.maxFret];

      const svg = el("svg", {
        viewBox: `0 0 ${this.width} ${this.height}`,
        role: "img",
        "aria-label": "Right-handed guitar fretboard in TAB string order (high e at top, low E at bottom)",
      });

      // 1. Static fretboard wood background
      svg.appendChild(
        el("rect", {
          x: nutX,
          y: neckTop,
          width: endX - nutX,
          height: neckH,
          rx: 5,
          fill: "#1a202c",
          stroke: "#2d3748",
          "stroke-width": 1.2,
        })
      );

      // 2. Static inlay dots (3, 5, 7, 9, 12 double, 15, 17 — clipped to active maxFret)
      const midY = (this.stringYs[2] + this.stringYs[3]) / 2;
      for (const f of [3, 5, 7, 9, 15, 17]) {
        if (f > this.maxFret) continue;
        svg.appendChild(
          el("circle", {
            cx: this._fretCenterX(f),
            cy: midY,
            r: 5.5,
            fill: "#2c3649",
          })
        );
      }
      if (this.maxFret >= 12) {
        svg.appendChild(
          el("circle", {
            cx: this._fretCenterX(12),
            cy: (this.stringYs[1] + this.stringYs[2]) / 2,
            r: 5.5,
            fill: "#2c3649",
          })
        );
        svg.appendChild(
          el("circle", {
            cx: this._fretCenterX(12),
            cy: (this.stringYs[3] + this.stringYs[4]) / 2,
            r: 5.5,
            fill: "#2c3649",
          })
        );
      }

      // 3. Dynamic clamp highlight layer
      this.clampBgLayer = el("g", { class: "clamp-bg-layer" });
      svg.appendChild(this.clampBgLayer);

      // 4. Static ivory nut + fret wires
      svg.appendChild(
        el("line", {
          x1: nutX,
          y1: neckTop,
          x2: nutX,
          y2: neckBottom,
          stroke: "#d8dee9",
          "stroke-width": 5,
        })
      );
      for (let f = 1; f <= this.maxFret; f++) {
        svg.appendChild(
          el("line", {
            x1: this.fretXs[f],
            y1: neckTop,
            x2: this.fretXs[f],
            y2: neckBottom,
            stroke: "#3b475c",
            "stroke-width": 1.8,
          })
        );
      }

      // 5. Dynamic strings, left labels, and fret numbers
      this.stringsLayer = el("g", { class: "strings-layer" });
      svg.appendChild(this.stringsLayer);

      // 6. Dynamic markers layer
      this.markersLayer = el("g", { class: "markers-layer", "pointer-events": "none" });
      svg.appendChild(this.markersLayer);

      // 7. Dynamic dimming curtains layer
      this.curtainsLayer = el("g", { class: "curtains-layer", "pointer-events": "none" });
      svg.appendChild(this.curtainsLayer);

      // 8. PERMANENT top-level interactive hitbox layer (fires immediately on pointerdown)
      this.hitboxesLayer = el("g", { class: "hitboxes-layer" });
      for (const s of GCT.Theory.STRINGS) {
        const y = this.stringYs[s.index];
        for (let f = 0; f <= this.maxFret; f++) {
          const x = this._fretCenterX(f);
          const midi = GCT.Theory.getFretMidi(s.index, f);
          const hitGroup = el("g", {
            class: "fret-hit",
            "data-string": s.index,
            "data-fret": f,
          });

          hitGroup.addEventListener("pointerdown", (ev) => {
            if (ev.pointerType === "touch") return; // v10: never trigger notes or block scroll on touchscreens
            if (ev.button !== undefined && ev.button !== 0) return;
            ev.preventDefault();
            if (this.onFretClick) {
              this.onFretClick({ stringIndex: s.index, fret: f, midi });
            }
          });

          hitGroup.appendChild(
            el("circle", {
              cx: x,
              cy: y,
              r: 17,
              fill: "transparent",
            })
          );
          hitGroup.appendChild(
            el("circle", {
              cx: x,
              cy: y,
              r: 14,
              fill: "none",
              stroke: "#cbd5e1",
              "stroke-width": 1.4,
              opacity: 0,
              class: "hover-ring",
            })
          );

          this.hitboxesLayer.appendChild(hitGroup);
        }
      }
      svg.appendChild(this.hitboxesLayer);

      this.svg = svg;
      this.hostEl.innerHTML = "";
      this.hostEl.appendChild(svg);
    }

    render(state) {
      const {
        mode, // "jam" | "drill" | "lick" | "scales"
        keyName,
        barObj,
        nextBarObj,
        focus, // "blues" | "all" | "guide"
        stringFilter, // "all" | "dgb" | "dgbe" | "gbe"
        hideFilteredStrings, // boolean: hide markers completely on unselected strings
        labelMode, // "interval" | "note"
        showPentatonic,
        showExtensions,
        lookaheadActive,
        clampMin,
        clampMax,
        drillRender, // { markers: [...], highlightStringIdx: -1 }
        lickData, // built lick object (when mode === "lick")
        lickActiveEventIdx, // integer or -1
        scalesRender, // Tab 4 Scales & Arpeggios precomputed render payload
      } = state;

      const chord = barObj ? barObj.chord : GCT.Theory.CHORDS.A7;
      const nextChord = nextBarObj ? nextBarObj.chord : null;
      const thirdStyle = barObj ? barObj.thirdStyle : "hollow";
      const drillKey = drillRender ? drillRender.sig : "none";
      const lickKey = lickData ? `${lickData.id}:${lickData.keyName}:${lickActiveEventIdx}` : "none";
      const scalesKey = scalesRender ? scalesRender.sig : "none";

      const renderKey = [
        mode,
        keyName,
        chord ? chord.name : "",
        thirdStyle,
        lookaheadActive && nextChord ? nextChord.name : "",
        lookaheadActive && nextBarObj ? nextBarObj.thirdStyle : "",
        focus,
        stringFilter,
        hideFilteredStrings ? 1 : 0,
        labelMode,
        showPentatonic ? 1 : 0,
        showExtensions ? 1 : 0,
        lookaheadActive ? 1 : 0,
        clampMin,
        clampMax,
        drillKey,
        lickKey,
        scalesKey,
      ].join("|");

      if (renderKey === this._lastRenderKey) {
        return;
      }
      this._lastRenderKey = renderKey;

      const activeStrings = STRING_SETS[stringFilter] || STRING_SETS.all;
      const neckTop = this.stringYs[0] - 18;
      const neckBottom = this.stringYs[5] + 18;
      const neckH = neckBottom - neckTop;
      const nutX = this.fretXs[0];
      const endX = this.fretXs[this.maxFret];

      // Determine effective clamp zone (Jam uses user clamp; Lick auto-clamps to lick span)
      let effMin = clampMin;
      let effMax = clampMax;
      if (mode === "lick" && lickData) {
        effMin = Math.max(0, lickData.minFret);
        effMax = Math.min(this.maxFret, Math.max(lickData.maxFret, lickData.minFret + 3));
      }

      // Update clamp / box highlight layer
      this.clampBgLayer.innerHTML = "";
      if ((mode === "jam" || mode === "lick") && (effMin > 0 || effMax < this.maxFret)) {
        const { x1, x2 } = this._fretBandBounds(effMin, effMax);
        this.clampBgLayer.appendChild(
          el("rect", {
            x: x1,
            y: neckTop - 3,
            width: x2 - x1,
            height: neckH + 6,
            rx: 6,
            fill: "rgba(59, 130, 246, 0.08)",
            stroke: "rgba(96, 165, 250, 0.55)",
            "stroke-width": 1.5,
          })
        );
      } else if (mode === "scales" && scalesRender) {
        (scalesRender.neighborInsts || []).forEach((inst) => {
          const { x1, x2 } = this._fretBandBounds(inst.minF, inst.maxF);
          this.clampBgLayer.appendChild(
            el("rect", {
              x: x1,
              y: neckTop - 3,
              width: x2 - x1,
              height: neckH + 6,
              rx: 6,
              fill: "rgba(16, 185, 129, 0.05)",
              stroke: "rgba(16, 185, 129, 0.45)",
              "stroke-width": 1.3,
              "stroke-dasharray": "5 4",
            })
          );
        });
        (scalesRender.activeInsts || []).forEach((inst) => {
          const { x1, x2 } = this._fretBandBounds(inst.minF, inst.maxF);
          this.clampBgLayer.appendChild(
            el("rect", {
              x: x1,
              y: neckTop - 3,
              width: x2 - x1,
              height: neckH + 6,
              rx: 6,
              fill: "rgba(59, 130, 246, 0.09)",
              stroke: "rgba(96, 165, 250, 0.6)",
              "stroke-width": 1.5,
            })
          );
        });
      }

      // Update strings, left string labels, and fret numbers
      this.stringsLayer.innerHTML = "";
      const drillHiStr = mode === "drill" && drillRender ? drillRender.highlightStringIdx : -1;
      const scalesAllowed =
        mode === "scales" && scalesRender
          ? (STRING_SETS[scalesRender.stringSet] || STRING_SETS.all)
          : STRING_SETS.all;

      for (const s of GCT.Theory.STRINGS) {
        const y = this.stringYs[s.index];
        const isDrillTargetString = mode === "drill" && drillHiStr === s.index;
        const isJamActiveString = mode !== "jam" || activeStrings.has(s.index);
        const isScalesActiveString = mode !== "scales" || scalesAllowed.has(s.index);

        let stringStroke = "#64748b";
        let stringOpacity = 0.85;
        let labelFill = "#cbd5e1";

        if (mode === "drill" && drillHiStr >= 0) {
          if (isDrillTargetString) {
            stringStroke = "#fbbf24";
            labelFill = "#fbbf24";
          } else {
            stringOpacity = 0.35;
          }
        } else if (mode === "jam" && !isJamActiveString) {
          stringOpacity = 0.22;
          labelFill = "#475569";
        } else if (mode === "jam" && stringFilter !== "all" && isJamActiveString) {
          stringStroke = "#8596ad";
          labelFill = "#f1f5f9";
        } else if (mode === "scales" && !isScalesActiveString) {
          stringOpacity = 0.26;
          labelFill = "#475569";
        }

        this.stringsLayer.appendChild(
          el("line", {
            x1: nutX - 10,
            y1: y,
            x2: endX,
            y2: y,
            stroke: stringStroke,
            "stroke-width": isDrillTargetString ? s.gauge + 0.9 : s.gauge,
            opacity: stringOpacity,
          })
        );

        this.stringsLayer.appendChild(
          el(
            "text",
            {
              x: 24,
              y: y + 5,
              fill: labelFill,
              "font-size": 15,
              "font-weight": 700,
              "font-family": "Consolas, monospace",
              "text-anchor": "middle",
            },
            s.label
          )
        );
      }

      for (let f = 0; f <= this.maxFret; f++) {
        let inZone = mode === "drill" || (f >= effMin && f <= effMax);
        if (mode === "scales" && scalesRender) {
          inZone =
            scalesRender.box === 0 ||
            (scalesRender.activeInsts || []).some((i) => f >= i.minF && f <= i.maxF) ||
            (scalesRender.neighborInsts || []).some((i) => f >= i.minF && f <= i.maxF);
        }
        const isMarker = f === 0 || f === 3 || f === 5 || f === 7 || f === 9 || f === 12 || f === 15 || f === 17;
        this.stringsLayer.appendChild(
          el(
            "text",
            {
              x: this._fretCenterX(f),
              y: neckBottom + 24,
              fill: inZone ? (isMarker ? "#e2e8f0" : "#94a3b8") : "#475569",
              "font-size": isMarker ? 13 : 11.5,
              "font-weight": isMarker ? 700 : 500,
              "font-family": "Consolas, monospace",
              "text-anchor": "middle",
            },
            f
          )
        );
      }

      // Update dynamic markers layer
      const frag = document.createDocumentFragment();
      const keyCfg = GCT.Theory.BLUES_KEYS[keyName] || GCT.Theory.BLUES_KEYS.A;

      if (mode === "jam") {
        const pentSet = GCT.Theory.getMinorPentatonicSet(keyName);
        const chordChangesNext = Boolean(nextChord && chord && nextChord.name !== chord.name);
        const nextLandingRoles =
          lookaheadActive && chordChangesNext
            ? GCT.Theory.getLandingRoles(nextBarObj, focus)
            : null;
        const hideInactive = Boolean(hideFilteredStrings && stringFilter !== "all");

        for (const s of GCT.Theory.STRINGS) {
          const y = this.stringYs[s.index];
          const stringActive = activeStrings.has(s.index);
          if (hideInactive && !stringActive) {
            continue; // Hide all target & ghost markers on unselected strings
          }

          for (let f = 0; f <= this.maxFret; f++) {
            const x = this._fretCenterX(f);
            const midi = GCT.Theory.getFretMidi(s.index, f);
            const pc = midi % 12;

            const inClamp = f >= clampMin && f <= clampMax;
            const inFocusArea = inClamp && stringActive;
            const tone = GCT.Theory.getChordToneInfo(chord, pc);
            const extTone =
              focus !== "guide" && showExtensions && !tone
                ? GCT.Theory.getExtensionToneInfo(chord, pc)
                : null;

            const isGuideRole =
              tone && (tone.role === "3" || tone.role === "b3" || tone.role === "b7" || tone.role === "7");
            const showTone = Boolean(tone && (focus !== "guide" || isGuideRole));
            const showExt = Boolean(extTone);

            const nextTone =
              lookaheadActive && chordChangesNext
                ? GCT.Theory.getChordToneInfo(nextChord, pc)
                : null;
            const showNextRing = Boolean(
              inFocusArea && nextTone && nextLandingRoles && nextLandingRoles.has(nextTone.role)
            );

            if (showPentatonic && pentSet.has(pc) && !showTone && !showExt) {
              frag.appendChild(
                el("circle", {
                  cx: x,
                  cy: y,
                  r: 8,
                  fill: "rgba(148, 163, 184, 0.36)",
                  stroke: "#94a3b8",
                  "stroke-width": 1.5,
                  opacity: inFocusArea ? 0.88 : 0.12,
                })
              );
            }

            if (showTone) {
              const style = ROLE_COLORS[tone.role] || ROLE_COLORS["5"];
              const isThird = tone.role === "3" || tone.role === "b3";
              const isFifth = tone.role === "5" || tone.role === "b5";
              const text = labelMode === "note" ? tone.note : tone.role;

              if (focus === "blues" && isThird && thirdStyle === "hollow") {
                const hollowOp = inFocusArea ? 0.88 : 0.11;
                frag.appendChild(
                  el("circle", {
                    cx: x,
                    cy: y,
                    r: 12.5,
                    fill: "rgba(16, 185, 129, 0.10)",
                    stroke: "#10b981",
                    "stroke-width": 1.8,
                    "stroke-dasharray": "3 2.5",
                    opacity: hollowOp,
                  })
                );
                frag.appendChild(
                  el(
                    "text",
                    {
                      x,
                      y: y + 4.4,
                      fill: "#34d399",
                      "font-size": text.length > 2 ? 11 : 12.5,
                      "font-weight": 700,
                      "font-family": "Segoe UI, system-ui, sans-serif",
                      "text-anchor": "middle",
                      opacity: hollowOp,
                    },
                    text
                  )
                );
              } else {
                let radius = 14.5;
                if (isFifth) {
                  radius = 12;
                } else if (focus === "blues" && isThird && thirdStyle === "solid-sm") {
                  radius = 12;
                }
                const opacity = inFocusArea ? 1 : 0.13;

                frag.appendChild(
                  el("circle", {
                    cx: x,
                    cy: y,
                    r: radius,
                    fill: style.fill,
                    opacity,
                  })
                );

                frag.appendChild(
                  el(
                    "text",
                    {
                      x,
                      y: y + 4.5,
                      fill: style.text,
                      "font-size": text.length > 2 ? 11 : 12.5,
                      "font-weight": 800,
                      "font-family": "Segoe UI, system-ui, sans-serif",
                      "text-anchor": "middle",
                      opacity,
                    },
                    text
                  )
                );
              }
            }

            if (showExt) {
              const extText = labelMode === "note" ? extTone.note : extTone.role;
              if (extTone.kind === "sweet") {
                const isV7Dim = Boolean(
                  focus === "blues" && barObj && (barObj.roman === "V7" || barObj.roman === "V9")
                );
                const extOp = inFocusArea ? (isV7Dim ? 0.42 : 0.95) : (isV7Dim ? 0.06 : 0.12);
                frag.appendChild(
                  el("circle", {
                    cx: x,
                    cy: y,
                    r: 12,
                    fill: EXT_SWEET_COLOR.fill,
                    stroke: EXT_SWEET_COLOR.stroke,
                    "stroke-width": 2,
                    opacity: extOp,
                  })
                );
                frag.appendChild(
                  el(
                    "text",
                    {
                      x,
                      y: y + 4.1,
                      fill: EXT_SWEET_COLOR.text,
                      "font-size": extText.length > 2 ? 10 : 11.5,
                      "font-weight": 800,
                      "font-family": "Segoe UI, system-ui, sans-serif",
                      "text-anchor": "middle",
                      opacity: extOp,
                    },
                    extText
                  )
                );
              } else {
                const extOp = inFocusArea ? 0.95 : 0.12;
                frag.appendChild(
                  el("circle", {
                    cx: x,
                    cy: y,
                    r: 11,
                    fill: EXT_COLOR.fill,
                    opacity: extOp,
                  })
                );
                frag.appendChild(
                  el(
                    "text",
                    {
                      x,
                      y: y + 4.1,
                      fill: EXT_COLOR.text,
                      "font-size": extText.length > 2 ? 10 : 11.5,
                      "font-weight": 800,
                      "font-family": "Segoe UI, system-ui, sans-serif",
                      "text-anchor": "middle",
                      opacity: extOp,
                    },
                    extText
                  )
                );
              }
            }

            if (showNextRing) {
              frag.appendChild(
                el("circle", {
                  cx: x,
                  cy: y,
                  r: 16.5,
                  fill: "none",
                  stroke: "#fb7185",
                  "stroke-width": 2.3,
                  "stroke-dasharray": "4 3",
                  class: "next-ring-calm",
                })
              );
            }
          }
        }
      } else if (mode === "drill" && drillRender && drillRender.markers) {
        for (const m of drillRender.markers) {
          if (m.fret < 0 || m.fret > this.maxFret) continue;
          const y = this.stringYs[m.stringIndex];
          const x = this._fretCenterX(m.fret);
          const r = m.pulse ? 15 : 13.5;
          if (m.pulse) {
            frag.appendChild(
              el("circle", {
                cx: x,
                cy: y,
                r: 19,
                fill: "none",
                stroke: "#fde68a",
                "stroke-width": 2.2,
                opacity: 0.9,
              })
            );
          }
          frag.appendChild(
            el("circle", {
              cx: x,
              cy: y,
              r,
              fill: m.color || "#10b981",
              stroke: m.stroke || "#0f1218",
              "stroke-width": 2,
            })
          );
          const lbl = m.label || "";
          frag.appendChild(
            el(
              "text",
              {
                x,
                y: y + 4.5,
                fill: m.textColor || "#042117",
                "font-size": lbl.length > 2 ? 11 : 13,
                "font-weight": 800,
                "font-family": "Consolas, monospace",
                "text-anchor": "middle",
              },
              lbl
            )
          );
        }
      } else if (mode === "scales" && scalesRender) {
        const sr = scalesRender;
        // 1. Ghost Pentatonic circles underneath bright Arpeggio dots
        if (sr.isArp && sr.ghostSet && sr.ghostSet.size > 0) {
          for (const s of GCT.Theory.STRINGS) {
            if (!scalesAllowed.has(s.index)) continue;
            const y = this.stringYs[s.index];
            for (let f = 0; f <= this.maxFret; f++) {
              const keyStr = `${s.index}:${f}`;
              if (!sr.ghostSet.has(keyStr)) continue;
              const pc = (s.openMidi + f) % 12;
              const semi = (pc - sr.keyPc + 12) % 12;
              if (sr.roleMap.has(semi)) continue;
              frag.appendChild(
                el("circle", {
                  cx: this._fretCenterX(f),
                  cy: y,
                  r: 8.5,
                  fill: "rgba(148, 163, 184, 0.12)",
                  stroke: "#94a3b8",
                  "stroke-width": 1.3,
                  "stroke-dasharray": "3 2",
                  opacity: 0.58,
                })
              );
            }
          }
        }

        // 2. Primary, neighbor, and outside Scale/Arpeggio dots
        for (const s of GCT.Theory.STRINGS) {
          if (!scalesAllowed.has(s.index)) continue;
          const y = this.stringYs[s.index];
          for (let f = 0; f <= this.maxFret; f++) {
            const pc = (s.openMidi + f) % 12;
            const semi = (pc - sr.keyPc + 12) % 12;
            if (!sr.roleMap.has(semi)) continue;
            const keyStr = `${s.index}:${f}`;
            const inPrimary = sr.box === 0 || sr.primaryNotes.has(keyStr);
            const inNeighbor = !inPrimary && sr.neighborNotes.has(keyStr);
            if (!inPrimary && !inNeighbor && sr.hideOutside) continue;

            const role = sr.roleMap.get(semi);
            const isAdd = sr.hasAdded && (sr.isArp || sr.highlightAdded) && sr.addedSet.has(semi);
            const col = isAdd ? ROLE_COLORS.added : (ROLE_COLORS[role] || ROLE_COLORS.other);
            const x = this._fretCenterX(f);
            const r =
              role === "R"
                ? 14.5
                : isAdd
                  ? 13.5
                  : role === "3" || role === "b3" || role === "b7" || role === "7" || role === "bb7"
                    ? 13
                    : 12;
            const isSwept = sr.activeSweepKey === keyStr;
            const op = isSwept ? 1 : inPrimary ? 1 : inNeighbor ? 0.62 : 0.18;

            const g = el("g", { opacity: op });
            if (isSwept) {
              g.appendChild(
                el("circle", {
                  cx: x,
                  cy: y,
                  r: r + 5,
                  fill: "none",
                  stroke: "#fde68a",
                  "stroke-width": 2.6,
                })
              );
            } else if (isAdd && inPrimary) {
              g.appendChild(
                el("circle", {
                  cx: x,
                  cy: y,
                  r: r + 3,
                  fill: "none",
                  stroke: "#f9a8d4",
                  "stroke-width": 1.5,
                  opacity: 0.85,
                })
              );
            }
            g.appendChild(
              el("circle", {
                cx: x,
                cy: y,
                r,
                fill: col.fill,
                stroke: role === "R" ? "#fffbeb" : "none",
                "stroke-width": role === "R" ? 1.4 : 0,
              })
            );
            const lbl = sr.labelMode === "interval" ? role : sr.noteNames[pc];
            g.appendChild(
              el(
                "text",
                {
                  x,
                  y: y + 4.4,
                  fill: col.text,
                  "font-size": lbl.length > 2 ? 10.5 : lbl.length > 1 ? 11.5 : 13,
                  "font-weight": 800,
                  "font-family": "Consolas, monospace",
                  "text-anchor": "middle",
                },
                lbl
              )
            );
            frag.appendChild(g);
          }
        }
      } else if (mode === "lick" && lickData) {
        // 1. Subtle ghost map of every unique (string, fret) used by this lick
        const usedSpots = new Map();
        for (const ev of lickData.events) {
          for (const nt of ev.notes) {
            const k = `${nt.stringIndex}:${nt.fret}`;
            if (!usedSpots.has(k)) {
              usedSpots.set(k, nt);
            }
          }
        }

        const activeEv =
          lickActiveEventIdx >= 0 && lickActiveEventIdx < lickData.events.length
            ? lickData.events[lickActiveEventIdx]
            : null;
        const activeKeys = new Set(
          activeEv ? activeEv.notes.map((nt) => `${nt.stringIndex}:${nt.fret}`) : []
        );

        for (const [k, nt] of usedSpots.entries()) {
          if (activeKeys.has(k)) continue;
          const x = this._fretCenterX(nt.fret);
          const y = this.stringYs[nt.stringIndex];
          const col = ROLE_COLORS[nt.role] || ROLE_COLORS.pass;
          frag.appendChild(
            el("circle", {
              cx: x,
              cy: y,
              r: 10,
              fill: col.fill,
              opacity: 0.28,
            })
          );
          frag.appendChild(
            el("circle", {
              cx: x,
              cy: y,
              r: 10,
              fill: "none",
              stroke: col.fill,
              "stroke-width": 1.3,
              opacity: 0.62,
            })
          );
          frag.appendChild(
            el(
              "text",
              {
                x,
                y: y + 3.8,
                fill: "#e2e8f0",
                "font-size": 10.5,
                "font-weight": 700,
                "font-family": "Segoe UI, system-ui, sans-serif",
                "text-anchor": "middle",
                opacity: 0.78,
              },
              nt.noteName
            )
          );
        }

        // 2. Vivid spotlight for the currently active / stepped lick note(s)
        if (activeEv) {
          for (const nt of activeEv.notes) {
            const x = this._fretCenterX(nt.fret);
            const y = this.stringYs[nt.stringIndex];
            const col = ROLE_COLORS[nt.role] || ROLE_COLORS.pass;

            frag.appendChild(
              el("circle", {
                cx: x,
                cy: y,
                r: 18,
                fill: "none",
                stroke: "#ffffff",
                "stroke-width": 2.2,
                opacity: 0.85,
              })
            );
            frag.appendChild(
              el("circle", {
                cx: x,
                cy: y,
                r: 14,
                fill: col.fill,
              })
            );
            const label = nt.bendSemitones > 0 ? nt.token : nt.noteName;
            frag.appendChild(
              el(
                "text",
                {
                  x,
                  y: y + 4.2,
                  fill: col.text,
                  "font-size": label.length > 3 ? 9 : label.length > 2 ? 10 : 11.5,
                  "font-weight": 800,
                  "font-family": "Segoe UI, system-ui, sans-serif",
                  "text-anchor": "middle",
                },
                label
              )
            );
          }
        }
      }

      this.markersLayer.innerHTML = "";
      this.markersLayer.appendChild(frag);

      // Update dimming curtains outside effective clamp
      this.curtainsLayer.innerHTML = "";
      if (mode === "jam" || mode === "lick") {
        if (effMin > 0) {
          const leftEnd = this.fretXs[effMin - 1];
          this.curtainsLayer.appendChild(
            el("rect", {
              x: nutX - 44,
              y: neckTop - 2,
              width: Math.max(0, leftEnd - (nutX - 44)),
              height: neckH + 4,
              fill: "rgba(10, 13, 20, 0.42)",
            })
          );
        }
        if (effMax < this.maxFret) {
          const rightStart = this.fretXs[effMax];
          this.curtainsLayer.appendChild(
            el("rect", {
              x: rightStart,
              y: neckTop - 2,
              width: Math.max(0, endX - rightStart),
              height: neckH + 4,
              fill: "rgba(10, 13, 20, 0.42)",
            })
          );
        }
      }
    }
  }

  // ===== 4-STRING BASS FRETBOARD (G - D - A - E, pixel-aligned 0..17 frets) =====
  class BassFretboardView {
    constructor(hostEl, onFretClick) {
      this.hostEl = hostEl;
      this.onFretClick = onFretClick;
      this.width = 1220;
      this.height = 190;
      this.padLeft = 64;
      this.padRight = 24;
      this.padTop = 28;
      this.padBottom = 38;
      this.maxFret = GCT.Theory.MAX_FRET;

      this.fretXs = computeTaperedFretXs(this.width, this.padLeft, this.padRight, this.maxFret);
      this.stringYs = this._computeStringPositions();

      this.svg = null;
      this.markersLayer = null;
      this._lastRenderKey = "";

      this._initPersistentSvg();
    }

    _computeStringPositions() {
      const usableH = this.height - this.padTop - this.padBottom;
      const ys = [];
      for (let i = 0; i < 4; i++) {
        ys.push(this.padTop + (usableH * i) / 3);
      }
      return ys;
    }

    _fretCenterX(fret) {
      if (fret === 0) return this.fretXs[0] - 24;
      return (this.fretXs[fret - 1] + this.fretXs[fret]) / 2;
    }

    _initPersistentSvg() {
      const neckTop = this.stringYs[0] - 16;
      const neckBottom = this.stringYs[3] + 16;
      const neckH = neckBottom - neckTop;
      const nutX = this.fretXs[0];
      const endX = this.fretXs[this.maxFret];

      const svg = el("svg", {
        viewBox: `0 0 ${this.width} ${this.height}`,
        role: "img",
        "aria-label": "Right-handed 4-string bass fretboard in TAB order (G at top, E at bottom, frets 0 to 17)",
      });

      // 1. Fretboard wood
      svg.appendChild(
        el("rect", {
          x: nutX,
          y: neckTop,
          width: endX - nutX,
          height: neckH,
          rx: 5,
          fill: "#1a202c",
          stroke: "#2d3748",
          "stroke-width": 1.2,
        })
      );

      // 2. Inlays (3, 5, 7, 9, 12 double, 15, 17)
      const midY = (this.stringYs[1] + this.stringYs[2]) / 2;
      for (const f of [3, 5, 7, 9, 15, 17]) {
        svg.appendChild(el("circle", { cx: this._fretCenterX(f), cy: midY, r: 5, fill: "#2c3649" }));
      }
      svg.appendChild(
        el("circle", { cx: this._fretCenterX(12), cy: (this.stringYs[0] + this.stringYs[1]) / 2, r: 5, fill: "#2c3649" })
      );
      svg.appendChild(
        el("circle", { cx: this._fretCenterX(12), cy: (this.stringYs[2] + this.stringYs[3]) / 2, r: 5, fill: "#2c3649" })
      );

      // 3. Ivory nut & fret wires
      svg.appendChild(
        el("line", { x1: nutX, y1: neckTop, x2: nutX, y2: neckBottom, stroke: "#d8dee9", "stroke-width": 5 })
      );
      for (let f = 1; f <= this.maxFret; f++) {
        svg.appendChild(
          el("line", { x1: this.fretXs[f], y1: neckTop, x2: this.fretXs[f], y2: neckBottom, stroke: "#3b475c", "stroke-width": 1.8 })
        );
      }

      // 4. Four thicker bass strings (G, D, A, E) + left labels
      for (const s of GCT.Theory.BASS_STRINGS) {
        const y = this.stringYs[s.index];
        svg.appendChild(
          el("line", { x1: nutX - 10, y1: y, x2: endX, y2: y, stroke: "#64748b", "stroke-width": s.gauge, opacity: 0.88 })
        );
        svg.appendChild(
          el(
            "text",
            {
              x: 24,
              y: y + 5,
              fill: "#cbd5e1",
              "font-size": 15,
              "font-weight": 700,
              "font-family": "Consolas, monospace",
              "text-anchor": "middle",
            },
            s.label
          )
        );
      }

      // 5. Fret numbers 0..17
      for (let f = 0; f <= this.maxFret; f++) {
        const isMarker = f === 0 || f === 3 || f === 5 || f === 7 || f === 9 || f === 12 || f === 15 || f === 17;
        svg.appendChild(
          el(
            "text",
            {
              x: this._fretCenterX(f),
              y: neckBottom + 23,
              fill: isMarker ? "#cbd5e1" : "#64748b",
              "font-size": isMarker ? 13 : 11.5,
              "font-weight": isMarker ? 700 : 500,
              "font-family": "Consolas, monospace",
              "text-anchor": "middle",
            },
            f
          )
        );
      }

      // 6. Dynamic bass note markers layer
      this.markersLayer = el("g", { class: "bass-markers-layer", "pointer-events": "none" });
      svg.appendChild(this.markersLayer);

      // 7. Permanent pointerdown click hitboxes (4 strings x 18 frets = 72)
      const hitLayer = el("g", { class: "bass-hitboxes-layer" });
      for (const s of GCT.Theory.BASS_STRINGS) {
        const y = this.stringYs[s.index];
        for (let f = 0; f <= this.maxFret; f++) {
          const x = this._fretCenterX(f);
          const midi = GCT.Theory.getBassFretMidi(s.index, f);
          const hitGroup = el("g", { class: "fret-hit", "data-bstring": s.index, "data-bfret": f });
          hitGroup.addEventListener("pointerdown", (ev) => {
            if (ev.pointerType === "touch") return; // v10: disable touch-to-play on mobile scroll
            if (ev.button !== undefined && ev.button !== 0) return;
            ev.preventDefault();
            if (this.onFretClick) this.onFretClick({ stringIndex: s.index, fret: f, midi });
          });
          hitGroup.appendChild(el("circle", { cx: x, cy: y, r: 17, fill: "transparent" }));
          hitGroup.appendChild(
            el("circle", { cx: x, cy: y, r: 14, fill: "none", stroke: "#fde047", "stroke-width": 1.4, opacity: 0, class: "hover-ring" })
          );
          hitLayer.appendChild(hitGroup);
        }
      }
      svg.appendChild(hitLayer);

      this.svg = svg;
      this.hostEl.innerHTML = "";
      this.hostEl.appendChild(svg);
    }

    render({ plan, activeStepIndex, labelMode }) {
      const steps = plan && plan.steps ? plan.steps : [];
      const planSig = steps.map((s) => `${s.stringIndex}:${s.fret}:${s.note}:${s.role}`).join(",");
      const key = `${planSig}|${activeStepIndex}|${labelMode}`;
      if (key === this._lastRenderKey) return;
      this._lastRenderKey = key;

      const frag = document.createDocumentFragment();
      const activeStep =
        activeStepIndex >= 0 && activeStepIndex < steps.length ? steps[activeStepIndex] : null;
      const activePosKey = activeStep ? `${activeStep.stringIndex}:${activeStep.fret}` : "";

      // 1. Subtle dim yellow dots showing this bar's walking/straight bass path
      const seen = new Set();
      for (const st of steps) {
        const posKey = `${st.stringIndex}:${st.fret}`;
        if (posKey === activePosKey || seen.has(posKey)) continue;
        seen.add(posKey);
        const x = this._fretCenterX(st.fret);
        const y = this.stringYs[st.stringIndex];
        const txt = labelMode === "note" ? st.note : st.role;

        frag.appendChild(
          el("circle", {
            cx: x,
            cy: y,
            r: 11,
            fill: "rgba(253, 224, 71, 0.16)",
            stroke: "rgba(253, 224, 71, 0.55)",
            "stroke-width": 1.6,
          })
        );
        frag.appendChild(
          el(
            "text",
            {
              x,
              y: y + 4.1,
              fill: "#fef08a",
              "font-size": txt.length > 2 ? 10 : 11.5,
              "font-weight": 700,
              "font-family": "Segoe UI, system-ui, sans-serif",
              "text-anchor": "middle",
              opacity: 0.88,
            },
            txt
          )
        );
      }

      // 2. Bright glowing yellow highlight for the exact bass note sounding right now
      if (activeStep) {
        const x = this._fretCenterX(activeStep.fret);
        const y = this.stringYs[activeStep.stringIndex];
        const txt = labelMode === "note" ? activeStep.note : activeStep.role;

        frag.appendChild(
          el("circle", {
            cx: x,
            cy: y,
            r: 18,
            fill: "none",
            stroke: "#fef9c3",
            "stroke-width": 2.2,
            opacity: 0.9,
          })
        );
        frag.appendChild(el("circle", { cx: x, cy: y, r: 14, fill: "#fde047" }));
        frag.appendChild(
          el(
            "text",
            {
              x,
              y: y + 4.3,
              fill: "#1a1400",
              "font-size": txt.length > 2 ? 10.5 : 12,
              "font-weight": 900,
              "font-family": "Segoe UI, system-ui, sans-serif",
              "text-anchor": "middle",
            },
            txt
          )
        );
      }

      this.markersLayer.innerHTML = "";
      this.markersLayer.appendChild(frag);
    }
  }

  GCT.Fretboard = FretboardView;
  GCT.BassFretboard = BassFretboardView;
})();
