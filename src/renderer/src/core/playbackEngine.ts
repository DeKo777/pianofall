import type { PianoAudioEngine } from './audioEngine'
import { DEFAULT_KEY_RANGE } from './musicTheory'
import type {
  FreePlayNote,
  Hand,
  KeyRange,
  LoopRange,
  PerformanceGrade,
  PracticeMode,
  PracticeResult,
  Song,
  SongNote
} from './types'

export const LEAD_IN_SECONDS = 1.6
const CHORD_WINDOW_SECONDS = 0.065
const EARLY_HIT_TOLERANCE_SECONDS = 0.24

export interface PlaybackSnapshot {
  currentTime: number
  isPlaying: boolean
  isWaitingForInput: boolean
  waitingMidis: number[]
  hitNotes: number
  mistakeNotes: number
  missedNotes: number
  currentStreak: number
  bestStreak: number
  accuracy: number
  totalPracticeNotes: number
}

export interface PlaybackOutputRouter {
  onSongNote: (midi: number, velocity: number, durationSeconds: number, hand: Hand) => void
  onUserNoteOn: (midi: number, velocity: number, sourceDeviceName?: string) => void
  onUserNoteOff: (midi: number, sourceDeviceName?: string) => void
  onStopSongOutputs: () => void
}

export class PlaybackEngine {
  private song: Song
  private audio: PianoAudioEngine

  public currentTime = -LEAD_IN_SECONDS
  public isPlaying = false
  public speed = 1.0
  public practiceMode: PracticeMode = 'watch'
  public waitMode = true
  public metronomeEnabled = false
  public metronomeCountIn = true
  public loop: LoopRange = { start: null, end: null }
  public keyRange: KeyRange = { ...DEFAULT_KEY_RANGE }

  private triggeredAutoNoteIds = new Set<number>()
  private satisfiedPracticeNoteIds = new Set<number>()
  private missedPracticeNoteIds = new Set<number>()

  private pendingWaitNotes: SongNote[] = []
  private satisfiedInCurrentChord = new Set<number>()

  public userActiveNotes = new Map<number, number>()
  private userNotePressedAt = new Map<number, number>()
  private lastWaitGateAt = 0

  // Brief red flash on wrong key press during practice
  public wrongKeyFlash = new Map<number, number>() // midi -> expiresAtMs

  // Free Play upward-rising note ribbons
  public freePlayNotes: FreePlayNote[] = []
  private activeFreePlayByMidi = new Map<number, FreePlayNote>()
  private nextFreePlayId = 1

  public onVisualHit?: (midi: number, hand: Hand, velocity: number) => void
  public onMetronomeBeat?: (beatInMeasure: number, beatsPerMeasure: number) => void
  public onPracticeComplete?: (result: PracticeResult) => void
  public outputRouter?: PlaybackOutputRouter

  private lastBeatIndex = -999
  private hitNotesCount = 0
  private mistakeNotesCount = 0
  private missedNotesCount = 0
  private currentStreakCount = 0
  private bestStreakCount = 0
  private completionEmitted = false

  constructor(song: Song, audio: PianoAudioEngine) {
    this.song = song
    this.audio = audio
  }

  getSong(): Song {
    return this.song
  }

  setSong(song: Song): void {
    this.song = song
    this.reset()
  }

  setKeyRange(range: KeyRange): void {
    this.keyRange = { ...range }
    this.pendingWaitNotes = []
    this.satisfiedInCurrentChord.clear()
  }

  isMidiInRange(midi: number): boolean {
    return midi >= this.keyRange.minMidi && midi <= this.keyRange.maxMidi
  }

  reset(): void {
    this.isPlaying = false
    this.stopAllOutputs()
    this.seek(-LEAD_IN_SECONDS)
    this.resetStats()
  }

  private resetStats(): void {
    this.hitNotesCount = 0
    this.mistakeNotesCount = 0
    this.missedNotesCount = 0
    this.currentStreakCount = 0
    this.bestStreakCount = 0
    this.missedPracticeNoteIds.clear()
    this.wrongKeyFlash.clear()
    this.completionEmitted = false
  }

  play(): void {
    this.audio.ensureContext()
    if (this.currentTime >= this.song.duration + 0.5) {
      this.seek(-LEAD_IN_SECONDS)
      this.resetStats()
    }
    this.isPlaying = true
  }

  pause(): void {
    this.isPlaying = false
    this.stopAllOutputs()
  }

  togglePlay(): void {
    if (this.isPlaying) {
      this.pause()
    } else {
      this.play()
    }
  }

  seek(time: number): void {
    const clamped = Math.max(-LEAD_IN_SECONDS, Math.min(this.song.duration + 0.5, time))
    this.currentTime = clamped
    this.stopAllOutputs()
    this.triggeredAutoNoteIds.clear()
    this.satisfiedPracticeNoteIds.clear()
    this.missedPracticeNoteIds.clear()
    this.pendingWaitNotes = []
    this.satisfiedInCurrentChord.clear()
    this.completionEmitted = false

    for (const note of this.song.notes) {
      if (note.time < clamped - 0.02) {
        this.triggeredAutoNoteIds.add(note.id)
        this.satisfiedPracticeNoteIds.add(note.id)
      }
    }

    const secPerBeat = 60 / this.song.bpm
    this.lastBeatIndex = Math.floor(clamped / secPerBeat)
  }

  setPracticeMode(mode: PracticeMode): void {
    this.practiceMode = mode
    this.pendingWaitNotes = []
    this.satisfiedInCurrentChord.clear()
    this.resetStats()
    if (mode === 'freeplay') {
      this.pause()
      this.clearFreePlayNotes()
    }
  }

  clearFreePlayNotes(): void {
    this.freePlayNotes = []
    this.activeFreePlayByMidi.clear()
  }

  pruneFreePlayNotes(nowMs: number, maxAgeMs = 8000): void {
    if (this.freePlayNotes.length === 0) return
    let keepFrom = 0
    while (keepFrom < this.freePlayNotes.length) {
      const n = this.freePlayNotes[keepFrom]
      if (n.endedAtMs !== null && nowMs - n.endedAtMs > maxAgeMs) {
        keepFrom++
      } else {
        break
      }
    }
    if (keepFrom > 0) {
      this.freePlayNotes.splice(0, keepFrom)
    }
  }

  isHandPracticed(hand: Hand): boolean {
    if (this.practiceMode === 'both') return true
    if (this.practiceMode === 'right') return hand === 'right'
    if (this.practiceMode === 'left') return hand === 'left'
    return false
  }

  isNotePracticedByUser(note: SongNote): boolean {
    return this.isHandPracticed(note.hand) && this.isMidiInRange(note.midi)
  }

  getWaitingMidis(): Set<number> {
    const set = new Set<number>()
    for (const note of this.pendingWaitNotes) {
      if (!this.satisfiedInCurrentChord.has(note.midi)) {
        set.add(note.midi)
      }
    }
    return set
  }

  getActiveSongNotesAtCurrentTime(): Map<number, Hand> {
    const map = new Map<number, Hand>()
    const t = this.currentTime
    for (const note of this.song.notes) {
      if (note.time > t) break
      if (note.time + note.duration >= t && !this.isNotePracticedByUser(note)) {
        map.set(note.midi, note.hand)
      }
    }
    return map
  }

  clearUserNotes(): void {
    const now = performance.now()
    for (const note of this.activeFreePlayByMidi.values()) {
      if (note.endedAtMs === null) note.endedAtMs = now
    }
    this.activeFreePlayByMidi.clear()
    this.userActiveNotes.clear()
    this.userNotePressedAt.clear()
    this.audio.releaseAllUserVoices()
  }

  handleUserNoteOn(midi: number, velocity = 0.82, sourceDeviceName?: string): void {
    const now = performance.now()
    this.userActiveNotes.set(midi, velocity)
    this.userNotePressedAt.set(midi, now)
    if (this.outputRouter) {
      this.outputRouter.onUserNoteOn(midi, velocity, sourceDeviceName)
    } else {
      this.audio.noteOn(midi, velocity, 'user')
    }

    if (this.practiceMode === 'freeplay') {
      const prev = this.activeFreePlayByMidi.get(midi)
      if (prev && prev.endedAtMs === null) {
        prev.endedAtMs = now
      }
      const hand: Hand = midi >= 60 ? 'right' : 'left'
      const fpNote: FreePlayNote = {
        id: this.nextFreePlayId++,
        midi,
        hand,
        velocity,
        startedAtMs: now,
        endedAtMs: null
      }
      this.freePlayNotes.push(fpNote)
      this.activeFreePlayByMidi.set(midi, fpNote)
      this.onVisualHit?.(midi, hand, velocity)
      return
    }

    if (this.pendingWaitNotes.length > 0) {
      let matched = false
      for (const note of this.pendingWaitNotes) {
        if (note.midi === midi && !this.satisfiedInCurrentChord.has(midi)) {
          this.satisfiedInCurrentChord.add(midi)
          this.satisfiedPracticeNoteIds.add(note.id)
          this.recordHit()
          matched = true
          this.onVisualHit?.(midi, note.hand, velocity)
        }
      }

      if (matched) {
        const allSatisfied = this.pendingWaitNotes.every((n) =>
          this.satisfiedInCurrentChord.has(n.midi)
        )
        if (allSatisfied) {
          this.pendingWaitNotes = []
          this.satisfiedInCurrentChord.clear()
        }
      } else if (!this.pendingWaitNotes.some((n) => n.midi === midi)) {
        // Pressed a key that is NOT part of the awaited chord -> count mistake!
        this.recordMistake(midi, now)
      }
      return
    }

    if (this.practiceMode !== 'watch' && this.isPlaying) {
      let matched = false
      for (const note of this.song.notes) {
        if (
          this.isNotePracticedByUser(note) &&
          !this.satisfiedPracticeNoteIds.has(note.id) &&
          note.midi === midi &&
          Math.abs(note.time - this.currentTime) <= EARLY_HIT_TOLERANCE_SECONDS
        ) {
          this.satisfiedPracticeNoteIds.add(note.id)
          this.recordHit()
          this.onVisualHit?.(midi, note.hand, velocity)
          matched = true
          break
        }
      }
      if (!matched && this.currentTime >= -0.3) {
        this.recordMistake(midi, now)
      }
    }
  }

  handleUserNoteOff(midi: number, sourceDeviceName?: string): void {
    const activeFp = this.activeFreePlayByMidi.get(midi)
    if (activeFp && activeFp.endedAtMs === null) {
      activeFp.endedAtMs = performance.now()
      this.activeFreePlayByMidi.delete(midi)
    }
    this.userActiveNotes.delete(midi)
    this.userNotePressedAt.delete(midi)
    if (this.outputRouter) {
      this.outputRouter.onUserNoteOff(midi, sourceDeviceName)
    } else {
      this.audio.noteOff(midi, 'user')
    }
  }

  update(dtSeconds: number): void {
    if (!this.isPlaying) return

    const safeDt = Math.min(0.05, Math.max(0, dtSeconds))

    if (this.pendingWaitNotes.length > 0) {
      return
    }

    const prevTime = this.currentTime
    const nextTime = prevTime + safeDt * this.speed

    if (this.waitMode && this.practiceMode !== 'watch') {
      const nextGateNote = this.findFirstUnsatisfiedPracticeNote(prevTime, nextTime)
      if (nextGateNote) {
        const chordNotes = this.song.notes.filter(
          (n) =>
            this.isNotePracticedByUser(n) &&
            !this.satisfiedPracticeNoteIds.has(n.id) &&
            n.time >= nextGateNote.time - 0.005 &&
            n.time <= nextGateNote.time + CHORD_WINDOW_SECONDS
        )

        this.currentTime = nextGateNote.time
        this.triggerAutoNotes(prevTime, this.currentTime)

        const nowMs = performance.now()
        // Only treat a currently held key as satisfying the chord if it was pressed freshly (not held from a prior beat)
        const isFreshlyHeld = (midi: number): boolean => {
          const pressedAt = this.userNotePressedAt.get(midi)
          return pressedAt !== undefined && pressedAt > this.lastWaitGateAt && nowMs - pressedAt < 320
        }
        this.lastWaitGateAt = nowMs

        const unsatisfied = chordNotes.filter((n) => !isFreshlyHeld(n.midi))
        if (unsatisfied.length === 0) {
          for (const n of chordNotes) {
            this.satisfiedPracticeNoteIds.add(n.id)
            this.recordHit()
            this.onVisualHit?.(n.midi, n.hand, 0.8)
          }
        } else {
          this.pendingWaitNotes = chordNotes
          this.satisfiedInCurrentChord.clear()
          for (const n of chordNotes) {
            if (isFreshlyHeld(n.midi)) {
              this.satisfiedInCurrentChord.add(n.midi)
              this.satisfiedPracticeNoteIds.add(n.id)
              this.recordHit()
            }
          }
          return
        }
      }
    }

    if (
      this.loop.start !== null &&
      this.loop.end !== null &&
      this.loop.end > this.loop.start + 0.2 &&
      nextTime >= this.loop.end
    ) {
      this.seek(this.loop.start)
      return
    }

    this.currentTime = nextTime
    this.triggerAutoNotes(prevTime, nextTime)

    // Track missed practice notes when Wait Mode is OFF
    if (!this.waitMode && this.practiceMode !== 'watch' && this.practiceMode !== 'freeplay') {
      const missCutoff = nextTime - EARLY_HIT_TOLERANCE_SECONDS
      for (const note of this.song.notes) {
        if (note.time > missCutoff) break
        if (
          this.isNotePracticedByUser(note) &&
          !this.satisfiedPracticeNoteIds.has(note.id) &&
          !this.missedPracticeNoteIds.has(note.id)
        ) {
          this.missedPracticeNoteIds.add(note.id)
          this.missedNotesCount++
          this.currentStreakCount = 0
        }
      }
    }

    if (this.metronomeEnabled && (this.metronomeCountIn || nextTime >= 0)) {
      const secPerBeat = 60 / this.song.bpm
      const beatIndex = Math.floor(nextTime / secPerBeat)
      if (beatIndex > this.lastBeatIndex) {
        this.lastBeatIndex = beatIndex
        const beatsPerMeasure = this.song.timeSignature[0] || 4
        const beatInMeasure = ((beatIndex % beatsPerMeasure) + beatsPerMeasure) % beatsPerMeasure
        this.audio.playMetronomeClick(beatInMeasure === 0)
        this.onMetronomeBeat?.(beatInMeasure, beatsPerMeasure)
      }
    }

    if (this.currentTime > this.song.duration + 0.65) {
      this.isPlaying = false
      this.stopAllOutputs()
      if (
        !this.completionEmitted &&
        this.practiceMode !== 'watch' &&
        this.practiceMode !== 'freeplay'
      ) {
        this.completionEmitted = true
        this.onPracticeComplete?.(this.buildPracticeResult())
      }
    }
  }

  private recordHit(): void {
    this.hitNotesCount++
    this.currentStreakCount++
    if (this.currentStreakCount > this.bestStreakCount) {
      this.bestStreakCount = this.currentStreakCount
    }
  }

  private recordMistake(midi: number, nowMs: number): void {
    this.mistakeNotesCount++
    this.currentStreakCount = 0
    this.wrongKeyFlash.set(midi, nowMs + 320)
  }

  private computeAccuracy(): number {
    const denom = this.hitNotesCount + this.mistakeNotesCount + this.missedNotesCount
    if (denom <= 0) return 100
    return Math.max(0, Math.min(100, Math.round((this.hitNotesCount / denom) * 100)))
  }

  private buildPracticeResult(): PracticeResult {
    const totalPracticeNotes = this.song.notes.filter((n) => this.isNotePracticedByUser(n)).length
    const accuracy = this.computeAccuracy()
    let grade: PerformanceGrade = 'D'
    let stars: 1 | 2 | 3 = 1

    if (accuracy >= 96 && this.mistakeNotesCount <= 1 && this.missedNotesCount === 0) {
      grade = 'S'
      stars = 3
    } else if (accuracy >= 88) {
      grade = 'A'
      stars = 3
    } else if (accuracy >= 75) {
      grade = 'B'
      stars = 2
    } else if (accuracy >= 60) {
      grade = 'C'
      stars = 1
    } else {
      grade = 'D'
      stars = 1
    }

    return {
      songTitle: this.song.title,
      songComposer: this.song.composer,
      practiceMode: this.practiceMode,
      speed: this.speed,
      hitNotes: this.hitNotesCount,
      mistakeNotes: this.mistakeNotesCount,
      missedNotes: this.missedNotesCount,
      totalPracticeNotes,
      bestStreak: this.bestStreakCount,
      accuracy,
      grade,
      stars
    }
  }

  private stopAllOutputs(): void {
    if (this.outputRouter) {
      this.outputRouter.onStopSongOutputs()
    } else {
      this.audio.stopSongVoices()
    }
  }

  private findFirstUnsatisfiedPracticeNote(
    prevTime: number,
    nextTime: number
  ): SongNote | null {
    for (const note of this.song.notes) {
      if (note.time > nextTime) break
      if (
        note.time >= prevTime - 0.01 &&
        this.isNotePracticedByUser(note) &&
        !this.satisfiedPracticeNoteIds.has(note.id)
      ) {
        return note
      }
    }
    return null
  }

  private triggerAutoNotes(fromTime: number, toTime: number): void {
    for (const note of this.song.notes) {
      if (note.time > toTime) break
      if (
        note.time >= fromTime - 0.02 &&
        !this.triggeredAutoNoteIds.has(note.id) &&
        !this.isNotePracticedByUser(note)
      ) {
        this.triggeredAutoNoteIds.add(note.id)
        const scaledDuration = Math.max(0.06, note.duration / this.speed)
        if (this.outputRouter) {
          this.outputRouter.onSongNote(note.midi, note.velocity, scaledDuration, note.hand)
        } else {
          this.audio.noteOn(note.midi, note.velocity, 'song', scaledDuration)
        }
        this.onVisualHit?.(note.midi, note.hand, note.velocity)
      }
    }
  }

  getSnapshot(): PlaybackSnapshot {
    const totalPracticeNotes =
      this.practiceMode === 'watch'
        ? this.song.notes.length
        : this.song.notes.filter((n) => this.isNotePracticedByUser(n)).length

    return {
      currentTime: this.currentTime,
      isPlaying: this.isPlaying,
      isWaitingForInput: this.pendingWaitNotes.length > 0,
      waitingMidis: Array.from(this.getWaitingMidis()),
      hitNotes: this.hitNotesCount,
      mistakeNotes: this.mistakeNotesCount,
      missedNotes: this.missedNotesCount,
      currentStreak: this.currentStreakCount,
      bestStreak: this.bestStreakCount,
      accuracy: this.computeAccuracy(),
      totalPracticeNotes
    }
  }
}
