// Phase 2 Metadata: 8-Artist DNA Matrix, 8-Artist A/B Comparison Sets, 6 Mutually Exclusive Lenses, Tension Lab & 12-Week Roadmap
window.ATLAS_META = {
  artistOrder: ['tbone', 'bb', 'freddie', 'albert', 'clapton', 'hendrix', 'page', 'srv'],

  lenses: [
    {
      id: 'chordTones',
      name: '1. Chord-Tone Map (Standard)',
      short: 'Chord-Tone Map',
      desc: 'Default studio view: shows active chord tones (R, 3, 5, b7), scale overlay, tension tones, numbered phrase dots, and the bar-by-bar Tension & Resolution Map.'
    },
    {
      id: 'guideTones',
      name: '2. Guide-Tone Spine (3rds & b7s)',
      short: 'Guide-Tone Spine',
      desc: 'Strips the fretboard down strictly to each chord\'s 3rd and b7, maps exact half-step voice-leading drops across bars, and lets you audition the pure 3rd/b7 guide-tone skeleton.'
    },
    {
      id: 'tensionHeatmap',
      name: '3. Tension vs. Release Heatmap',
      short: 'Tension Heatmap',
      desc: 'Recolors the entire fretboard & phrase strictly into Safe Rest (Green), Active Color (Amber), and High Tension (Red), with a live Tension Arc & release-ratio chart.'
    },
    {
      id: 'hybridSplit',
      name: '4. Major vs. Minor Hybrid Split',
      short: 'Major/Minor Split',
      desc: 'Separates Major-Only colors (9, 3, 6/13) in gold from Minor-Only grit (b3, 4, b5, b7) in magenta and Shared Pillars (R, 5) in sky blue, flagging exact hybrid crossover points.'
    },
    {
      id: 'rhythmSpace',
      name: '5. Rhythm, Anticipation & Space Grid',
      short: 'Rhythm & Space Grid',
      desc: 'Maps every note onto a beat-subdivision grid (12/8 triplets or straight 8ths), flags off-beat anticipations on the fretboard, and measures the exact Space Meter (% silence).'
    },
    {
      id: 'earQuiz',
      name: '6. Ear-Quiz Blind Mode',
      short: 'Ear-Quiz Blind Mode',
      desc: 'Hides fret labels, scale overlays, and TAB spoilers behind mystery (?) pins so you can listen first, identify the target tones/devices by ear, and score yourself.'
    }
  ],

  artists: {
    tbone: {
      id: 'tbone',
      name: 'T-Bone Walker',
      era: '1942–1959 (Electric Blues Architect)',
      tuningSummary: 'Standard (E-A-D-G-B-E)',
      color: '#14b8a6',
      signatureBox: 'Sliding 9th/13th Chord Shapes + Upper T-Bone Box',
      tensionBalance: '20% Grit / 80% Swing Chord-Tone Release',
      noteDensity: 'Low-Medium (Big-Band Horn Economy)',
      majorVsMinor: 'Strongly major/dominant-9th with light b3 vocal curls',
      favoriteTargets: '9th, Major 6th/13th, 3rd ↔ b7 guide-tone chains across VI7→ii7→V9',
      signatureDevices: 'Half-step sliding dominant-9th stabs, Charlie Christian swing arpeggios, crisp jump-blues double-stops',
      avoidNoteTrap: 'Treats every chord as a mini horn arrangement—never sits passively in static minor pentatonic over secondary dominants.'
    },
    bb: {
      id: 'bb',
      name: 'B.B. King',
      era: '1951–1965 (Regal / Kent Peak)',
      tuningSummary: 'Standard (E-A-D-G-B-E)',
      color: '#f59e0b',
      signatureBox: 'B.B. Box (Root on B-string fret 10 in A)',
      tensionBalance: '25% Grit / 75% Vocal Release',
      noteDensity: 'Low (Ultra-Spacious Call & Response)',
      majorVsMinor: 'Major-leaning (6th, 9th, R) with surgical b3→3 vocal bends',
      favoriteTargets: 'Root (vibrato), Major 6th/13th (turns into IV7 3rd), 9th, 4→5 high sting',
      signatureDevices: 'Butterfly vibrato, silent 2-beat gaps, #iv°7 & II7–V7 jazz-blues turnarounds, horn-section staccato punches',
      avoidNoteTrap: 'Never lingers on a raw unbent major 3rd over I7—reaches it via b3→3 bend and snaps straight to Root or 6th.'
    },
    freddie: {
      id: 'freddie',
      name: 'Freddie King',
      era: '1960–1971 (Federal / Shelter Peak)',
      tuningSummary: 'Standard (E-A-D-G-B-E)',
      color: '#f97316',
      signatureBox: 'Box 1 ↔ Box 2 Snapping Hybrid + Instrumental Hooks',
      tensionBalance: '45% Texas Bite / 55% Singing Release',
      noteDensity: 'Medium (Punchy Instrumental Hooks)',
      majorVsMinor: 'Seamless 50/50 major-pentatonic hooks answering raw b5/b3 cries',
      favoriteTargets: 'Major 6th, b3→3 snaps, VI7→II7→V7 bright 3rds ("The Stumble"), screaming 4→5 bends',
      signatureDevices: 'Plastic thumbpick + metal index-fingerpick pop, iconic instrumental themes, sharp stop-time shuffle stabs',
      avoidNoteTrap: 'Balances aggressive b5 blues fire with bright major-6th melody so instrumentals stay memorable without vocals.'
    },
    albert: {
      id: 'albert',
      name: 'Albert King',
      era: '1961–1983 (Stax / Fillmore / In Session)',
      tuningSummary: 'Down-Tuned C# / Upside-Down Left-Handed (Mapped Standard)',
      color: '#ec4899',
      signatureBox: 'Albert King Box (3-Fret Upper B & e Window)',
      tensionBalance: '65% Mammoth Bend Tension / 35% Pure-Pitch Release',
      noteDensity: 'Ultra-Low (6–10 Towering Notes per 4 Bars)',
      majorVsMinor: 'Ferocious minor-over-major overbends balanced by straight b7/R landings & sweet IV7 6ths',
      favoriteTargets: 'b7→R whole-step bends, 1.5-step (3-fret!) vocal screams, pure zero-vibrato peak sustain',
      signatureDevices: 'Thumb-plucked pop, 1.5-step overbends (b3→b5, R→b3), huge silent gaps, relentless repetition into IV7',
      avoidNoteTrap: 'Proves you don\'t need 100 notes—3 frets plus lethal timing and pitch-perfect bends dominate any rhythm section.'
    },
    clapton: {
      id: 'clapton',
      name: 'Eric Clapton',
      era: '1966–1994 (Beano → Cream → Dominos → Cradle)',
      tuningSummary: 'Standard (E-A-D-G-B-E)',
      color: '#22c55e',
      signatureBox: 'Box 1 ↔ Box 2 "Crossroads" Fluid Hybrid',
      tensionBalance: '40% Vocal Cry / 60% Singing Melodic Release',
      noteDensity: 'Medium (Fluid Connected Phrases)',
      majorVsMinor: 'Textbook hybrid switching—smoothly pivots from Mixolydian 6th/3rd on I7 into b7/3rd on IV7',
      favoriteTargets: 'Major 3rd → IV7 b7 1-fret pivot, 6/13 sustain, high V7→IV7 vocal arcs',
      signatureDevices: 'Cranked "woman tone" / glass Strat sustain, disciplined steady wrist vibrato, straight-8ths rock-blues precision',
      avoidNoteTrap: 'Synthesized all Three Kings into clean, connected phrases—never sounds choppy or disconnected from the chords.'
    },
    hendrix: {
      id: 'hendrix',
      name: 'Jimi Hendrix',
      era: '1967–1970 (AYE → Berkeley)',
      tuningSummary: 'Eb Standard (-1 semitone)',
      color: '#a855f7',
      signatureBox: 'Chord-Fragment Double-Stops + Full-Neck Mixolydian',
      tensionBalance: '50% Harmonic Color / 50% Melodic Release',
      noteDensity: 'Medium-High (Orchestral Rhythm-Lead Blend)',
      majorVsMinor: 'True 50/50 hybrid — deliberately rubs #9 (b3) against major 3rd, then melts into Curtis Mayfield 6th double-stops',
      favoriteTargets: '3+5 and R+3 chord fragments, 9th/13th extensions, parallel V9→IV9 triads',
      signatureDevices: 'Sliding 6th double-stops (G+e), thumb-over chord-melody fills, vocal rubato bends, 7#9 color tension',
      avoidNoteTrap: 'Fuses rhythm and lead so every 2-note double-stop paints the exact chord change even without a keyboard player.'
    },
    page: {
      id: 'page',
      name: 'Jimmy Page',
      era: '1969–1975 (Led Zeppelin I–PG)',
      tuningSummary: 'Standard (plus Drop-D on Moby Dick)',
      color: '#38bdf8',
      signatureBox: 'Box 1 / Box 2 Pivots + High-Drama Tele/Les Paul Bends',
      tensionBalance: '55% Dramatic Tension / 45% Explosive Release',
      noteDensity: 'Dynamic Extremes (Whisper Space → Rapid Flurries)',
      majorVsMinor: 'Riff-anchored b3→3 hooks paired with chromatic passing dominants (bV7, bII7) and straight-8ths rock-blues Mixolydian',
      favoriteTargets: 'b5 blue note (both as scrape and as bV7 root!), dramatic 4→5 bends, bII7 (b2) turnaround tension',
      signatureDevices: 'Bend-and-release cries, chromatic V7→bV7→IV7 walk-downs, tritone-sub bII7 turnarounds, straight-8ths rock double-stops',
      avoidNoteTrap: 'Uses extreme dynamic contrast—massive space makes his sudden triplet flurries hit like thunder.'
    },
    srv: {
      id: 'srv',
      name: 'Stevie Ray Vaughan',
      era: '1983–1989 (Texas Flood → In Step)',
      tuningSummary: 'Eb Standard (-1 semitone)',
      color: '#ef4444',
      signatureBox: 'Box 1 & Box 2 Hybrid + Double-Stop Slams',
      tensionBalance: '60% Grit / 40% Driving Release',
      noteDensity: 'High (Relentless Texas Shuffle Momentum)',
      majorVsMinor: 'Minor-pentatonic fire ignited by b3→3 snaps, Chuck Berry double-stops, and sunny IV7 major 3rds',
      favoriteTargets: '5+R double-stops, b7→R whole-step bends, 3 of I7 → b7 of IV7 guide-tone drops',
      signatureDevices: 'Muffled string rakes into target bends, aggressive unison bends, chromatic double-stop turnarounds, heavy triplet swing',
      avoidNoteTrap: 'Keeps minor pentatonic sounding major-blues authentic by snapping b3→3 on I7 and honoring the bright 3rd on IV7.'
    }
  },

  // 4 "Play Over Same Backing Track" A/B Comparison Sets — ALL 8 ARTISTS!
  abSets: [
    {
      id: 'ab-bar1',
      title: 'Moment 1: Bar 1–4 Opening Statement over I7',
      subtitle: 'How all 8 guitarists establish major-blues authority right out of the gate over A7 (with quick-change D7).',
      feel: 'Shuffle',
      bpm: 88,
      chords12: ['A7','D7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'],
      momentBars: [0, 3],
      phrases: {
        tbone: {
          label: 'T-Bone Walker — Sliding 9th/13th Swing Fragments',
          summary: 'Slides chromatically into a warm 3+6 double-stop, highlights the 9th over I7, and drops 1 fret to outline IV7 cleanly.',
          tags: ['Sliding 9th', 'Swing Economy'],
          notes: [
            { bar: 0, beat: 0.67, dur: 0.67, str: 2, fretA: 6, slideFrom: -1, bend: 0, doubleStop: { str: 1, fretA: 7 }, role: '3+6 slide' },
            { bar: 0, beat: 1.67, dur: 0.67, str: 0, fretA: 7, bend: 0, role: '9' },
            { bar: 0, beat: 2.33, dur: 1.0, str: 0, fretA: 5, bend: 0, vib: true, role: 'R' },
            { bar: 1, beat: 0.0, dur: 1.0, str: 2, fretA: 5, bend: 0, doubleStop: { str: 1, fretA: 7 }, role: 'b7+3 (IV7)' },
            { bar: 1, beat: 1.67, dur: 1.33, str: 2, fretA: 7, bend: 0, role: 'R (IV7)' },
            { bar: 2, beat: 0.67, dur: 0.67, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
            { bar: 2, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' }
          ]
        },
        bb: {
          label: 'B.B. King — Vocal B.B. Box + Silence',
          summary: 'Hits a singing b3→3 bend straight to Root with butterfly vibrato, glides to the 6th (3rd of IV7) in bar 2, then leaves beats 3–4 wide open.',
          tags: ['b3→3 Bend', '6/13 Target', 'Open Space'],
          notes: [
            { bar: 0, beat: 0.67, dur: 0.67, str: 1, fretA: 13, bend: 1, role: 'b3→3' },
            { bar: 0, beat: 1.33, dur: 1.67, str: 1, fretA: 10, bend: 0, vib: true, role: 'R' },
            { bar: 1, beat: 0.67, dur: 0.67, str: 1, fretA: 12, bend: 0, role: '9' },
            { bar: 1, beat: 1.33, dur: 1.33, str: 2, fretA: 11, bend: 0, vib: true, role: '6 (IV 3rd)' },
            { bar: 2, beat: 0.67, dur: 0.67, str: 1, fretA: 13, bend: 0.35, role: 'b3 curl' },
            { bar: 2, beat: 1.33, dur: 1.67, str: 1, fretA: 10, bend: 0, vib: true, role: 'R + Space' }
          ]
        },
        freddie: {
          label: 'Freddie King — Snapping Major-6th Instrumental Hook',
          summary: 'Barks out a Hide Away-style major-pentatonic hook (b3→3→5→6) with crisp thumbpick pop before answering on IV7.',
          tags: ['Thumbpick Snap', 'Major-6th Hook'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.5, str: 2, fretA: 5, bend: 0, role: 'b3' },
            { bar: 0, beat: 0.5, dur: 0.5, str: 2, fretA: 6, bend: 0, role: '3' },
            { bar: 0, beat: 1.0, dur: 0.67, str: 1, fretA: 5, bend: 0, role: '5' },
            { bar: 0, beat: 2.0, dur: 1.0, str: 1, fretA: 7, bend: 0, vib: true, role: '6/13' },
            { bar: 1, beat: 0.0, dur: 1.0, str: 2, fretA: 7, bend: 0, doubleStop: { str: 1, fretA: 7 }, role: 'R+3 (IV7)' },
            { bar: 1, beat: 1.67, dur: 1.0, str: 2, fretA: 5, bend: 0.35, role: 'b7 (IV7)' },
            { bar: 2, beat: 0.67, dur: 0.67, str: 2, fretA: 5, bend: 1, role: 'b3→3' },
            { bar: 2, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' }
          ]
        },
        albert: {
          label: 'Albert King — 3-Fret Overbend Cry + Giant Space',
          summary: 'Sits completely stationary in the Albert King Box, ripping a pure-pitch b7→R bend and a 1.5-step cry with massive pauses.',
          tags: ['Albert Box', '1.5-Step Bend', 'Ultra-Space'],
          notes: [
            { bar: 0, beat: 0.67, dur: 1.67, str: 1, fretA: 8, bend: 2, role: 'b7→R cry' },
            { bar: 1, beat: 0.67, dur: 1.33, str: 0, fretA: 8, bend: 3, bendRelease: true, role: 'b3→b5→b3!' },
            { bar: 1, beat: 2.33, dur: 1.0, str: 1, fretA: 10, bend: 0, role: '5 (IV7 / R)' },
            { bar: 2, beat: 0.67, dur: 0.67, str: 0, fretA: 8, bend: 1, role: 'b3→3' },
            { bar: 2, beat: 1.33, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R' }
          ]
        },
        clapton: {
          label: 'Eric Clapton — Liquid Beano Box 1→2 Hybrid',
          summary: 'Connects b3→3 vocal bends directly into a singing 6→9→R→6→5 melody with warm Les Paul sustain.',
          tags: ['Fluid Hybrid', 'Singing Sustain'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 2, fretA: 5, bend: 1, role: 'b3→3' },
            { bar: 0, beat: 0.67, dur: 0.67, str: 1, fretA: 5, bend: 0, role: '5' },
            { bar: 0, beat: 1.67, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '6/13' },
            { bar: 1, beat: 0.0, dur: 0.67, str: 2, fretA: 5, bend: 0, role: 'b7 (IV7)' },
            { bar: 1, beat: 1.0, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '3 (IV7)' },
            { bar: 2, beat: 0.67, dur: 0.67, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
            { bar: 2, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' }
          ]
        },
        hendrix: {
          label: 'Jimi Hendrix — Chord-Fragment Double-Stops',
          summary: 'Paints the harmony directly with warm 3+5 and R+3 double-stops blended with sweet Mixolydian 6th/9th slides.',
          tags: ['Chord Fragments', 'Mixolydian', '6th Double-Stops'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 2, fretA: 6, bend: 0, doubleStop: { str: 1, fretA: 5 }, role: '3+5 (I7)' },
            { bar: 0, beat: 1.0, dur: 0.67, str: 1, fretA: 7, bend: 0, doubleStop: { str: 0, fretA: 7 }, role: '6+9' },
            { bar: 0, beat: 2.0, dur: 1.0, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' },
            { bar: 1, beat: 0.0, dur: 1.0, str: 2, fretA: 5, bend: 0, doubleStop: { str: 0, fretA: 5 }, role: 'b7+5 (IV7)' },
            { bar: 1, beat: 1.33, dur: 1.0, str: 1, fretA: 7, bend: 0, vib: true, role: '3 (IV7)' },
            { bar: 2, beat: 0.0, dur: 0.67, str: 2, fretA: 6, bend: 0, doubleStop: { str: 0, fretA: 5 }, role: '3+R (I7)' },
            { bar: 2, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' }
          ]
        },
        page: {
          label: 'Jimmy Page — Dramatic Bend + Rapid b5 Burst',
          summary: 'Holds a razor-edged Telecaster bend over bar 1, answers gently on the IV7 3rd, then erupts in a tight b5→4→b3→R flurry.',
          tags: ['Dramatic Bend', 'b5 Flurry', 'Dynamic Whiplash'],
          notes: [
            { bar: 0, beat: 0.67, dur: 1.67, str: 2, fretA: 7, bend: 2, vib: true, role: '4→5 cry' },
            { bar: 1, beat: 0.0, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '3 (IV7)' },
            { bar: 1, beat: 2.0, dur: 1.0, str: 2, fretA: 7, bend: 0, role: 'R (IV7)' },
            { bar: 2, beat: 0.0, dur: 0.33, str: 2, fretA: 8, bend: 0, role: 'b5' },
            { bar: 2, beat: 0.33, dur: 0.33, str: 2, fretA: 7, bend: 0, role: '4' },
            { bar: 2, beat: 0.67, dur: 0.67, str: 2, fretA: 5, bend: 1, role: 'b3→3' },
            { bar: 2, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' }
          ]
        },
        srv: {
          label: 'Stevie Ray Vaughan — Rake Bend + 5+R Slam',
          summary: 'Attacks beat 1 with a ferocious 4→5 bend straight into a ringing 5+R double-stop, drops through b5, and snaps b3→3 onto Root.',
          tags: ['Rake Bend', 'Double-Stop', 'b5 Grit'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 2, fretA: 7, bend: 2, role: '4→5 rake' },
            { bar: 0, beat: 0.67, dur: 0.67, str: 1, fretA: 5, bend: 0, doubleStop: { str: 0, fretA: 5 }, role: '5+R' },
            { bar: 0, beat: 1.67, dur: 0.67, str: 1, fretA: 8, bend: 0, role: 'b7' },
            { bar: 0, beat: 2.33, dur: 0.67, str: 2, fretA: 8, bend: 0, role: 'b5' },
            { bar: 1, beat: 0.0, dur: 1.0, str: 2, fretA: 7, bend: 0, doubleStop: { str: 1, fretA: 7 }, role: 'R+3 (IV7)' },
            { bar: 1, beat: 1.33, dur: 1.0, str: 2, fretA: 5, bend: 0.35, role: 'b7 (IV7)' },
            { bar: 2, beat: 0.0, dur: 0.67, str: 2, fretA: 5, bend: 1, role: 'b3→3' },
            { bar: 2, beat: 0.67, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' }
          ]
        }
      }
    },
    {
      id: 'ab-bar45',
      title: 'Moment 2: Bar 4→5 The I7 → IV7 Guide-Tone Pivot',
      subtitle: 'The most important transition in 12-bar major blues: turning the 3rd of I7 (C# in A) down a half-step into the b7 of IV7 (C in D7).',
      feel: '12/8 Slow Blues',
      bpm: 64,
      chords12: ['A7','D7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'],
      momentBars: [3, 6],
      phrases: {
        tbone: {
          label: 'T-Bone Walker — Rising Dom7 Arpeggio → 1-Fret Drop',
          summary: 'Runs cleanly up R–3–5–b7 of I7 in bar 4 and drops straight onto the b7 and 3rd of IV7 with jazz-horn precision.',
          tags: ['Dom7 Arpeggio', 'Guide-Tone Drop'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 3, fretA: 7, bend: 0, role: 'R (I7)' },
            { bar: 0, beat: 0.67, dur: 0.67, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
            { bar: 0, beat: 1.33, dur: 0.67, str: 1, fretA: 5, bend: 0, role: '5 (I7)' },
            { bar: 0, beat: 2.33, dur: 1.0, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
            { bar: 1, beat: 0.0, dur: 1.33, str: 2, fretA: 5, bend: 0, vib: true, role: 'b7 (IV7)' },
            { bar: 1, beat: 2.0, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '3 (IV7)' },
            { bar: 2, beat: 1.33, dur: 1.33, str: 1, fretA: 5, bend: 0, role: '9 (IV7)' },
            { bar: 3, beat: 0.0, dur: 2.0, str: 3, fretA: 7, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        bb: {
          label: 'B.B. King — Pure Horn-Section Guide-Tone Drop',
          summary: 'Clean, vocal 3rd of I7 stepping down 1 fret to b7 of IV7 right on beat 1 of bar 5, blooming into the warm 3rd of IV7.',
          tags: ['Guide-Tone Pivot', 'Vocal Economy'],
          notes: [
            { bar: 0, beat: 1.33, dur: 0.67, str: 1, fretA: 10, bend: 0, role: 'R (I7)' },
            { bar: 0, beat: 2.67, dur: 1.0, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
            { bar: 1, beat: 0.0, dur: 1.33, str: 2, fretA: 5, bend: 0, vib: true, role: 'b7 (IV7)' },
            { bar: 1, beat: 2.0, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '3 (IV7)' },
            { bar: 2, beat: 1.33, dur: 1.33, str: 2, fretA: 7, bend: 0, role: 'R (IV7)' },
            { bar: 3, beat: 0.0, dur: 2.0, str: 3, fretA: 7, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        freddie: {
          label: 'Freddie King — Snappy Double-Stop Drop into IV7',
          summary: 'Punches 3+5 double-stops on I7, snaps down to IV7 b7, and climbs up to the bright B.B. Box 3rd of IV7.',
          tags: ['Double-Stop', 'Neck Climb'],
          notes: [
            { bar: 0, beat: 0.67, dur: 0.67, str: 2, fretA: 6, bend: 0, doubleStop: { str: 1, fretA: 5 }, role: '3+5 (I7)' },
            { bar: 0, beat: 2.0, dur: 1.0, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
            { bar: 1, beat: 0.0, dur: 1.33, str: 2, fretA: 5, bend: 0, vib: true, role: 'b7 (IV7)' },
            { bar: 1, beat: 2.0, dur: 1.33, str: 2, fretA: 11, bend: 0, vib: true, role: '3 (IV7 / 6)' },
            { bar: 2, beat: 1.0, dur: 1.33, str: 0, fretA: 10, bend: 0, role: 'R (IV7)' },
            { bar: 3, beat: 0.0, dur: 0.67, str: 1, fretA: 13, bend: 1, role: 'b3→3 (I7)' },
            { bar: 3, beat: 0.67, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        albert: {
          label: 'Albert King — 1.5-Step Scream Launching into IV7 b7',
          summary: 'Builds massive pressure on bar 4 with a 1.5-step bend, then exhales straight onto the pure unbent b7 of IV7 on bar 5 beat 1.',
          tags: ['1.5-Step Scream', 'Pure Pitch Landing'],
          notes: [
            { bar: 0, beat: 1.33, dur: 1.67, str: 1, fretA: 10, bend: 3, role: 'R→b3 (1.5-step!)' },
            { bar: 1, beat: 0.0, dur: 1.67, str: 0, fretA: 8, bend: 0, vib: true, role: 'b7 (IV7)' },
            { bar: 1, beat: 2.33, dur: 1.0, str: 0, fretA: 10, bend: 0, role: 'R (IV7)' },
            { bar: 2, beat: 1.33, dur: 1.67, str: 2, fretA: 11, bend: 0, vib: true, role: '3 (IV7 / 6)' },
            { bar: 3, beat: 0.0, dur: 1.0, str: 1, fretA: 8, bend: 2, role: 'b7→R (I7)' },
            { bar: 3, beat: 1.33, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        clapton: {
          label: 'Eric Clapton — Mature Slow-Blues Guide-Tone Elegance',
          summary: 'Strips bar 4→5 down to pure Chicago storytelling (Five Long Years style): C# → C → F# → A with zero wasted motion.',
          tags: ['Chicago Restraint', 'Guide-Tone Spine'],
          notes: [
            { bar: 0, beat: 1.0, dur: 1.0, str: 3, fretA: 7, bend: 0, role: 'R (I7)' },
            { bar: 0, beat: 2.33, dur: 1.33, str: 2, fretA: 6, bend: 0, vib: true, role: '3 (I7)' },
            { bar: 1, beat: 0.0, dur: 1.67, str: 2, fretA: 5, bend: 0, vib: true, role: 'b7 (IV7)' },
            { bar: 1, beat: 2.33, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '3 (IV7 / 6)' },
            { bar: 2, beat: 1.33, dur: 1.33, str: 2, fretA: 5, bend: 0.35, role: 'b7 (IV7)' },
            { bar: 3, beat: 0.0, dur: 0.67, str: 2, fretA: 5, bend: 1, role: 'b3→3 (I7)' },
            { bar: 3, beat: 0.67, dur: 2.0, str: 3, fretA: 7, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        hendrix: {
          label: 'Jimi Hendrix — 6th Double-Stop 1-Fret Morph',
          summary: 'Holds the tonic Root on the high e-string while dropping the G-string just one fret (C#→C), then soars into the upper IV9 9th bend.',
          tags: ['6th Double-Stop', 'Upper IV9 Bend'],
          notes: [
            { bar: 0, beat: 1.33, dur: 1.67, str: 2, fretA: 6, bend: 0, doubleStop: { str: 0, fretA: 5 }, role: '3+R (I7)' },
            { bar: 1, beat: 0.0, dur: 1.67, str: 2, fretA: 5, bend: 0, doubleStop: { str: 0, fretA: 5 }, role: 'b7+5 (IV7)' },
            { bar: 2, beat: 0.0, dur: 1.67, str: 0, fretA: 10, bend: 2, vib: true, role: 'R→9 (IV9)' },
            { bar: 2, beat: 2.33, dur: 1.0, str: 2, fretA: 11, bend: 0, role: '3 (IV7)' },
            { bar: 3, beat: 0.0, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        page: {
          label: 'Jimmy Page — Mixolydian Drop + b5 Sting',
          summary: 'Slides down Mixolydian 6→5→3 over I7, steps cleanly to IV7\'s b7 and 3rd, and bites back into I7 through the b5 blue note.',
          tags: ['Mixolydian', 'b5 Passing'],
          notes: [
            { bar: 0, beat: 0.67, dur: 0.67, str: 1, fretA: 7, bend: 0, role: '6/13' },
            { bar: 0, beat: 1.33, dur: 0.67, str: 1, fretA: 5, bend: 0, role: '5' },
            { bar: 0, beat: 2.33, dur: 1.0, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
            { bar: 1, beat: 0.0, dur: 1.33, str: 2, fretA: 5, bend: 0, role: 'b7 (IV7)' },
            { bar: 1, beat: 2.0, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '3 (IV7)' },
            { bar: 2, beat: 1.33, dur: 0.67, str: 2, fretA: 8, bend: 0, role: 'b5' },
            { bar: 2, beat: 2.0, dur: 1.0, str: 2, fretA: 7, bend: 0, role: 'R (IV7)' },
            { bar: 3, beat: 0.0, dur: 2.0, str: 3, fretA: 7, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        srv: {
          label: 'Stevie Ray Vaughan — Biting Double-Stop Pivot',
          summary: 'Pushes into bar 5 with a 3+5 double-stop on I7, snaps down to the gritty b7 of IV7, then hammers a sunny R+3 IV7 punch.',
          tags: ['Double-Stop', 'Guide-Tone Grit'],
          notes: [
            { bar: 0, beat: 0.67, dur: 0.67, str: 2, fretA: 7, bend: 2, role: '4→5' },
            { bar: 0, beat: 2.0, dur: 1.33, str: 2, fretA: 6, bend: 0, doubleStop: { str: 1, fretA: 5 }, role: '3+5 (I7)' },
            { bar: 1, beat: 0.0, dur: 1.0, str: 2, fretA: 5, bend: 0.35, role: 'b7 (IV7)' },
            { bar: 1, beat: 1.33, dur: 1.33, str: 2, fretA: 7, bend: 0, doubleStop: { str: 1, fretA: 7 }, role: 'R+3 (IV7)' },
            { bar: 2, beat: 1.0, dur: 1.33, str: 1, fretA: 8, bend: 2, role: '4→5 (IV7)' },
            { bar: 3, beat: 0.0, dur: 0.67, str: 2, fretA: 5, bend: 1, role: 'b3→3 (I7)' },
            { bar: 3, beat: 0.67, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R (I7)' }
          ]
        }
      }
    },
    {
      id: 'ab-bar910',
      title: 'Moment 3: Bar 9–10 The V7 → IV7 Climax Peak',
      subtitle: 'How all 8 masters shape the emotional peak of the 12-bar chorus as V7 (E7) steps down to IV7 (D7).',
      feel: 'Shuffle',
      bpm: 96,
      chords12: ['A7','D7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'],
      momentBars: [8, 10],
      phrases: {
        tbone: {
          label: 'T-Bone Walker — Swinging Parallel 9th Arpeggios',
          summary: 'Glides down crisp R–5–3 dominant outlines across V7 and IV7 without a single bend—pure horn-section swing.',
          tags: ['Swing Arpeggios', 'Zero Bends'],
          notes: [
            { bar: 0, beat: 0.67, dur: 0.67, str: 0, fretA: 12, bend: 0, role: 'R (V7)' },
            { bar: 0, beat: 1.33, dur: 0.67, str: 1, fretA: 12, bend: 0, role: '5 (V7)' },
            { bar: 0, beat: 2.0, dur: 1.0, str: 1, fretA: 9, bend: 0, role: '3 (V7)' },
            { bar: 1, beat: 0.67, dur: 0.67, str: 0, fretA: 10, bend: 0, role: 'R (IV7)' },
            { bar: 1, beat: 1.33, dur: 0.67, str: 1, fretA: 10, bend: 0, role: '5 (IV7)' },
            { bar: 1, beat: 2.0, dur: 1.0, str: 2, fretA: 11, bend: 0, role: '3 (IV7)' },
            { bar: 2, beat: 0.0, dur: 1.67, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        bb: {
          label: 'B.B. King — High 4→5 Sting Descending to IV7 3rd',
          summary: 'Hits a singing high-register Root of V7 via whole-step bend, then gracefully steps down to the bright 3rd of IV7 and resolves to A.',
          tags: ['High Sting', 'Dynamic Taper'],
          notes: [
            { bar: 0, beat: 0.0, dur: 1.67, str: 0, fretA: 10, bend: 2, vib: true, role: '4→5 (R of V7)' },
            { bar: 0, beat: 2.33, dur: 1.0, str: 1, fretA: 12, bend: 0, role: '5 (V7)' },
            { bar: 1, beat: 0.0, dur: 1.0, str: 0, fretA: 10, bend: 0, role: 'R (IV7)' },
            { bar: 1, beat: 1.67, dur: 1.33, str: 2, fretA: 11, bend: 0, vib: true, role: '3 (IV7)' },
            { bar: 2, beat: 0.0, dur: 0.67, str: 1, fretA: 13, bend: 1, role: 'b3→3' },
            { bar: 2, beat: 0.67, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        freddie: {
          label: 'Freddie King — Bend-Release Cry + Sharp IV7 3rd',
          summary: 'Wails a fierce whole-step bend-and-release over V7, nails IV7\'s bright major 3rd, and slams home with b3→3.',
          tags: ['Bend-Release', 'Texas Sting'],
          notes: [
            { bar: 0, beat: 0.0, dur: 1.67, str: 0, fretA: 10, bend: 2, bendRelease: true, vib: true, role: '4→5→4 (V7)' },
            { bar: 0, beat: 2.33, dur: 1.0, str: 1, fretA: 9, bend: 0, role: '3 (V7)' },
            { bar: 1, beat: 0.0, dur: 1.0, str: 0, fretA: 10, bend: 0, role: 'R (IV7)' },
            { bar: 1, beat: 1.33, dur: 1.33, str: 2, fretA: 11, bend: 0, vib: true, role: '3 (IV7)' },
            { bar: 2, beat: 0.0, dur: 0.67, str: 1, fretA: 13, bend: 1, role: 'b3→3' },
            { bar: 2, beat: 0.67, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        albert: {
          label: 'Albert King — Triple Bent Roots (E → D → A!)',
          summary: 'Spells the entire V7→IV7→I7 progression purely by bending into each chord\'s Root inside the 3-fret Albert Box!',
          tags: ['Triple Root Bends', 'Albert Box'],
          notes: [
            { bar: 0, beat: 0.0, dur: 1.67, str: 0, fretA: 10, bend: 2, role: '4→5 (R of V7)' },
            { bar: 0, beat: 2.33, dur: 1.0, str: 0, fretA: 10, bend: 0, role: 'b7 (V7)' },
            { bar: 1, beat: 0.0, dur: 1.33, str: 0, fretA: 8, bend: 2, role: 'b7→R (IV7)' },
            { bar: 1, beat: 2.0, dur: 1.0, str: 1, fretA: 10, bend: 0, role: '5 (IV7)' },
            { bar: 2, beat: 0.0, dur: 1.0, str: 1, fretA: 8, bend: 2, role: 'b7→R (I7)' },
            { bar: 2, beat: 1.33, dur: 1.67, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        clapton: {
          label: 'Eric Clapton — Crossroads High-Neck Singing Arc',
          summary: 'Combines a soaring V7 bend with clean 5th/3rd chord tones over V7 and IV7 into a vocal b3→3 touchdown.',
          tags: ['Crossroads Arc', 'Chord-Tone Clarity'],
          notes: [
            { bar: 0, beat: 0.0, dur: 1.33, str: 0, fretA: 10, bend: 2, vib: true, role: '4→5 (R of V7)' },
            { bar: 0, beat: 1.67, dur: 0.67, str: 1, fretA: 12, bend: 0, role: '5 (V7)' },
            { bar: 0, beat: 2.33, dur: 1.0, str: 1, fretA: 9, bend: 0, role: '3 (V7)' },
            { bar: 1, beat: 0.0, dur: 0.67, str: 0, fretA: 10, bend: 0, role: 'R (IV7)' },
            { bar: 1, beat: 1.0, dur: 1.33, str: 2, fretA: 11, bend: 0, vib: true, role: '3 (IV7 / 6)' },
            { bar: 2, beat: 0.0, dur: 0.67, str: 1, fretA: 13, bend: 1, role: 'b3→3' },
            { bar: 2, beat: 0.67, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        hendrix: {
          label: 'Jimi Hendrix — Parallel V7 → IV7 Dominant Triads',
          summary: 'Outlines a crisp R-5-3 dominant triad over V7, then drops the exact same triad shape down two frets over IV7.',
          tags: ['Parallel Triads', 'Chord-Tone Clarity'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 0, fretA: 12, bend: 0, role: 'R (V7)' },
            { bar: 0, beat: 0.67, dur: 0.67, str: 1, fretA: 12, bend: 0, role: '5 (V7)' },
            { bar: 0, beat: 1.67, dur: 1.33, str: 1, fretA: 9, bend: 0, role: '3 (V7)' },
            { bar: 1, beat: 0.0, dur: 0.67, str: 0, fretA: 10, bend: 0, role: 'R (IV7)' },
            { bar: 1, beat: 0.67, dur: 0.67, str: 1, fretA: 10, bend: 0, role: '5 (IV7)' },
            { bar: 1, beat: 1.67, dur: 1.33, str: 2, fretA: 11, bend: 0, role: '3 (IV7)' },
            { bar: 2, beat: 0.0, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        page: {
          label: 'Jimmy Page — Chromatic V7 → bV7 → IV7 Tension Line',
          summary: 'Injects the chromatic b5 passing pitch halfway between V7 and IV7—creating his signature dark blues-rock pull.',
          tags: ['Chromatic Passing', 'b5 Tension'],
          notes: [
            { bar: 0, beat: 0.0, dur: 1.0, str: 0, fretA: 12, bend: 0, role: 'R (V7)' },
            { bar: 0, beat: 1.33, dur: 1.0, str: 1, fretA: 9, bend: 0, role: '3 (V7)' },
            { bar: 0, beat: 2.67, dur: 1.0, str: 0, fretA: 11, bend: 0, role: 'b5 bridge!' },
            { bar: 1, beat: 0.0, dur: 1.0, str: 0, fretA: 10, bend: 0, role: 'R (IV7)' },
            { bar: 1, beat: 1.33, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '3 (IV7)' },
            { bar: 2, beat: 0.0, dur: 0.67, str: 2, fretA: 5, bend: 1, role: 'b3→3' },
            { bar: 2, beat: 0.67, dur: 2.0, str: 3, fretA: 7, bend: 0, vib: true, role: 'R (I7)' }
          ]
        },
        srv: {
          label: 'Stevie Ray Vaughan — Anticipated High V7 + b5 Cascade',
          summary: 'Punches high V7 stabs, plunges down a gritty b5 cascade across IV7, and slams into the Box 1 Root.',
          tags: ['Anticipation', 'b5 Cascade'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 0, fretA: 12, bend: 0, role: 'R (V7)' },
            { bar: 0, beat: 0.67, dur: 0.67, str: 0, fretA: 10, bend: 0, role: 'b7 (V7)' },
            { bar: 0, beat: 1.67, dur: 1.0, str: 1, fretA: 12, bend: 0, role: '5 (V7)' },
            { bar: 1, beat: 0.0, dur: 0.67, str: 2, fretA: 8, bend: 0, role: 'b5' },
            { bar: 1, beat: 0.67, dur: 0.67, str: 2, fretA: 7, bend: 0, role: 'R (IV7)' },
            { bar: 1, beat: 1.67, dur: 1.0, str: 2, fretA: 5, bend: 0.35, role: 'b7 (IV7)' },
            { bar: 2, beat: 0.0, dur: 0.67, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
            { bar: 2, beat: 0.67, dur: 2.0, str: 3, fretA: 7, bend: 0, vib: true, role: 'R (I7)' }
          ]
        }
      }
    },
    {
      id: 'ab-bar1112',
      title: 'Moment 4: Bar 11–12 The Turnaround Launchpad',
      subtitle: 'Closing the 12-bar chorus and launching straight back into bar 1 across all 8 guitarists.',
      feel: '12/8 Slow Blues',
      bpm: 66,
      chords12: ['A7','D7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'],
      momentBars: [10, 11],
      phrases: {
        tbone: {
          label: 'T-Bone Walker — Sliding 9th Chord Turnaround',
          summary: 'Settles on the 6th and Root in bar 11, then punches a crisp dominant-9th double-stop setup on bar 12.',
          tags: ['9th Chord Stab', 'Swing Closure'],
          notes: [
            { bar: 0, beat: 0.0, dur: 1.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' },
            { bar: 0, beat: 1.67, dur: 1.0, str: 2, fretA: 11, bend: 0, role: '6/13 (I7)' },
            { bar: 1, beat: 0.67, dur: 1.0, str: 1, fretA: 9, bend: 0, role: '3 (V7)' },
            { bar: 1, beat: 2.0, dur: 1.67, str: 1, fretA: 12, bend: 0, doubleStop: { str: 0, fretA: 12 }, role: '5+R (V7)' }
          ]
        },
        bb: {
          label: 'B.B. King — Sparse Vocal Root → V7 5th Setup',
          summary: 'Resolves gently to the tonic Root in bar 11, leaves wide space, then taps the 5th of V7 (9th of key) to invite the next chorus.',
          tags: ['Space', 'V7 5th'],
          notes: [
            { bar: 0, beat: 0.0, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' },
            { bar: 1, beat: 1.33, dur: 0.67, str: 2, fretA: 9, bend: 0, role: 'R (V7 / 5)' },
            { bar: 1, beat: 2.0, dur: 1.67, str: 1, fretA: 12, bend: 0, vib: true, role: '5 (V7 / 9)' }
          ]
        },
        freddie: {
          label: 'Freddie King — Snappy Chromatic Walk + V7 Punch',
          summary: 'Hammers the Root then steps down the G+e turnaround with crisp thumbpick pop straight into V7.',
          tags: ['Thumbpick Walk', 'V7 Punch'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 1, fretA: 10, bend: 0, role: 'R (I7)' },
            { bar: 0, beat: 1.0, dur: 0.67, str: 2, fretA: 12, bend: 0, role: 'b7' },
            { bar: 0, beat: 1.67, dur: 0.67, str: 2, fretA: 11, bend: 0, role: '6/13' },
            { bar: 0, beat: 2.33, dur: 0.67, str: 2, fretA: 10, bend: 0, role: 'b6' },
            { bar: 0, beat: 3.0, dur: 1.0, str: 2, fretA: 9, bend: 0, role: '5 (R of V7)' },
            { bar: 1, beat: 0.0, dur: 1.67, str: 1, fretA: 9, bend: 0, vib: true, role: '3 (V7)' }
          ]
        },
        albert: {
          label: 'Albert King — Dead-Stop Root + Stinging V7 Pickup',
          summary: 'Nails a single towering b7→R bend in bar 11, drops dead silent for 4 beats, then snaps onto V7\'s Root right before bar 1.',
          tags: ['Dead-Stop Space', 'Single Cry'],
          notes: [
            { bar: 0, beat: 0.0, dur: 1.33, str: 1, fretA: 8, bend: 2, role: 'b7→R' },
            { bar: 0, beat: 1.67, dur: 1.0, str: 1, fretA: 10, bend: 0, role: 'R + Silence' },
            { bar: 1, beat: 2.33, dur: 1.33, str: 2, fretA: 9, bend: 0, vib: true, role: 'R (V7)' }
          ]
        },
        clapton: {
          label: 'Eric Clapton — Lyrical b3→3 → 6th → V7 5th',
          summary: 'Smoothly links bar 11\'s vocal resolution into a singing 9th/5th of V7 that begs for the next chorus.',
          tags: ['Vocal Arc', '9th Setup'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 1, fretA: 13, bend: 1, role: 'b3→3' },
            { bar: 0, beat: 0.67, dur: 0.67, str: 2, fretA: 11, bend: 0, role: '6/13' },
            { bar: 0, beat: 1.33, dur: 1.67, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' },
            { bar: 1, beat: 1.33, dur: 1.67, str: 1, fretA: 12, bend: 0, vib: true, role: '5 (V7 / 9)' }
          ]
        },
        hendrix: {
          label: 'Jimi Hendrix — Warm Mid-Neck D+B Chromatic Walk',
          summary: 'Thicker, cello-like turnaround walking the D-string down chromatically beneath a ringing B-string 5th.',
          tags: ['Inner-Voice Walk', 'Warm Register'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 3, fretA: 7, bend: 0, role: 'R (I7)' },
            { bar: 0, beat: 1.0, dur: 0.67, str: 3, fretA: 5, bend: 0, doubleStop: { str: 1, fretA: 5 }, role: 'b7+5' },
            { bar: 0, beat: 1.67, dur: 0.67, str: 3, fretA: 4, bend: 0, doubleStop: { str: 1, fretA: 5 }, role: '6+5' },
            { bar: 0, beat: 2.33, dur: 0.67, str: 3, fretA: 3, bend: 0, doubleStop: { str: 1, fretA: 5 }, role: 'b6+5' },
            { bar: 0, beat: 3.0, dur: 1.0, str: 3, fretA: 2, bend: 0, doubleStop: { str: 1, fretA: 5 }, role: '5+5' },
            { bar: 1, beat: 0.0, dur: 2.0, str: 2, fretA: 4, bend: 0, vib: true, role: '5 (V7)' }
          ]
        },
        page: {
          label: 'Jimmy Page — Boogie Climb + Tritone-Sub b2 Hint',
          summary: 'Climbs joyfully up the major boogie arpeggio (R→b3→3→5→6) and leans on the sharp/menacing b2 tension note right before bar 1.',
          tags: ['Boogie Climb', 'Tritone Tension'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 3, fretA: 7, bend: 0, role: 'R' },
            { bar: 0, beat: 0.67, dur: 0.67, str: 2, fretA: 5, bend: 0, role: 'b3' },
            { bar: 0, beat: 1.33, dur: 0.67, str: 2, fretA: 6, bend: 0, role: '3' },
            { bar: 0, beat: 2.0, dur: 0.67, str: 1, fretA: 5, bend: 0, role: '5' },
            { bar: 0, beat: 2.67, dur: 1.0, str: 1, fretA: 7, bend: 0, role: '6/13' },
            { bar: 1, beat: 0.0, dur: 1.33, str: 1, fretA: 9, bend: 0, role: '3 (V7)' },
            { bar: 1, beat: 2.0, dur: 1.67, str: 1, fretA: 11, bend: 0, vib: true, role: 'b2 pull → R' }
          ]
        },
        srv: {
          label: 'Stevie Ray Vaughan — High G+e Chromatic Turnaround',
          summary: 'Classic Texas turnaround: static high 5th ringing above a descending chromatic G-string walk (b7→6→b6→5) into V7.',
          tags: ['Chromatic Turnaround', 'Double-Stop'],
          notes: [
            { bar: 0, beat: 0.0, dur: 0.67, str: 3, fretA: 7, bend: 0, role: 'R (I7)' },
            { bar: 0, beat: 1.0, dur: 0.67, str: 2, fretA: 12, bend: 0, doubleStop: { str: 0, fretA: 12 }, role: 'b7+5' },
            { bar: 0, beat: 1.67, dur: 0.67, str: 2, fretA: 11, bend: 0, doubleStop: { str: 0, fretA: 12 }, role: '6+5' },
            { bar: 0, beat: 2.33, dur: 0.67, str: 2, fretA: 10, bend: 0, doubleStop: { str: 0, fretA: 12 }, role: 'b6+5' },
            { bar: 0, beat: 3.0, dur: 1.0, str: 2, fretA: 9, bend: 0, doubleStop: { str: 0, fretA: 12 }, role: '5+5' },
            { bar: 1, beat: 0.0, dur: 2.0, str: 1, fretA: 12, bend: 0, vib: true, role: '5 (V7)' }
          ]
        }
      }
    }
  ],

  // Ear-Training & Tension Lab presets (all in canonical Key of A, dynamically transposable to any key!)
  tensionLab: {
    harmonicVariants: [
      { id: 'standard', name: 'Standard I7–IV7–V7', desc: 'Classic 12-bar major blues progression.', chordsA: ['A7','A7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'] },
      { id: 'quick', name: 'Quick-Change IV7 (Bar 2)', desc: 'Moves early to IV7 in bar 2 (T-Bone / B.B. / Hendrix slow blues staple).', chordsA: ['A7','D7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'] },
      { id: 'dim', name: 'Passing #iv°7 (Bar 6)', desc: 'IV7 climbs chromatically through D#dim7 into I7 (How Blue Can You Get / The Stumble).', chordsA: ['A7','D7','A7','A7','D7','D#dim7','A7','A7','E7','D7','A7','E7'] },
      { id: 'ivm', name: 'IV7 → iv7 Minor Plagal Color', desc: 'Bittersweet shift from D7 to Dm7 in bar 6 before resolving home to A7.', chordsA: ['A7','D7','A7','A7','D7','Dm7','A7','A7','E7','D7','A7','E7'] },
      { id: 'jazz', name: 'Stormy Monday / Jazz-Blues (VI7 → ii7 → V9)', desc: 'T-Bone Walker classic: F#7 (bar 8) → Bm7 (bar 9) → E9 (bar 10) → A7.', chordsA: ['A7','D9','A7','A7','D9','D9','A7','F#7','Bm7','E9','A7','E9'] },
      { id: 'chrom', name: 'Chromatic V7 → bV7 → IV7', desc: 'Jimmy Page "You Shook Me" descent: E7 → Eb7 → D7 across bars 9–11.', chordsA: ['A7','A7','A7','A7','D7','D7','A7','A7','E7','Eb7','D7','E7'] }
    ],
    approaches: {
      minorPent: {
        id: 'minorPent',
        name: 'Pure Minor Pentatonic over I7',
        badge: 'Gritty / Static Tension',
        color: '#ef4444',
        scaleOverlay: 'minorPent',
        explanation: 'Plays ONLY R, b3, 4, 5, b7 across all 12 bars with zero chord-tone adjustments. Notice the raw rock attitude—and notice how the unbent b3 clashes slightly against I7 and ignores the harmonic shift on IV7 and V7.',
        notes: [
          { bar: 0, beat: 0.67, dur: 0.67, str: 2, fretA: 5, bend: 0, role: 'b3 (raw)' },
          { bar: 0, beat: 1.33, dur: 0.67, str: 2, fretA: 7, bend: 0, role: '4' },
          { bar: 0, beat: 2.0, dur: 1.33, str: 1, fretA: 5, bend: 0, role: '5' },
          { bar: 1, beat: 0.67, dur: 0.67, str: 1, fretA: 8, bend: 0, role: 'b7' },
          { bar: 1, beat: 1.33, dur: 0.67, str: 0, fretA: 5, bend: 0, role: 'R' },
          { bar: 1, beat: 2.0, dur: 1.33, str: 2, fretA: 5, bend: 0, role: 'b3 (static)' },
          { bar: 2, beat: 0.67, dur: 0.67, str: 2, fretA: 7, bend: 0, role: '4' },
          { bar: 2, beat: 1.33, dur: 0.67, str: 2, fretA: 5, bend: 0, role: 'b3' },
          { bar: 2, beat: 2.0, dur: 1.33, str: 3, fretA: 7, bend: 0, role: 'R' },
          { bar: 3, beat: 1.33, dur: 0.67, str: 3, fretA: 5, bend: 0, role: 'b7' },
          { bar: 3, beat: 2.0, dur: 1.33, str: 3, fretA: 7, bend: 0, role: 'R' },
          { bar: 4, beat: 0.67, dur: 0.67, str: 2, fretA: 5, bend: 0, role: 'b3' },
          { bar: 4, beat: 1.33, dur: 1.33, str: 2, fretA: 7, bend: 0, role: '4 (IV R)' },
          { bar: 5, beat: 0.67, dur: 0.67, str: 1, fretA: 8, bend: 0, role: 'b7' },
          { bar: 5, beat: 1.33, dur: 1.33, str: 1, fretA: 5, bend: 0, role: '5' },
          { bar: 6, beat: 0.67, dur: 0.67, str: 2, fretA: 5, bend: 0, role: 'b3' },
          { bar: 6, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, role: 'R' },
          { bar: 7, beat: 1.33, dur: 1.33, str: 1, fretA: 5, bend: 0, role: '5' },
          { bar: 8, beat: 0.67, dur: 0.67, str: 0, fretA: 8, bend: 0, role: 'b3 (raw)' },
          { bar: 8, beat: 1.33, dur: 1.33, str: 0, fretA: 5, bend: 0, role: 'R' },
          { bar: 9, beat: 0.67, dur: 0.67, str: 1, fretA: 8, bend: 0, role: 'b7' },
          { bar: 9, beat: 1.33, dur: 1.33, str: 2, fretA: 7, bend: 0, role: '4' },
          { bar: 10, beat: 0.67, dur: 0.67, str: 2, fretA: 5, bend: 0, role: 'b3' },
          { bar: 10, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, role: 'R' },
          { bar: 11, beat: 1.33, dur: 1.33, str: 1, fretA: 5, bend: 0, role: '5' }
        ]
      },
      majorPent: {
        id: 'majorPent',
        name: 'Pure Major Pentatonic over I7',
        badge: 'Bright / Sweet Release',
        color: '#10b981',
        scaleOverlay: 'majorPent',
        explanation: 'Uses ONLY R, 9, 3, 5, 6 (sunny T-Bone Walker / Allman Brothers sweetness). Hear how joyful and consonant it feels on I7—and notice how much smoother it gets when you shift on IV7 rather than sitting on the key\'s major 3rd.',
        notes: [
          { bar: 0, beat: 0.67, dur: 0.67, str: 2, fretA: 6, bend: 0, role: '3' },
          { bar: 0, beat: 1.33, dur: 0.67, str: 1, fretA: 5, bend: 0, role: '5' },
          { bar: 0, beat: 2.0, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '6/13' },
          { bar: 1, beat: 0.67, dur: 0.67, str: 0, fretA: 7, bend: 0, role: '9' },
          { bar: 1, beat: 1.33, dur: 1.67, str: 0, fretA: 5, bend: 0, vib: true, role: 'R' },
          { bar: 2, beat: 0.67, dur: 0.67, str: 1, fretA: 7, bend: 0, role: '6/13' },
          { bar: 2, beat: 1.33, dur: 0.67, str: 1, fretA: 5, bend: 0, role: '5' },
          { bar: 2, beat: 2.0, dur: 1.33, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' },
          { bar: 3, beat: 1.33, dur: 1.33, str: 2, fretA: 6, bend: 0, role: '3' },
          { bar: 4, beat: 0.67, dur: 0.67, str: 1, fretA: 7, bend: 0, vib: true, role: '6 (IV 3rd)' },
          { bar: 4, beat: 1.33, dur: 1.33, str: 0, fretA: 5, bend: 0, role: 'R (IV 5th)' },
          { bar: 5, beat: 0.67, dur: 0.67, str: 1, fretA: 7, bend: 0, role: '6 (IV 3rd)' },
          { bar: 5, beat: 1.33, dur: 1.33, str: 1, fretA: 5, bend: 0, role: '5 (IV 9th)' },
          { bar: 6, beat: 0.67, dur: 0.67, str: 2, fretA: 6, bend: 0, role: '3' },
          { bar: 6, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' },
          { bar: 7, beat: 1.33, dur: 1.33, str: 1, fretA: 7, bend: 0, role: '6/13' },
          { bar: 8, beat: 0.67, dur: 0.67, str: 0, fretA: 7, bend: 0, role: '9 (V 5th)' },
          { bar: 8, beat: 1.33, dur: 1.33, str: 1, fretA: 5, bend: 0, role: '5 (V R)' },
          { bar: 9, beat: 0.67, dur: 0.67, str: 1, fretA: 7, bend: 0, role: '6 (IV 3rd)' },
          { bar: 9, beat: 1.33, dur: 1.33, str: 1, fretA: 5, bend: 0, role: '5 (IV 9th)' },
          { bar: 10, beat: 0.67, dur: 0.67, str: 2, fretA: 6, bend: 0, role: '3' },
          { bar: 10, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' },
          { bar: 11, beat: 1.33, dur: 1.33, str: 0, fretA: 7, bend: 0, role: '9 (V 5th)' }
        ]
      },
      hybridMix: {
        id: 'hybridMix',
        name: 'Hybrid Mixolydian + b3→3 Bend',
        badge: 'Authentic Blues Bite + Vocal Release',
        color: '#f59e0b',
        scaleOverlay: 'mixolydian',
        explanation: 'The gold standard of major blues: bends b3 cleanly into 3 before snapping to Root, targets the 6th/3rd on IV7, and hits V7\'s own major 3rd in bar 9—giving you BOTH raw blues soul and unmistakable chord-tone authority.',
        notes: [
          { bar: 0, beat: 0.67, dur: 0.67, str: 2, fretA: 5, bend: 1, role: 'b3→3 bend' },
          { bar: 0, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' },
          { bar: 1, beat: 0.67, dur: 0.67, str: 1, fretA: 7, bend: 0, role: '6/13' },
          { bar: 1, beat: 1.33, dur: 1.33, str: 1, fretA: 5, bend: 0, role: '5' },
          { bar: 2, beat: 0.67, dur: 0.67, str: 2, fretA: 5, bend: 0.35, role: 'b3 curl' },
          { bar: 2, beat: 1.33, dur: 1.67, str: 3, fretA: 7, bend: 0, vib: true, role: 'R' },
          { bar: 3, beat: 1.33, dur: 0.67, str: 3, fretA: 5, bend: 0, role: 'b7' },
          { bar: 3, beat: 2.33, dur: 1.0, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
          { bar: 4, beat: 0.0, dur: 1.33, str: 2, fretA: 5, bend: 0, vib: true, role: 'b7 (IV7)' },
          { bar: 4, beat: 2.0, dur: 1.33, str: 1, fretA: 7, bend: 0, vib: true, role: '3 (IV7)' },
          { bar: 5, beat: 0.67, dur: 0.67, str: 2, fretA: 8, bend: 0, role: 'b5 (#iv°7)' },
          { bar: 5, beat: 1.33, dur: 1.33, str: 2, fretA: 7, bend: 0, role: 'R (IV7)' },
          { bar: 6, beat: 0.0, dur: 0.67, str: 2, fretA: 5, bend: 1, role: 'b3→3' },
          { bar: 6, beat: 0.67, dur: 2.0, str: 3, fretA: 7, bend: 0, vib: true, role: 'R (I7)' },
          { bar: 7, beat: 1.33, dur: 1.33, str: 1, fretA: 7, bend: 0, role: '6 (VI R)' },
          { bar: 8, beat: 0.0, dur: 1.33, str: 0, fretA: 12, bend: 0, vib: true, role: 'R (V7)' },
          { bar: 8, beat: 2.0, dur: 1.33, str: 1, fretA: 9, bend: 0, role: '3 (V7)' },
          { bar: 9, beat: 0.0, dur: 1.0, str: 0, fretA: 10, bend: 0, role: 'R (IV7)' },
          { bar: 9, beat: 1.67, dur: 1.33, str: 2, fretA: 11, bend: 0, vib: true, role: '3 (IV7)' },
          { bar: 10, beat: 0.0, dur: 0.67, str: 1, fretA: 13, bend: 1, role: 'b3→3' },
          { bar: 10, beat: 0.67, dur: 2.0, str: 1, fretA: 10, bend: 0, vib: true, role: 'R (I7)' },
          { bar: 11, beat: 1.33, dur: 1.67, str: 1, fretA: 12, bend: 0, vib: true, role: '5 (V7)' }
        ]
      },
      guideTones: {
        id: 'guideTones',
        name: 'Guide-Tone Skeleton (3rds & b7s)',
        badge: 'Pure Voice-Leading Spine',
        color: '#a855f7',
        scaleOverlay: 'none',
        explanation: 'Strips the entire 12-bar form down to ONLY the 3rds and b7s moving by half-step or whole-step! Mute the Chords slider while playing this and notice how you can STILL hear every single chord change with crystal clarity.',
        notes: [
          { bar: 0, beat: 0.0, dur: 2.0, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
          { bar: 0, beat: 2.0, dur: 1.5, str: 3, fretA: 5, bend: 0, role: 'b7 (I7)' },
          { bar: 1, beat: 0.0, dur: 2.0, str: 2, fretA: 5, bend: 0, role: 'b7 (IV7)' },
          { bar: 1, beat: 2.0, dur: 1.5, str: 3, fretA: 4, bend: 0, role: '3 (IV7)' },
          { bar: 2, beat: 0.0, dur: 2.0, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
          { bar: 2, beat: 2.0, dur: 1.5, str: 3, fretA: 5, bend: 0, role: 'b7 (I7)' },
          { bar: 3, beat: 0.0, dur: 3.0, str: 2, fretA: 6, bend: 0, role: '3 (I7) →' },
          { bar: 4, beat: 0.0, dur: 2.0, str: 2, fretA: 5, bend: 0, vib: true, role: 'b7 (IV7)' },
          { bar: 4, beat: 2.0, dur: 1.5, str: 3, fretA: 4, bend: 0, role: '3 (IV7)' },
          { bar: 5, beat: 0.0, dur: 2.0, str: 2, fretA: 5, bend: 0, role: 'b7 (IV7)' },
          { bar: 5, beat: 2.0, dur: 1.5, str: 3, fretA: 4, bend: 0, role: '3 (IV7)' },
          { bar: 6, beat: 0.0, dur: 2.0, str: 2, fretA: 6, bend: 0, vib: true, role: '3 (I7)' },
          { bar: 6, beat: 2.0, dur: 1.5, str: 3, fretA: 5, bend: 0, role: 'b7 (I7)' },
          { bar: 7, beat: 0.0, dur: 3.0, str: 2, fretA: 6, bend: 0, role: '3 (I7)' },
          { bar: 8, beat: 0.0, dur: 2.0, str: 2, fretA: 7, bend: 0, vib: true, role: 'b7 (V7)' },
          { bar: 8, beat: 2.0, dur: 1.5, str: 3, fretA: 6, bend: 0, role: '3 (V7)' },
          { bar: 9, beat: 0.0, dur: 2.0, str: 2, fretA: 5, bend: 0, vib: true, role: 'b7 (IV7)' },
          { bar: 9, beat: 2.0, dur: 1.5, str: 3, fretA: 4, bend: 0, role: '3 (IV7)' },
          { bar: 10, beat: 0.0, dur: 2.0, str: 2, fretA: 6, bend: 0, vib: true, role: '3 (I7)' },
          { bar: 10, beat: 2.0, dur: 1.5, str: 3, fretA: 5, bend: 0, role: 'b7 (I7)' },
          { bar: 11, beat: 0.0, dur: 2.0, str: 2, fretA: 7, bend: 0, role: 'b7 (V7)' },
          { bar: 11, beat: 2.0, dur: 1.5, str: 3, fretA: 6, bend: 0, role: '3 (V7) →' }
        ]
      }
    }
  },

  // Structured 12-Week Practice Roadmap weaving ALL 8 artists & 6 Analytical Lenses
  roadmap: [
    {
      phase: 'Phase 1: Foundation (Weeks 1–3) — b3→3 Vocal Bends, Space & The Three Kings\' Boxes',
      weeks: [
        { week: 1, title: 'The b3→3 Bend & Silence Habit', focus: 'Stop lingering on raw unbent major 3rds. Use Lens 5 (Rhythm & Space Grid) to leave >45% silence while bending b3→3 cleanly to Root.', dailyPlan: '5 min Tension Lab (Pure Minor vs. Hybrid) + 12 min looping TB05, BB01 & TB08 in Key of A.', examples: ['TB05', 'BB01', 'TB08', 'AK05'] },
        { week: 2, title: 'The B.B. Box vs. Albert King Box', focus: 'Contrast B.B.\'s major-6th/9th sparkle against Albert King\'s compact 3-fret whole-step & 1.5-step vocal cries.', dailyPlan: '5 min A/B Compare Moment 1 (T-Bone, B.B., Albert) + 12 min looping BB03, AK01 & AK10.', examples: ['BB03', 'AK01', 'AK04', 'AK10'] },
        { week: 3, title: 'Shuffle Attack: Freddie\'s Snap vs. SRV\'s Rake', focus: 'Build rhythmic authority across Freddie King\'s Hide Away hook, Clapton\'s Beano sustain, and SRV\'s Texas shuffle.', dailyPlan: '5 min Lens 3 (Tension Heatmap) check + 12 min looping FK01, EC01 & SRV01.', examples: ['FK01', 'EC01', 'SRV01', 'JP08'] }
      ]
    },
    {
      phase: 'Phase 2: Harmonic Navigation (Weeks 4–6) — The I7→IV7 Pivot & Mixolydian Hybrid',
      weeks: [
        { week: 4, title: 'The 1-Fret Guide-Tone Pivot (3 of I7 → b7 of IV7)', focus: 'Use Lens 2 (Guide-Tone Spine) with Chords muted until you hear bar 4→5 shift without backing harmony.', dailyPlan: '5 min Lens 2 Guide-Tone Skeleton + 12 min looping TB04, BB02 & EC09.', examples: ['TB04', 'BB02', 'EC09', 'SRV09'] },
        { week: 5, title: 'Major/Minor Hybrid Switching (Crossroads & Red House)', focus: 'Use Lens 4 (Major vs. Minor Hybrid Split) to see exact crossover notes from Mixolydian 6th/3rd into blues grit.', dailyPlan: '5 min A/B Compare Moment 2 + 12 min looping EC04, JH02 & FK03.', examples: ['EC04', 'JH02', 'FK03', 'EC06'] },
        { week: 6, title: 'Chord-Fragment Double-Stops (T-Bone → Hendrix → Freddie)', focus: 'Trace the lineage of sliding 9th/6th double-stops from T-Bone (1947) through Freddie King to Jimi Hendrix.', dailyPlan: '5 min hybrid-picking warmup + 12 min looping TB01, TB03, FK06 & JH07.', examples: ['TB01', 'TB03', 'FK06', 'JH07'] }
      ]
    },
    {
      phase: 'Phase 3: Tension Devices (Weeks 7–9) — Blue Note b5, Overbends & Feel Mastery',
      weeks: [
        { week: 7, title: 'Taming b5 Blue Notes & 1.5-Step Overbends', focus: 'Use Lens 3 (Tension Heatmap) to control red high-tension spikes (b5 scrapes and Albert King 1.5-step screams) into clean landings.', dailyPlan: '5 min slow pitch-check bends + 12 min looping AK02, FK09, JP03 & JH04.', examples: ['AK02', 'FK09', 'JP03', 'JH04'] },
        { week: 8, title: 'Straight-8ths Rock Blues vs. Blistering Jump Blues', focus: 'Separate straight-8ths drive (Page, Clapton, Albert\'s rumba) from 150–175 BPM jump swing (T-Bone, Clapton, SRV).', dailyPlan: '5 min tempo ladder (70%→95%) + 12 min looping JP06, EC02, TB09 & SRV07.', examples: ['JP06', 'EC02', 'TB09', 'SRV07'] },
        { week: 9, title: 'High-Register V7→IV7 Climax Arcs (Bars 9–10)', focus: 'Shape dramatic downward arcs across V7→IV7—including Albert\'s Triple Bent Roots and Freddie\'s bend-release cries.', dailyPlan: '5 min A/B Compare Moment 3 + 12 min looping AK03, FK04, EC05 & BB10.', examples: ['AK03', 'FK04', 'EC05', 'BB10'] }
      ]
    },
    {
      phase: 'Phase 4: Jazz-Blues Color, Turnarounds & Ear Synthesis (Weeks 10–12)',
      weeks: [
        { week: 10, title: 'Stormy Monday, #iv°7 & VI7→II7→V7 Turnarounds', focus: 'Turn #4/b5 into a consonant chord tone over #iv°7 and II7 while tracing T-Bone & Freddie\'s jazz-blues chains.', dailyPlan: '5 min Tension Lab (Stormy Monday & #iv°7) + 12 min looping TB02, FK05, BB04 & TB07.', examples: ['TB02', 'FK05', 'BB04', 'TB07'] },
        { week: 11, title: 'Chromatic Turnarounds, bV7 Walk-Downs & bII7 Subs', focus: 'Master both G+e and D+B chromatic double-stop turnarounds plus Page\'s V7→bV7→IV7 and bII7 tension.', dailyPlan: '5 min A/B Compare Moment 4 + 12 min looping FK10, SRV03, JH03, JP04 & JP02.', examples: ['FK10', 'SRV03', 'JH03', 'JP04', 'JP02'] },
        { week: 12, title: 'Ear-Quiz Blind Mastery Across 4 Keys (A, E, G, Bb)', focus: 'Turn on Lens 6 (Ear-Quiz Blind Mode) and test your ear on unfamiliar keys while improvising over Full 12-Bar Form.', dailyPlan: '5 min Blind Ear Quiz on 3 random moments + 15 min full-chorus jamming across EC10, AK07, TB10 & JH05.', examples: ['EC10', 'AK07', 'TB10', 'JH05', 'FK07'] }
      ]
    }
  ]
};
