import { Midi } from '@tonejs/midi'
import { FIRST_MIDI, LAST_MIDI } from './musicTheory'
import type { Hand, Song, SongNote } from './types'

export function parseMidiData(data: Uint8Array | ArrayBuffer, fileName: string): Song {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  const midi = new Midi(bytes)

  const playableTracks = midi.tracks
    .map((track, index) => ({ track, index }))
    .filter(({ track }) => track.notes.length > 0 && !track.instrument.percussion)

  // Decide hand assignment per track
  const trackHands = new Map<number, Hand>()
  if (playableTracks.length === 2) {
    const avg0 = averageMidi(playableTracks[0].track.notes.map((n) => n.midi))
    const avg1 = averageMidi(playableTracks[1].track.notes.map((n) => n.midi))
    if (avg0 >= avg1) {
      trackHands.set(playableTracks[0].index, 'right')
      trackHands.set(playableTracks[1].index, 'left')
    } else {
      trackHands.set(playableTracks[0].index, 'left')
      trackHands.set(playableTracks[1].index, 'right')
    }
  } else if (playableTracks.length > 2) {
    for (const { track, index } of playableTracks) {
      const avg = averageMidi(track.notes.map((n) => n.midi))
      trackHands.set(index, avg >= 60 ? 'right' : 'left')
    }
  }

  const notes: SongNote[] = []
  let nextId = 1

  for (const { track, index } of playableTracks) {
    const fixedHand = trackHands.get(index)
    for (const n of track.notes) {
      if (n.midi < FIRST_MIDI || n.midi > LAST_MIDI) continue
      const hand: Hand = fixedHand ?? (n.midi >= 60 ? 'right' : 'left')
      notes.push({
        id: nextId++,
        midi: n.midi,
        time: n.time,
        duration: Math.max(0.05, n.duration),
        velocity: Math.min(1, Math.max(0.15, n.velocity || 0.75)),
        hand,
        trackIndex: index
      })
    }
  }

  notes.sort((a, b) => a.time - b.time || a.midi - b.midi)

  const bpm = Math.round(midi.header.tempos[0]?.bpm ?? 120)
  const sig = midi.header.timeSignatures[0]?.timeSignature
  const timeSignature: [number, number] =
    sig && sig.length >= 2 ? [sig[0], sig[1]] : [4, 4]
  const duration = notes.reduce((max, n) => Math.max(max, n.time + n.duration), 0)

  const cleanTitle =
    midi.name?.trim() ||
    fileName.replace(/\.(mid|midi)$/i, '').replace(/[_-]+/g, ' ').trim() ||
    'Untitled MIDI'

  return {
    id: `file-${Date.now()}`,
    title: cleanTitle,
    composer: 'Imported MIDI',
    bpm,
    timeSignature,
    duration,
    notes,
    source: 'file'
  }
}

function averageMidi(values: number[]): number {
  if (values.length === 0) return 60
  return values.reduce((sum, v) => sum + v, 0) / values.length
}
