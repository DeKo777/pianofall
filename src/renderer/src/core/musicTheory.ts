import type { KeyRange, KeyRect } from './types'

export const FIRST_MIDI = 21 // A0
export const LAST_MIDI = 108 // C8
export const TOTAL_KEYS = LAST_MIDI - FIRST_MIDI + 1 // 88
export const DEFAULT_KEY_RANGE: KeyRange = { minMidi: FIRST_MIDI, maxMidi: LAST_MIDI }

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10])

const BLACK_KEY_OFFSETS: Record<number, number> = {
  1: -0.06,
  3: 0.06,
  6: -0.08,
  8: 0.0,
  10: 0.08
}

export function isBlackKey(midi: number): boolean {
  return BLACK_PITCH_CLASSES.has(((midi % 12) + 12) % 12)
}

export function midiToNoteName(midi: number): string {
  const pitchClass = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  return `${NOTE_NAMES[pitchClass]}${octave}`
}

export function noteNameToMidi(name: string): number {
  const match = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(name.trim())
  if (!match) {
    throw new Error(`Invalid note name: ${name}`)
  }
  const letter = match[1].toUpperCase()
  const accidental = match[2]
  const octave = parseInt(match[3], 10)
  const baseMap: Record<string, number> = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11
  }
  let semitone = baseMap[letter]
  if (accidental === '#') semitone += 1
  if (accidental === 'b') semitone -= 1
  return (octave + 1) * 12 + semitone
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export function getKeyCount(range: KeyRange): number {
  return Math.max(1, range.maxMidi - range.minMidi + 1)
}

export function computeKeyLayout(
  canvasWidth: number,
  keyboardHeight: number,
  minMidi = FIRST_MIDI,
  maxMidi = LAST_MIDI
): KeyRect[] {
  const start = Math.max(0, Math.min(minMidi, maxMidi))
  const end = Math.min(127, Math.max(minMidi, maxMidi))

  let whiteKeyCount = 0
  for (let m = start; m <= end; m++) {
    if (!isBlackKey(m)) whiteKeyCount++
  }
  whiteKeyCount = Math.max(1, whiteKeyCount)

  const whiteWidth = canvasWidth / whiteKeyCount
  const blackWidth = whiteWidth * 0.62
  const blackHeight = keyboardHeight * 0.62

  const rects: KeyRect[] = []
  let whiteIndex = 0

  for (let midi = start; midi <= end; midi++) {
    const black = isBlackKey(midi)
    if (!black) {
      rects.push({
        midi,
        isBlack: false,
        x: whiteIndex * whiteWidth,
        width: whiteWidth,
        height: keyboardHeight,
        label: midiToNoteName(midi)
      })
      whiteIndex++
    } else {
      const pitchClass = ((midi % 12) + 12) % 12
      const offset = (BLACK_KEY_OFFSETS[pitchClass] ?? 0) * whiteWidth
      const centerX = whiteIndex * whiteWidth + offset
      const x = Math.max(0, Math.min(canvasWidth - blackWidth, centerX - blackWidth / 2))
      rects.push({
        midi,
        isBlack: true,
        x,
        width: blackWidth,
        height: blackHeight,
        label: midiToNoteName(midi)
      })
    }
  }

  return rects
}

export function hitTestKey(
  rects: KeyRect[],
  x: number,
  y: number,
  keyboardTop: number
): number | null {
  if (y < keyboardTop) return null
  const localY = y - keyboardTop

  for (const key of rects) {
    if (key.isBlack && x >= key.x && x <= key.x + key.width && localY <= key.height) {
      return key.midi
    }
  }

  for (const key of rects) {
    if (!key.isBlack && x >= key.x && x <= key.x + key.width && localY <= key.height) {
      return key.midi
    }
  }

  return null
}

export const KEYBOARD_NOTE_OFFSETS: Record<string, number> = {
  KeyZ: 0,
  KeyS: 1,
  KeyX: 2,
  KeyD: 3,
  KeyC: 4,
  KeyV: 5,
  KeyG: 6,
  KeyB: 7,
  KeyH: 8,
  KeyN: 9,
  KeyJ: 10,
  KeyM: 11,
  KeyQ: 12,
  Digit2: 13,
  KeyW: 14,
  Digit3: 15,
  KeyE: 16,
  KeyR: 17,
  Digit5: 18,
  KeyT: 19,
  Digit6: 20,
  KeyY: 21,
  Digit7: 22,
  KeyU: 23,
  KeyI: 24,
  Digit9: 25,
  KeyO: 26,
  Digit0: 27,
  KeyP: 28
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds)
  const mins = Math.floor(clamped / 60)
  const secs = Math.floor(clamped % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
