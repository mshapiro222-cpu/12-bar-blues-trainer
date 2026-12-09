(function () {
  "use strict";

  const GCT = (window.GCT = window.GCT || {});

  // Movable E-string root fret anchor per key so every lick (relFret -1..+3)
  // stays cleanly inside frets 1..15 with zero impossible stretches.
  const KEY_ANCHORS = {
    A: 5,  // frets 4..8
    E: 12, // frets 11..15
    G: 3,  // frets 2..6
    B: 7,  // frets 6..10
    C: 8,  // frets 7..11
    D: 10, // frets 9..13
    Bb: 6, // frets 5..9
  };

  const CATEGORIES = [
    { id: "i7_openings", label: "I7 Openings" },
    { id: "i_to_iv", label: "I7 → IV7" },
    { id: "iv_to_i", label: "IV7 → I7" },
    { id: "turnarounds", label: "Turnarounds" },
    { id: "cliches", label: "Rock-Blues Clichés" },
  ];

  // Note helper:
  // s: string index (0=e, 1=B, 2=G, 3=D, 4=A, 5=E)
  // r: relative fret offset from key root anchor (strictly -1..+3)
  // art: "" | "curl" | "bend1" | "bend2" | "bend2r" | "hammer" | "pull" | "slide" | "vib"
  function n(s, r, art) {
    return { s, r, art: art || "" };
  }

  function ev(bar, beat, dur, notes) {
    return {
      bar,
      beat,
      dur,
      notes: Array.isArray(notes) ? notes : [notes],
    };
  }

  // 33 curated blues phrasing cells, Bar 11–12 turnarounds, and Hendrix/SRV/Page clichés
  const RAW_LICKS = [
    // ===== 1. I7 OPENINGS & b3 CURLS =====
    {
      id: "i7_curl_root",
      category: "i7_openings",
      name: "Classic b3 Curl → Root",
      feel: "shuffle",
      defaultBpm: 88,
      bars: [
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Curls the b3 a quarter-step toward the Major 3rd and lands firmly on the Root — bread-and-butter blues phrasing.",
      events: [
        ev(0, 0.0, 0.9, n(2, 0, "curl")),
        ev(0, 1.0, 1.35, n(3, 2, "vib")),
        ev(0, 2.67, 0.35, n(3, 0)),
        ev(0, 3.0, 0.6, n(3, 2)),
        ev(0, 3.67, 0.35, n(2, 0, "curl")),
        ev(1, 0.0, 2.1, n(3, 2, "vib")),
      ],
    },
    {
      id: "i7_b3_3_r",
      category: "i7_openings",
      name: "Quick b3 → 3 → 5 → Root",
      feel: "shuffle",
      defaultBpm: 92,
      bars: [
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Brushes the Major 3rd via a quick hammer-on from b3 without ever camping on it, then resolves home to the Root.",
      events: [
        ev(0, 1.67, 0.35, n(2, 0)),
        ev(0, 2.0, 0.55, n(2, 1, "hammer")),
        ev(0, 2.67, 0.35, n(1, 0)),
        ev(0, 3.0, 0.55, n(2, 0, "curl")),
        ev(0, 3.67, 0.35, n(3, 0)),
        ev(1, 0.0, 2.2, n(3, 2, "vib")),
      ],
    },
    {
      id: "i7_bb_6th_call",
      category: "i7_openings",
      name: "B.B. Sweet 6th & b7 Call",
      feel: "shuffle",
      defaultBpm: 84,
      bars: [
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Steps through the 5th and Major 6th into a ringing b7, then drops cleanly onto the Root on Beat 1.",
      events: [
        ev(0, 1.0, 0.6, n(1, 0)),
        ev(0, 1.67, 0.35, n(1, 2)),
        ev(0, 2.0, 0.9, n(1, 3, "vib")),
        ev(0, 3.0, 0.6, n(1, 0)),
        ev(0, 3.67, 0.35, n(2, 1)),
        ev(1, 0.0, 2.2, n(3, 2, "vib")),
      ],
    },
    {
      id: "i7_double_stop_entry",
      category: "i7_openings",
      name: "Double-Stop b3 → 3 Opening",
      feel: "shuffle",
      defaultBpm: 90,
      bars: [
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Hammers a gritty b3+5 double-stop into a sweet 3+5 chord tone pair, then seals it with the b7 and Root.",
      events: [
        ev(0, 0.0, 0.6, [n(2, 0), n(1, 0)]),
        ev(0, 0.67, 0.75, [n(2, 1, "hammer"), n(1, 0)]),
        ev(0, 1.67, 0.9, n(3, 2, "vib")),
        ev(0, 3.0, 0.6, n(3, 0)),
        ev(0, 3.67, 0.35, n(2, 0, "curl")),
        ev(1, 0.0, 2.1, n(3, 2, "vib")),
      ],
    },

    // ===== 2. I7 -> IV7 CONNECTORS (BAR 4 -> BAR 5) =====
    {
      id: "i_iv_halfstep_drop",
      category: "i_to_iv",
      name: "&-of-4 Drop (3rd → IV b7)",
      feel: "shuffle",
      defaultBpm: 90,
      bars: [
        { label: "Bar 4", roman: "I7" },
        { label: "Bar 5", roman: "IV7" },
      ],
      why: "Touches the I7 Major 3rd on the '& of 4' pickup and drops one half-step straight into the IV7's b7 on Beat 1.",
      events: [
        ev(0, 1.0, 0.75, n(3, 2)),
        ev(0, 2.0, 0.6, n(2, 0)),
        ev(0, 2.67, 0.35, n(2, 2)),
        ev(0, 3.0, 0.6, n(2, 0)),
        ev(0, 3.67, 0.35, n(2, 1)),
        ev(1, 0.0, 2.3, n(2, 0, "vib")),
      ],
    },
    {
      id: "i_iv_walkup_root",
      category: "i_to_iv",
      name: "Chromatic Walk-Up Into IV Root",
      feel: "shuffle",
      defaultBpm: 92,
      bars: [
        { label: "Bar 4", roman: "I7" },
        { label: "Bar 5", roman: "IV7" },
      ],
      why: "Walks chromatically b3 → 3 on Beat 4 into the Root of IV7 on Beat 1 — effortless, decisive chord-change phrasing.",
      events: [
        ev(0, 1.0, 0.6, n(3, 0)),
        ev(0, 1.67, 0.75, n(3, 2)),
        ev(0, 2.67, 0.35, n(2, 0)),
        ev(0, 3.0, 0.6, n(2, 0)),
        ev(0, 3.67, 0.35, n(2, 1)),
        ev(1, 0.0, 2.3, n(2, 2, "vib")),
      ],
    },
    {
      id: "i_iv_b_string_guide",
      category: "i_to_iv",
      name: "B-String Guide-Tone Slide (b7 → IV 3rd)",
      feel: "shuffle",
      defaultBpm: 88,
      bars: [
        { label: "Bar 4", roman: "I7" },
        { label: "Bar 5", roman: "IV7" },
      ],
      why: "Steps down one fret on the B string from I7's b7 straight into IV7's sweet Major 3rd (the Major 6th of the key).",
      events: [
        ev(0, 1.0, 0.7, n(1, 0)),
        ev(0, 2.0, 0.75, n(0, 0)),
        ev(0, 3.0, 0.6, n(1, 3)),
        ev(0, 3.67, 0.35, n(1, 3)),
        ev(1, 0.0, 2.3, n(1, 2, "vib")),
      ],
    },
    {
      id: "i_iv_tritone_shift",
      category: "i_to_iv",
      name: "T-Bone Tritone Drop (I7 → IV7)",
      feel: "shuffle",
      defaultBpm: 90,
      bars: [
        { label: "Bar 4", roman: "I7" },
        { label: "Bar 5", roman: "IV7" },
      ],
      why: "Drops the D/G-string tritone (b7 + 3) down a single fret right onto Beat 1 of IV7 — pure voice-leading snap.",
      events: [
        ev(0, 0.0, 0.85, [n(3, 0), n(2, 1)]),
        ev(0, 1.67, 0.75, [n(3, 0), n(2, 1)]),
        ev(0, 3.0, 0.7, [n(3, 0), n(2, 1)]),
        ev(1, 0.0, 2.2, [n(3, -1), n(2, 0)]),
      ],
    },

    // ===== 3. IV7 LIFT & IV7 -> I7 RETURNS (BAR 6 -> BAR 7) =====
    {
      id: "iv_i_pickup_return",
      category: "iv_to_i",
      name: "&-of-4 Pickup Return (IV 3rd → I b7)",
      feel: "shuffle",
      defaultBpm: 90,
      bars: [
        { label: "Bar 6", roman: "IV7" },
        { label: "Bar 7", roman: "I7" },
      ],
      why: "Touches IV7's Major 3rd on the '& of 4' pickup, stepping half-step up into I7's gritty b7 on Beat 1, then home to Root.",
      events: [
        ev(0, 0.0, 0.8, n(2, 2)),
        ev(0, 1.0, 0.8, n(1, 2)),
        ev(0, 2.0, 0.75, n(2, 0)),
        ev(0, 3.0, 0.6, n(1, 0)),
        ev(0, 3.67, 0.35, n(1, 2)),
        ev(1, 0.0, 1.35, n(1, 3, "vib")),
        ev(1, 2.0, 1.6, n(0, 0, "vib")),
      ],
    },
    {
      id: "iv_i_bb_lift",
      category: "iv_to_i",
      name: "B.B. Sweet IV7 Lift → Pull-Off Return",
      feel: "shuffle",
      defaultBpm: 86,
      bars: [
        { label: "Bar 6", roman: "IV7" },
        { label: "Bar 7", roman: "I7" },
      ],
      why: "Arpeggiates the IV7 triad (R → 3 → 5) across G, B, and e strings before pulling off from I7's b7 into the Root.",
      events: [
        ev(0, 0.0, 0.6, n(2, 2)),
        ev(0, 0.67, 0.8, n(1, 2)),
        ev(0, 1.67, 0.8, n(0, 0)),
        ev(0, 2.67, 0.75, n(1, 2)),
        ev(0, 3.67, 0.35, n(1, 2)),
        ev(1, 0.0, 0.55, n(1, 3)),
        ev(1, 0.67, 0.35, n(1, 0, "pull")),
        ev(1, 1.0, 2.2, n(3, 2, "vib")),
      ],
    },
    {
      id: "iv_i_bend_resolve",
      category: "iv_to_i",
      name: "G-String Full Bend → Grace-3rd Home",
      feel: "shuffle",
      defaultBpm: 92,
      bars: [
        { label: "Bar 6", roman: "IV7" },
        { label: "Bar 7", roman: "I7" },
      ],
      why: "Hits IV7's b7 and bends into the 9th/5th before returning to I7 with a quick b3→3 grace hammer into the Root.",
      events: [
        ev(0, 0.0, 0.8, n(2, 0)),
        ev(0, 1.0, 0.9, n(2, 2, "bend2")),
        ev(0, 2.0, 0.8, n(1, 2)),
        ev(0, 3.0, 0.6, n(2, 2)),
        ev(0, 3.67, 0.35, n(2, 0)),
        ev(1, 0.0, 0.35, n(2, 1, "hammer")),
        ev(1, 0.35, 2.4, n(3, 2, "vib")),
      ],
    },
    {
      id: "iv_i_d_string_walk",
      category: "iv_to_i",
      name: "D-String Voice-Leading Return",
      feel: "shuffle",
      defaultBpm: 90,
      bars: [
        { label: "Bar 6", roman: "IV7" },
        { label: "Bar 7", roman: "I7" },
      ],
      why: "Walks right up the D string from IV7's Major 3rd through I7's b7 directly into the Root — great D-string fluency builder.",
      events: [
        ev(0, 1.0, 0.8, n(2, 2)),
        ev(0, 2.0, 0.8, n(2, 0)),
        ev(0, 3.0, 0.6, n(3, -1)),
        ev(0, 3.67, 0.35, n(3, -1)),
        ev(1, 0.0, 0.85, n(3, 0)),
        ev(1, 1.0, 2.2, n(3, 2, "vib")),
      ],
    },

    // ===== 4. CLASSIC TURNAROUNDS (BARS 11-12 -> BAR 1 + BREATHING BAR) =====
    {
      id: "turn_chromatic_pedal",
      category: "turnarounds",
      name: "Classic Chromatic Pedal Turnaround",
      feel: "shuffle",
      defaultBpm: 90,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "The iconic blues turnaround: high Root pedal over a chromatic B-string descent (b7→6→b6→5) into a V7 tritone stab and '& of 4' leading-tone pickup.",
      events: [
        ev(0, 0.0, 0.6, n(0, 0)),
        ev(0, 0.67, 0.35, n(1, 3)),
        ev(0, 1.0, 0.6, n(0, 0)),
        ev(0, 1.67, 0.35, n(1, 2)),
        ev(0, 2.0, 0.6, n(0, 0)),
        ev(0, 2.67, 0.35, n(1, 1)),
        ev(0, 3.0, 0.6, n(0, 0)),
        ev(0, 3.67, 0.35, n(1, 0)),
        ev(1, 0.0, 1.1, [n(3, 1), n(2, 2)]),
        ev(1, 1.67, 0.9, [n(3, 1), n(2, 2)]),
        ev(1, 3.0, 0.6, n(3, 0)),
        ev(1, 3.67, 0.35, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_double_stop_desc",
      category: "turnarounds",
      name: "Double-Stop Chromatic Triplet Walkdown",
      feel: "shuffle",
      defaultBpm: 92,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Plays the classic turnaround as crisp stacked double-stops (B + high e), then outlines V7 (5 → b7 → 3) back into Bar 1.",
      events: [
        ev(0, 0.0, 0.6, [n(1, 3), n(0, 0)]),
        ev(0, 0.67, 0.35, [n(1, 3), n(0, 0)]),
        ev(0, 1.0, 0.6, [n(1, 2), n(0, 0)]),
        ev(0, 1.67, 0.35, [n(1, 2), n(0, 0)]),
        ev(0, 2.0, 0.6, [n(1, 1), n(0, 0)]),
        ev(0, 2.67, 0.35, [n(1, 1), n(0, 0)]),
        ev(0, 3.0, 0.8, [n(1, 0), n(0, 0)]),
        ev(1, 0.0, 0.85, n(2, -1)),
        ev(1, 1.0, 0.85, n(2, 2)),
        ev(1, 2.0, 0.85, n(3, 1)),
        ev(1, 3.0, 0.6, n(1, 0)),
        ev(1, 3.67, 0.35, n(3, 1)),
        ev(2, 0.0, 2.5, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_tbone_slide",
      category: "turnarounds",
      name: "T-Bone Tritone Slide Stab Turnaround",
      feel: "shuffle",
      defaultBpm: 94,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Slides the classic 2-note dominant tritone up a half-step into Bar 12 (V7), dips and slides back, then resolves cleanly to Bar 1.",
      events: [
        ev(0, 0.0, 0.8, n(3, 2)),
        ev(0, 1.0, 0.6, n(2, 0)),
        ev(0, 1.67, 0.35, n(2, 1, "hammer")),
        ev(0, 2.0, 0.85, n(1, 0)),
        ev(0, 3.0, 0.85, [n(3, 0), n(2, 1)]),
        ev(1, 0.0, 1.2, [n(3, 1, "slide"), n(2, 2, "slide")]),
        ev(1, 1.67, 0.35, [n(3, 0), n(2, 1)]),
        ev(1, 2.0, 1.2, [n(3, 1, "slide"), n(2, 2, "slide")]),
        ev(1, 3.67, 0.35, n(2, 2)),
        ev(2, 0.0, 0.35, n(2, 1)),
        ev(2, 0.35, 2.5, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_hendrix_sharp9",
      category: "turnarounds",
      name: "Hendrix V7#9 Bite Turnaround",
      feel: "shuffle",
      defaultBpm: 94,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7#9" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Hits the gritty V7#9 clash (Major 3rd + #9) in Bar 12, then executes the transposed #9→3→R move into Bar 1.",
      events: [
        ev(0, 0.0, 0.85, n(2, 2, "bend2")),
        ev(0, 1.0, 0.8, n(1, 0)),
        ev(0, 2.0, 0.6, n(1, 3)),
        ev(0, 2.67, 0.35, n(1, 0, "pull")),
        ev(0, 3.0, 0.8, n(2, 2)),
        ev(1, 0.0, 1.2, [n(3, 1), n(1, 3)]),
        ev(1, 1.67, 0.35, n(2, 2)),
        ev(1, 2.0, 0.6, n(3, 0)),
        ev(1, 2.67, 0.35, n(3, 1, "hammer")),
        ev(1, 3.0, 0.6, n(1, 0)),
        ev(1, 3.67, 0.35, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_walking_line",
      category: "turnarounds",
      name: "Mid-Neck Walking Turnaround (D & G Strings)",
      feel: "shuffle",
      defaultBpm: 88,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Walks cleanly down from Root to V on the lower/mid strings, then climbs the V7 chord tones (R → 3 → 5 → b7) into Bar 1.",
      events: [
        ev(0, 0.0, 0.85, n(3, 2)),
        ev(0, 1.0, 0.85, n(3, 0)),
        ev(0, 2.0, 0.85, n(3, -1)),
        ev(0, 3.0, 0.85, n(4, 3)),
        ev(1, 0.0, 0.85, n(4, 2)),
        ev(1, 1.0, 0.85, n(3, 1)),
        ev(1, 2.0, 0.85, n(2, -1)),
        ev(1, 3.0, 0.6, n(2, 2)),
        ev(1, 3.67, 0.35, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_bb_high",
      category: "turnarounds",
      name: "B.B. High-Register Turnaround",
      feel: "shuffle",
      defaultBpm: 84,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Sings on the top two strings — locks onto V7's soulful 5th (9th of the key) in Bar 12, then steps half-step from the leading tone into the high Root.",
      events: [
        ev(0, 0.0, 0.85, n(0, 3, "curl")),
        ev(0, 1.0, 0.85, n(0, 0)),
        ev(0, 2.0, 0.85, n(1, 3)),
        ev(0, 3.0, 0.85, n(1, 2)),
        ev(1, 0.0, 1.4, n(0, 2, "vib")),
        ev(1, 1.67, 0.8, n(1, 0)),
        ev(1, 2.67, 0.8, n(2, 2)),
        ev(1, 3.67, 0.35, n(0, -1)),
        ev(2, 0.0, 2.6, n(0, 0, "vib")),
      ],
    },
    {
      id: "turn_ascending_climb",
      category: "turnarounds",
      name: "Ascending Chromatic Climb (5 → b7 → 3 → R)",
      feel: "shuffle",
      defaultBpm: 90,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Upward mirror of the classic walkdown: climbs chromatically from the 5th through 6 and b7 into V7's 3rd, building strong pull back to Bar 1.",
      events: [
        ev(0, 0.0, 0.9, n(3, 2)),
        ev(0, 1.0, 0.9, n(4, 2)),
        ev(0, 2.0, 0.9, n(4, 3)),
        ev(0, 3.0, 0.9, n(3, -1)),
        ev(1, 0.0, 0.9, n(3, 0)),
        ev(1, 1.0, 0.9, n(3, 1)),
        ev(1, 2.0, 0.9, n(2, -1)),
        ev(1, 3.0, 0.65, n(2, 2)),
        ev(1, 3.67, 0.38, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_chicago_sixths",
      category: "turnarounds",
      name: "Chicago / T-Bone Harmonic 6ths Walkdown",
      feel: "shuffle",
      defaultBpm: 86,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Lush descending 6th intervals across the D and B strings (pure Chicago / T-Bone / Clapton slow-blues feel) resolving through the V7 tritone.",
      events: [
        ev(0, 0.0, 0.92, [n(3, 2), n(1, 2)]),
        ev(0, 1.0, 0.92, [n(3, 1), n(1, 1)]),
        ev(0, 2.0, 0.92, [n(3, 0), n(1, 0)]),
        ev(0, 3.0, 0.92, [n(3, -1), n(1, 0)]),
        ev(1, 0.0, 1.35, [n(3, 1), n(2, 2)]),
        ev(1, 1.67, 1.0, [n(3, 1), n(2, 2)]),
        ev(1, 3.0, 0.65, n(1, 0)),
        ev(1, 3.67, 0.38, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_delta_pedal_split",
      category: "turnarounds",
      name: "Delta / Robert Johnson Inner-Voice Split",
      feel: "shuffle",
      defaultBpm: 88,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Alternates a descending chromatic inner voice on the G string (4 → 3 → b3 → 2) against a high Root pedal, landing squarely on V7's 5th.",
      events: [
        ev(0, 0.0, 0.65, n(2, 2)),
        ev(0, 0.67, 0.38, n(0, 0)),
        ev(0, 1.0, 0.65, n(2, 1)),
        ev(0, 1.67, 0.38, n(0, 0)),
        ev(0, 2.0, 0.65, n(2, 0)),
        ev(0, 2.67, 0.38, n(0, 0)),
        ev(0, 3.0, 0.65, n(2, -1)),
        ev(0, 3.67, 0.38, n(0, 0)),
        ev(1, 0.0, 1.45, n(2, -1, "vib")),
        ev(1, 1.67, 0.85, n(3, 1)),
        ev(1, 2.67, 0.85, n(2, 2)),
        ev(1, 3.67, 0.38, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_srv_boogie_walkup",
      category: "turnarounds",
      name: "SRV Boogie Shuffle Walk-Up Turnaround",
      feel: "shuffle",
      defaultBpm: 102,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Driving Texas-shuffle chromatic climb (R → b3 → 3 → 4 → b5 → 5) into punchy upper-string power stops on Bar 12.",
      events: [
        ev(0, 0.0, 0.65, n(3, 2)),
        ev(0, 0.67, 0.38, n(2, 0)),
        ev(0, 1.0, 0.65, n(2, 1, "hammer")),
        ev(0, 1.67, 0.38, n(2, 2)),
        ev(0, 2.0, 0.65, n(2, 3)),
        ev(0, 2.67, 0.38, n(1, 0)),
        ev(0, 3.0, 0.9, [n(1, 0), n(0, 0)]),
        ev(1, 0.0, 1.35, [n(1, 0), n(0, 2)]),
        ev(1, 1.67, 0.85, n(2, 2)),
        ev(1, 2.67, 0.85, n(2, 0, "curl")),
        ev(1, 3.67, 0.38, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_bb_bend_stop",
      category: "turnarounds",
      name: "B.B. King Bend-and-Stop Turnaround",
      feel: "shuffle",
      defaultBpm: 82,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Sings a big full bend in Bar 11, leaves dramatic open space across Bar 12 Beats 1–2, then sneaks in with a sleek V7 arpeggio into Bar 1.",
      events: [
        ev(0, 0.0, 1.45, n(1, 3, "bend2")),
        ev(0, 1.67, 0.45, n(0, 0)),
        ev(0, 2.0, 0.65, n(1, 3)),
        ev(0, 2.67, 0.38, n(1, 0, "pull")),
        ev(0, 3.0, 0.95, n(2, 2)),
        ev(1, 2.0, 0.65, n(2, -1)),
        ev(1, 2.67, 0.38, n(2, 2)),
        ev(1, 3.0, 0.65, n(1, 0)),
        ev(1, 3.67, 0.38, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_page_double_bend",
      category: "turnarounds",
      name: "Page / Rock-Blues Double-Stop Bend Turnaround",
      feel: "shuffle",
      defaultBpm: 98,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Classic Zeppelin/rock-blues bend into barred B+e double-stops in Bar 11, answered by a snarling bend and pull-off onto V7's 5th.",
      events: [
        ev(0, 0.0, 0.65, n(2, 2, "bend2")),
        ev(0, 0.67, 0.38, [n(1, 0), n(0, 0)]),
        ev(0, 1.0, 0.85, [n(1, 0), n(0, 0)]),
        ev(0, 2.0, 0.65, n(1, 3)),
        ev(0, 2.67, 0.38, n(1, 0, "pull")),
        ev(0, 3.0, 0.85, n(2, 2)),
        ev(1, 0.0, 0.95, n(2, 2, "bend2")),
        ev(1, 1.0, 0.85, n(1, 0)),
        ev(1, 2.0, 0.65, n(2, 2)),
        ev(1, 2.67, 0.85, n(2, -1, "pull")),
        ev(1, 3.67, 0.38, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_jump_v9_horns",
      category: "turnarounds",
      name: "Jump-Blues V9 Horn-Section Stab",
      feel: "shuffle",
      defaultBpm: 96,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V9" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Slides the upper V9 horn voicing (b7 + 9th) in from one fret below on Bar 12, topped by the high 5th and leading-tone resolution.",
      events: [
        ev(0, 0.0, 0.65, n(1, 0)),
        ev(0, 0.67, 0.38, n(1, 2)),
        ev(0, 1.0, 0.85, n(1, 3)),
        ev(0, 2.0, 0.85, n(0, 0)),
        ev(0, 3.0, 0.85, [n(2, 1), n(1, 1)]),
        ev(1, 0.0, 1.35, [n(2, 2, "slide"), n(1, 2, "slide")]),
        ev(1, 1.67, 0.85, [n(2, 2), n(1, 2)]),
        ev(1, 2.67, 0.85, n(0, 2)),
        ev(1, 3.67, 0.38, n(0, -1)),
        ev(2, 0.0, 2.6, n(0, 0, "vib")),
      ],
    },
    {
      id: "turn_jazz_enclosure",
      category: "turnarounds",
      name: "Jazz-Blues Chromatic Enclosure Turnaround",
      feel: "shuffle",
      defaultBpm: 88,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Frames the upcoming Root on Beat 1 from both sides (half-step above on Beat 4, half-step below on '& of 4') — pure Grant Green / Robben Ford voice leading.",
      events: [
        ev(0, 0.0, 0.85, n(1, 0)),
        ev(0, 1.0, 0.65, n(3, 0)),
        ev(0, 1.67, 0.38, n(2, 1)),
        ev(0, 2.0, 0.85, n(2, 0)),
        ev(0, 3.0, 0.85, n(3, -1)),
        ev(1, 0.0, 0.85, n(3, 1)),
        ev(1, 1.0, 0.85, n(2, -1)),
        ev(1, 2.0, 0.85, n(2, 2)),
        ev(1, 3.0, 0.65, n(3, 3)),
        ev(1, 3.67, 0.38, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_funk_syncopated",
      category: "turnarounds",
      name: "Funk-Blues Syncopated Straight Turnaround",
      feel: "straight",
      defaultBpm: 94,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Crisp straight-8th blues-rock turnaround with tight syncopated pull-offs and a punchy Bar-12 tritone backbeat stab.",
      events: [
        ev(0, 0.0, 0.5, n(3, 2)),
        ev(0, 0.5, 0.5, n(2, 0)),
        ev(0, 1.0, 0.5, n(2, 1, "hammer")),
        ev(0, 1.5, 0.85, n(1, 0)),
        ev(0, 2.5, 0.5, n(1, 3)),
        ev(0, 3.0, 0.5, n(1, 0, "pull")),
        ev(0, 3.5, 0.5, n(2, 2)),
        ev(1, 0.0, 0.5, n(1, 0)),
        ev(1, 0.5, 0.5, n(2, 2)),
        ev(1, 1.0, 0.85, n(2, -1)),
        ev(1, 2.0, 0.85, [n(3, 1), n(2, 2)]),
        ev(1, 3.0, 0.5, n(3, 0)),
        ev(1, 3.5, 0.5, n(3, 1, "hammer")),
        ev(2, 0.0, 2.5, n(3, 2, "vib")),
      ],
    },
    {
      id: "turn_b5_grit_crunch",
      category: "turnarounds",
      name: "Gritty b5 Blue-Note Crunch Turnaround",
      feel: "shuffle",
      defaultBpm: 92,
      bars: [
        { label: "Bar 11", roman: "I7" },
        { label: "Bar 12", roman: "V7" },
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Leans right into the gritty b5 blue note on both Bar 11 and Bar 12 before pulling off and resolving cleanly through V7's leading tone.",
      events: [
        ev(0, 0.0, 0.65, n(2, 3)),
        ev(0, 0.67, 0.38, n(2, 2, "pull")),
        ev(0, 1.0, 0.9, n(2, 0, "curl")),
        ev(0, 2.0, 0.85, n(3, 2)),
        ev(0, 3.0, 0.85, n(3, 0)),
        ev(1, 0.0, 0.85, n(2, -1)),
        ev(1, 1.0, 0.85, n(2, 2)),
        ev(1, 2.0, 0.65, n(2, 3)),
        ev(1, 2.67, 0.38, n(2, 2, "pull")),
        ev(1, 3.0, 0.65, n(3, 1)),
        ev(1, 3.67, 0.38, n(3, 1)),
        ev(2, 0.0, 2.6, n(3, 2, "vib")),
      ],
    },

    // ===== 5. BLUES-ROCK CLICHES & FAST RUNS (HENDRIX / SRV / PAGE INSPIRATION) =====
    {
      id: "cliche_chuck_page_bend",
      category: "cliches",
      name: "Classic Rock-Blues Bend → Double-Stop",
      feel: "shuffle",
      defaultBpm: 104,
      bars: [
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "The timeless Chuck Berry / Page / SRV opening punch: full G-string bend straight into barred B+e double-stops, capped by a b3 curl.",
      events: [
        ev(0, 0.0, 0.6, n(2, 2, "bend2")),
        ev(0, 0.67, 0.35, [n(1, 0), n(0, 0)]),
        ev(0, 1.0, 0.55, [n(1, 0), n(0, 0)]),
        ev(0, 1.67, 0.35, n(2, 2, "bend2")),
        ev(0, 2.0, 0.55, [n(1, 0), n(0, 0)]),
        ev(0, 2.67, 0.35, n(1, 3)),
        ev(0, 3.0, 0.55, n(1, 0, "pull")),
        ev(0, 3.67, 0.35, n(2, 2)),
        ev(1, 0.0, 0.6, n(2, 0, "curl")),
        ev(1, 0.67, 2.1, n(3, 2, "vib")),
      ],
    },
    {
      id: "cliche_srv_triplets",
      category: "cliches",
      name: "Texas Triplet Pull-Off Flurry",
      feel: "shuffle",
      defaultBpm: 98,
      bars: [
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Fast cascading pentatonic triplets with snappy pull-offs — practice at 65% speed first so every triplet sits deep in the pocket.",
      events: [
        ev(0, 0.0, 0.6, n(2, 2, "bend2")),
        ev(0, 0.67, 0.32, n(1, 0)),
        ev(0, 1.0, 0.32, n(0, 0)),
        ev(0, 1.33, 0.32, n(1, 3)),
        ev(0, 1.67, 0.32, n(1, 0, "pull")),
        ev(0, 2.0, 0.32, n(2, 2)),
        ev(0, 2.33, 0.32, n(2, 0, "pull")),
        ev(0, 2.67, 0.32, n(3, 2)),
        ev(0, 3.0, 0.32, n(2, 2)),
        ev(0, 3.33, 0.32, n(2, 0, "pull")),
        ev(0, 3.67, 0.32, n(3, 0)),
        ev(1, 0.0, 2.3, n(3, 2, "vib")),
      ],
    },
    {
      id: "cliche_page_b5_cascade",
      category: "cliches",
      name: "Page / Hendrix b5 Blues-Scale Cascade",
      feel: "straight",
      defaultBpm: 102,
      bars: [
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Rips straight down the minor blues scale with a rapid 16th-note pull-off through the gritty b5 blue note right into the Root.",
      events: [
        ev(0, 0.0, 0.45, n(0, 3)),
        ev(0, 0.5, 0.45, n(0, 0, "pull")),
        ev(0, 1.0, 0.45, n(1, 3)),
        ev(0, 1.5, 0.45, n(1, 0, "pull")),
        ev(0, 2.0, 0.24, n(2, 3)),
        ev(0, 2.25, 0.24, n(2, 2, "pull")),
        ev(0, 2.5, 0.45, n(2, 0, "pull")),
        ev(0, 3.0, 0.45, n(3, 2)),
        ev(0, 3.5, 0.45, n(2, 0, "curl")),
        ev(1, 0.0, 2.3, n(3, 2, "vib")),
      ],
    },
    {
      id: "cliche_hendrix_double_stops",
      category: "cliches",
      name: "Hendrix R&B Double-Stop Hammer Riff",
      feel: "straight",
      defaultBpm: 94,
      bars: [
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Classic Hendrix/Curtis Mayfield chordal double-stops hammering into the Root and Major 3rd across the D, G, and B strings.",
      events: [
        ev(0, 0.0, 0.45, [n(3, 0), n(2, 0)]),
        ev(0, 0.5, 0.45, [n(3, 2, "hammer"), n(2, 0)]),
        ev(0, 1.0, 0.45, [n(2, 0), n(1, 0)]),
        ev(0, 1.5, 0.45, [n(2, 1, "hammer"), n(1, 0)]),
        ev(0, 2.0, 0.45, [n(3, 2), n(2, 0)]),
        ev(0, 2.5, 0.45, [n(3, 0), n(2, 0)]),
        ev(0, 3.0, 0.45, [n(4, 2), n(3, 2)]),
        ev(0, 3.5, 0.45, [n(3, 0), n(2, 0)]),
        ev(1, 0.0, 2.2, [n(3, 2), n(2, 1)]),
      ],
    },
    {
      id: "cliche_high_bend_climax",
      category: "cliches",
      name: "Twin-Bend Climax & Rapid Descent",
      feel: "shuffle",
      defaultBpm: 100,
      bars: [
        { label: "Bar 1", roman: "I7" },
        { label: "Bar 2", roman: "I7" },
      ],
      why: "Double-bends the b7 up a full step to the Root on the B string, then tumbles down the box in fast triplets into a grace-3rd landing.",
      events: [
        ev(0, 0.0, 0.85, n(1, 3, "bend2")),
        ev(0, 1.0, 0.6, n(1, 3, "bend2")),
        ev(0, 1.67, 0.32, n(0, 0)),
        ev(0, 2.0, 0.32, n(0, 3)),
        ev(0, 2.33, 0.32, n(0, 0, "pull")),
        ev(0, 2.67, 0.32, n(1, 3)),
        ev(0, 3.0, 0.32, n(1, 0, "pull")),
        ev(0, 3.33, 0.32, n(2, 2)),
        ev(0, 3.67, 0.32, n(2, 0, "pull")),
        ev(1, 0.0, 0.35, n(2, 1, "hammer")),
        ev(1, 0.35, 2.3, n(3, 2, "vib")),
      ],
    },
  ];

  function formatTabToken(fret, art) {
    if (art === "curl") return `${fret}^`;
    if (art === "bend1") return `${fret}b${fret + 1}`;
    if (art === "bend2") return `${fret}b${fret + 2}`;
    if (art === "bend2r") return `${fret}b${fret + 2}r${fret}`;
    if (art === "hammer") return `h${fret}`;
    if (art === "pull") return `p${fret}`;
    if (art === "slide") return `/${fret}`;
    if (art === "vib") return `${fret}~`;
    return String(fret);
  }

  function bendSemitonesForArt(art) {
    if (art === "curl") return 0.35;
    if (art === "bend1") return 1;
    if (art === "bend2" || art === "bend2r") return 2;
    return 0;
  }

  // Transposes a lick cleanly into any of the 7 keys (A, E, G, B, C, D, Bb)
  function buildLickForKey(lickId, keyName) {
    const raw = RAW_LICKS.find((l) => l.id === lickId) || RAW_LICKS[0];
    const T = GCT.Theory;
    const keyCfg = T.BLUES_KEYS[keyName] || T.BLUES_KEYS.A;
    const anchor = KEY_ANCHORS[keyCfg.key] !== undefined ? KEY_ANCHORS[keyCfg.key] : 5;

    const bars = raw.bars.map((b, idx) => {
      const chordName = keyCfg.chords[b.roman] || keyCfg.I;
      return {
        index: idx,
        label: b.label,
        roman: b.roman,
        chordName,
        chord: T.CHORDS[chordName],
      };
    });

    let minFret = 15;
    let maxFret = 0;

    const events = raw.events.map((e, idx) => {
      const barObj = bars[e.bar] || bars[0];
      const notes = e.notes.map((nt) => {
        const fret = anchor + nt.r;
        if (fret < minFret) minFret = fret;
        if (fret > maxFret) maxFret = fret;

        const baseMidi = T.getFretMidi(nt.s, fret);
        const bendSemi = bendSemitonesForArt(nt.art);
        const targetPc = ((baseMidi + Math.round(bendSemi)) % 12 + 12) % 12;
        const toneInfo = T.getChordToneInfo(barObj.chord, targetPc) || T.getExtensionToneInfo(barObj.chord, targetPc);

        return {
          stringIndex: nt.s,
          fret,
          midi: baseMidi,
          art: nt.art,
          bendSemitones: bendSemi,
          bendRelease: nt.art === "bend2r",
          slideFromMidi: nt.art === "slide" ? baseMidi - 1 : null,
          legato: nt.art === "hammer" || nt.art === "pull",
          vibrato: nt.art === "vib",
          token: formatTabToken(fret, nt.art),
          role: toneInfo ? toneInfo.role : "pass",
          noteName: toneInfo ? toneInfo.note : T.pcToName(targetPc, keyCfg.preferFlats),
        };
      });

      return {
        index: idx,
        bar: e.bar,
        beat: e.beat,
        absBeat: e.bar * 4 + e.beat,
        dur: e.dur,
        notes,
      };
    });

    return {
      id: raw.id,
      category: raw.category,
      name: raw.name,
      feel: raw.feel,
      defaultBpm: raw.defaultBpm,
      why: raw.why,
      keyName: keyCfg.key,
      anchorFret: anchor,
      minFret: Math.max(0, minFret),
      maxFret: Math.min(T.MAX_FRET, maxFret),
      totalBars: bars.length,
      bars,
      events,
    };
  }

  // Maps swung offbeats (.67) <-> straight offbeats (.5) when user toggles feel,
  // while preserving true triplets (.33 + .67) and licks containing 16th-note subdivisions (.25/.75).
  function getEffectiveEventBeat(evObj, allEvents, feel) {
    const base = Math.floor(evObj.beat + 0.0001);
    const frac = evObj.beat - base;
    if (feel === "shuffle") {
      // Never swing straight licks that contain 16th-note subdivisions anywhere in the lick
      const hasSixteenths = allEvents.some((other) => {
        const f = other.beat - Math.floor(other.beat + 0.0001);
        return Math.abs(f - 0.25) < 0.04 || Math.abs(f - 0.75) < 0.04;
      });
      if (hasSixteenths) return evObj.beat;
    }
    const hasInnerSubdiv = allEvents.some(
      (other) =>
        other.bar === evObj.bar &&
        other.beat > base + 0.18 &&
        other.beat < base + 0.44
    );
    if (hasInnerSubdiv) return evObj.beat;
    if (feel === "straight" && Math.abs(frac - 0.67) < 0.04) {
      return base + 0.5;
    }
    if (feel === "shuffle" && Math.abs(frac - 0.5) < 0.03) {
      return base + 2 / 3;
    }
    return evObj.beat;
  }

  function getLicksByCategory(categoryId) {
    return RAW_LICKS.filter((l) => l.category === categoryId);
  }

  GCT.Licks = {
    KEY_ANCHORS,
    CATEGORIES,
    RAW_LICKS,
    getLicksByCategory,
    buildLickForKey,
    getEffectiveEventBeat,
  };
})();
