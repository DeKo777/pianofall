import { noteNameToMidi } from './musicTheory'
import type { Hand, Song, SongNote } from './types'

interface StepEvent {
  beat: number
  notes: string[]
  durationBeats: number
  hand: Hand
  velocity?: number
}

function buildSong(
  id: string,
  title: string,
  composer: string,
  bpm: number,
  timeSignature: [number, number],
  events: StepEvent[]
): Song {
  const secPerBeat = 60 / bpm
  const notes: SongNote[] = []
  let nextId = 1

  for (const ev of events) {
    const time = ev.beat * secPerBeat
    const duration = Math.max(0.08, ev.durationBeats * secPerBeat * 0.94)
    const velocity = ev.velocity ?? (ev.hand === 'right' ? 0.78 : 0.6)
    for (const noteName of ev.notes) {
      notes.push({
        id: nextId++,
        midi: noteNameToMidi(noteName),
        time,
        duration,
        velocity,
        hand: ev.hand,
        trackIndex: ev.hand === 'right' ? 0 : 1
      })
    }
  }

  notes.sort((a, b) => a.time - b.time || a.midi - b.midi)
  const duration = notes.reduce((max, n) => Math.max(max, n.time + n.duration), 0)

  return {
    id,
    title,
    composer,
    bpm,
    timeSignature,
    duration,
    notes,
    source: 'demo'
  }
}

function createFurElise(): Song {
  // 3/8 time represented with 1 beat = 1 eighth note at 128 BPM (each 16th = 0.5 beat)
  const events: StepEvent[] = []
  const push = (beat: number, note: string, dur: number, hand: Hand, vel?: number) => {
    events.push({ beat, notes: [note], durationBeats: dur, hand, velocity: vel })
  }

  const addPhraseA = (offset: number, resolveToA: boolean) => {
    // Pickup: E5 D#5
    push(offset + 0.0, 'E5', 0.5, 'right', 0.76)
    push(offset + 0.5, 'D#5', 0.5, 'right', 0.72)
    // Bar 1: E5 D#5 E5 B4 D5 C5
    push(offset + 1.0, 'E5', 0.5, 'right', 0.78)
    push(offset + 1.5, 'D#5', 0.5, 'right', 0.72)
    push(offset + 2.0, 'E5', 0.5, 'right', 0.78)
    push(offset + 2.5, 'B4', 0.5, 'right', 0.72)
    push(offset + 3.0, 'D5', 0.5, 'right', 0.74)
    push(offset + 3.5, 'C5', 0.5, 'right', 0.74)
    // Bar 2: A4 (quarter) + rest + C4 E4 A4 | LH: A2 E3 A3
    push(offset + 4.0, 'A4', 1.0, 'right', 0.8)
    push(offset + 4.0, 'A2', 0.5, 'left', 0.58)
    push(offset + 4.5, 'E3', 0.5, 'left', 0.54)
    push(offset + 5.0, 'A3', 0.5, 'left', 0.56)
    push(offset + 5.5, 'C4', 0.5, 'right', 0.7)
    push(offset + 6.0, 'E4', 0.5, 'right', 0.72)
    push(offset + 6.5, 'A4', 0.5, 'right', 0.76)
    // Bar 3: B4 | LH: E2 E3 G#3 | RH pickup: E4 G#4 B4 (or E4 C5 B4)
    push(offset + 7.0, 'B4', 1.0, 'right', 0.8)
    push(offset + 7.0, 'E2', 0.5, 'left', 0.58)
    push(offset + 7.5, 'E3', 0.5, 'left', 0.54)
    push(offset + 8.0, 'G#3', 0.5, 'left', 0.56)

    if (!resolveToA) {
      push(offset + 8.5, 'E4', 0.5, 'right', 0.7)
      push(offset + 9.0, 'G#4', 0.5, 'right', 0.74)
      push(offset + 9.5, 'B4', 0.5, 'right', 0.76)
      // Bar 4: C5 | LH: A2 E3 A3 | RH: E4
      push(offset + 10.0, 'C5', 1.0, 'right', 0.82)
      push(offset + 10.0, 'A2', 0.5, 'left', 0.58)
      push(offset + 10.5, 'E3', 0.5, 'left', 0.54)
      push(offset + 11.0, 'A3', 0.5, 'left', 0.56)
      push(offset + 11.5, 'E4', 0.5, 'right', 0.68)
    } else {
      push(offset + 8.5, 'E4', 0.5, 'right', 0.7)
      push(offset + 9.0, 'C5', 0.5, 'right', 0.76)
      push(offset + 9.5, 'B4', 0.5, 'right', 0.74)
      // Bar 4: A4 | LH: A2 E3 A3
      push(offset + 10.0, 'A4', 1.5, 'right', 0.82)
      push(offset + 10.0, 'A2', 0.5, 'left', 0.6)
      push(offset + 10.5, 'E3', 0.5, 'left', 0.55)
      push(offset + 11.0, 'A3', 1.0, 'left', 0.58)
    }
  }

  addPhraseA(0, false)
  addPhraseA(12, true)

  // Bridge section (B4 C5 D5 -> E5, etc.)
  const b = 23.5
  push(b + 0.0, 'B4', 0.5, 'right', 0.72)
  push(b + 0.5, 'C5', 0.5, 'right', 0.75)
  push(b + 1.0, 'D5', 0.5, 'right', 0.78)
  // C major: E5 (dotted eighth) G4 F5 E5 | LH: C3 G3 C4
  push(b + 1.5, 'E5', 1.5, 'right', 0.82)
  push(b + 1.5, 'C3', 0.5, 'left', 0.58)
  push(b + 2.0, 'G3', 0.5, 'left', 0.54)
  push(b + 2.5, 'C4', 0.5, 'left', 0.56)
  push(b + 3.0, 'G4', 0.5, 'right', 0.72)
  push(b + 3.5, 'F5', 0.5, 'right', 0.78)
  push(b + 4.0, 'E5', 0.5, 'right', 0.76)
  // G major: D5 | LH: G2 G3 B3 | RH: F4 E5 D5
  push(b + 4.5, 'D5', 1.5, 'right', 0.8)
  push(b + 4.5, 'G2', 0.5, 'left', 0.58)
  push(b + 5.0, 'G3', 0.5, 'left', 0.54)
  push(b + 5.5, 'B3', 0.5, 'left', 0.56)
  push(b + 6.0, 'F4', 0.5, 'right', 0.72)
  push(b + 6.5, 'E5', 0.5, 'right', 0.78)
  push(b + 7.0, 'D5', 0.5, 'right', 0.76)
  // A minor: C5 | LH: A2 E3 A3 | RH: E4 D5 C5
  push(b + 7.5, 'C5', 1.5, 'right', 0.8)
  push(b + 7.5, 'A2', 0.5, 'left', 0.58)
  push(b + 8.0, 'E3', 0.5, 'left', 0.54)
  push(b + 8.5, 'A3', 0.5, 'left', 0.56)
  push(b + 9.0, 'E4', 0.5, 'right', 0.72)
  push(b + 9.5, 'D5', 0.5, 'right', 0.76)
  push(b + 10.0, 'C5', 0.5, 'right', 0.74)
  // E major: B4 | LH: E2 E3 E4
  push(b + 10.5, 'B4', 1.5, 'right', 0.8)
  push(b + 10.5, 'E2', 0.5, 'left', 0.6)
  push(b + 11.0, 'E3', 0.5, 'left', 0.56)
  push(b + 11.5, 'E4', 0.5, 'left', 0.58)

  // Return to final Phrase A resolving to A minor
  addPhraseA(36.0, true)

  return buildSong(
    'demo-fur-elise',
    'Für Elise (Opening Theme)',
    'Ludwig van Beethoven',
    126,
    [3, 8],
    events
  )
}

function createOdeToJoy(): Song {
  const events: StepEvent[] = []
  const rh = (beat: number, note: string, dur = 1) =>
    events.push({ beat, notes: [note], durationBeats: dur, hand: 'right', velocity: 0.8 })
  const lh = (beat: number, notes: string[], dur = 2) =>
    events.push({ beat, notes, durationBeats: dur, hand: 'left', velocity: 0.58 })

  // 16 bars in 4/4 (64 beats)
  const melody: Array<[number, string, number]> = [
    // Bars 1-4
    [0, 'E4', 1], [1, 'E4', 1], [2, 'F4', 1], [3, 'G4', 1],
    [4, 'G4', 1], [5, 'F4', 1], [6, 'E4', 1], [7, 'D4', 1],
    [8, 'C4', 1], [9, 'C4', 1], [10, 'D4', 1], [11, 'E4', 1],
    [12, 'E4', 1.5], [13.5, 'D4', 0.5], [14, 'D4', 2],
    // Bars 5-8
    [16, 'E4', 1], [17, 'E4', 1], [18, 'F4', 1], [19, 'G4', 1],
    [20, 'G4', 1], [21, 'F4', 1], [22, 'E4', 1], [23, 'D4', 1],
    [24, 'C4', 1], [25, 'C4', 1], [26, 'D4', 1], [27, 'E4', 1],
    [28, 'D4', 1.5], [29.5, 'C4', 0.5], [30, 'C4', 2],
    // Bars 9-12
    [32, 'D4', 1], [33, 'D4', 1], [34, 'E4', 1], [35, 'C4', 1],
    [36, 'D4', 1], [37, 'E4', 0.5], [37.5, 'F4', 0.5], [38, 'E4', 1], [39, 'C4', 1],
    [40, 'D4', 1], [41, 'E4', 0.5], [41.5, 'F4', 0.5], [42, 'E4', 1], [43, 'D4', 1],
    [44, 'C4', 1], [45, 'D4', 1], [46, 'G3', 2],
    // Bars 13-16
    [48, 'E4', 1], [49, 'E4', 1], [50, 'F4', 1], [51, 'G4', 1],
    [52, 'G4', 1], [53, 'F4', 1], [54, 'E4', 1], [55, 'D4', 1],
    [56, 'C4', 1], [57, 'C4', 1], [58, 'D4', 1], [59, 'E4', 1],
    [60, 'D4', 1.5], [61.5, 'C4', 0.5], [62, 'C4', 2]
  ]

  for (const [beat, note, dur] of melody) {
    rh(beat, note, dur)
  }

  const bass: Array<[number, string[], number]> = [
    [0, ['C3', 'G3'], 4],
    [4, ['G2', 'G3'], 4],
    [8, ['C3', 'G3'], 4],
    [12, ['G2', 'D3'], 4],
    [16, ['C3', 'G3'], 4],
    [20, ['G2', 'G3'], 4],
    [24, ['C3', 'G3'], 2], [26, ['F2', 'C3'], 2],
    [28, ['G2', 'D3'], 2], [30, ['C3', 'E3'], 2],
    [32, ['G2', 'D3'], 2], [34, ['C3', 'E3'], 2],
    [36, ['G2', 'D3'], 2], [38, ['C3', 'E3'], 2],
    [40, ['G2', 'D3'], 2], [42, ['G2', 'B2'], 2],
    [44, ['A2', 'E3'], 2], [46, ['G2', 'D3'], 2],
    [48, ['C3', 'G3'], 4],
    [52, ['G2', 'G3'], 4],
    [56, ['C3', 'G3'], 2], [58, ['F2', 'C3'], 2],
    [60, ['G2', 'D3'], 2], [62, ['C3', 'E3', 'G3'], 2]
  ]

  for (const [beat, notes, dur] of bass) {
    lh(beat, notes, dur)
  }

  return buildSong('demo-ode-to-joy', 'Ode to Joy', 'Ludwig van Beethoven', 112, [4, 4], events)
}

function createCanonEtude(): Song {
  const events: StepEvent[] = []
  const chords: Array<{ bass: [string, string, string]; top: string[] }> = [
    { bass: ['C3', 'G3', 'C4'], top: ['E5', 'G4', 'C5', 'E5'] },
    { bass: ['G2', 'D3', 'G3'], top: ['D5', 'G4', 'B4', 'D5'] },
    { bass: ['A2', 'E3', 'A3'], top: ['C5', 'E4', 'A4', 'C5'] },
    { bass: ['E2', 'B2', 'E3'], top: ['B4', 'E4', 'G4', 'B4'] },
    { bass: ['F2', 'C3', 'F3'], top: ['A4', 'F4', 'A4', 'C5'] },
    { bass: ['C2', 'G2', 'C3'], top: ['G4', 'E4', 'G4', 'C5'] },
    { bass: ['F2', 'C3', 'F3'], top: ['A4', 'F4', 'C5', 'A4'] },
    { bass: ['G2', 'D3', 'G3'], top: ['B4', 'G4', 'D5', 'B4'] }
  ]

  // Pass 1: warm slow chords + melody
  chords.forEach((chord, idx) => {
    const start = idx * 4
    events.push({ beat: start, notes: [chord.bass[0]], durationBeats: 2, hand: 'left', velocity: 0.62 })
    events.push({ beat: start + 1, notes: [chord.bass[1]], durationBeats: 1, hand: 'left', velocity: 0.52 })
    events.push({ beat: start + 2, notes: [chord.bass[2]], durationBeats: 2, hand: 'left', velocity: 0.56 })
    events.push({ beat: start, notes: [chord.top[0]], durationBeats: 4, hand: 'right', velocity: 0.78 })
  })

  // Pass 2: flowing arpeggio variation
  chords.forEach((chord, idx) => {
    const start = 32 + idx * 4
    events.push({ beat: start, notes: [chord.bass[0]], durationBeats: 2, hand: 'left', velocity: 0.62 })
    events.push({ beat: start + 1, notes: [chord.bass[1]], durationBeats: 1, hand: 'left', velocity: 0.54 })
    events.push({ beat: start + 2, notes: [chord.bass[2]], durationBeats: 1, hand: 'left', velocity: 0.56 })
    events.push({ beat: start + 3, notes: [chord.bass[1]], durationBeats: 1, hand: 'left', velocity: 0.5 })

    chord.top.forEach((n, step) => {
      events.push({
        beat: start + step,
        notes: [n],
        durationBeats: 1,
        hand: 'right',
        velocity: step === 0 ? 0.82 : 0.72
      })
    })
  })

  // Final C major resolution
  events.push({ beat: 64, notes: ['C2', 'G2', 'C3'], durationBeats: 4, hand: 'left', velocity: 0.65 })
  events.push({ beat: 64, notes: ['E4', 'G4', 'C5', 'E5'], durationBeats: 4, hand: 'right', velocity: 0.84 })

  return buildSong(
    'demo-canon-c',
    'Canon in C (Arpeggio Etude)',
    'Johann Pachelbel (arr.)',
    96,
    [4, 4],
    events
  )
}

export const DEMO_SONGS: Song[] = [createFurElise(), createOdeToJoy(), createCanonEtude()]
