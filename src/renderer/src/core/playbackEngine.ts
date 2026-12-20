import type { PianoAudioEngine } from './audioEngine'
import { DEFAULT_KEY_RANGE } from './musicTheory'
import type { Hand, KeyRange, LoopRange, PracticeMode, Song, SongNote } from './types'

export const LEAD_IN_SECONDS = 1.6
const CHORD_WINDOW_SECONDS = 0.045

export interface PlaybackSnapshot {
  currentTime: number
  isPlaying: boolean
  isWaitingForInput: boolean
  waitingMidis: number[]
  hitNotes: number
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

  private pendingWaitNotes: SongNote[] = []
  private satisfiedInCurrentChord = new Set<number>()

  public userActiveNotes = new Map<number, number>()

  public onVisualHit?: (midi: number, hand: Hand, velocity: number) => void
  public onMetronomeBeat?: (beatInMeasure: number, beatsPerMeasure: number) => void
  public outputRouter?: PlaybackOutputRouter

  private lastBeatIndex = -999
  private hitNotesCount = 0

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
    this.hitNotesCount = 0
  }

  play(): void {
    this.audio.ensureContext()
    if (this.currentTime >= this.song.duration + 0.5) {
      this.seek(-LEAD_IN_SECONDS)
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
    this.pendingWaitNotes = []
    this.satisfiedInCurrentChord.clear()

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

  handleUserNoteOn(midi: number, velocity = 0.82, sourceDeviceName?: string): void {
    this.userActiveNotes.set(midi, velocity)
    if (this.outputRouter) {
      this.outputRouter.onUserNoteOn(midi, velocity, sourceDeviceName)
    } else {
      this.audio.noteOn(midi, velocity, 'user')
    }

    if (this.pendingWaitNotes.length > 0) {
      let matched = false
      for (const note of this.pendingWaitNotes) {
        if (note.midi === midi && !this.satisfiedInCurrentChord.has(midi)) {
          this.satisfiedInCurrentChord.add(midi)
          this.satisfiedPracticeNoteIds.add(note.id)
          this.hitNotesCount++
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
      }
      return
    }

    if (this.practiceMode !== 'watch') {
      const tolerance = 0.16
      for (const note of this.song.notes) {
        if (
          this.isNotePracticedByUser(note) &&
          !this.satisfiedPracticeNoteIds.has(note.id) &&
          note.midi === midi &&
          Math.abs(note.time - this.currentTime) <= tolerance
        ) {
          this.satisfiedPracticeNoteIds.add(note.id)
          this.hitNotesCount++
          this.onVisualHit?.(midi, note.hand, velocity)
          break
        }
      }
    }
  }

  handleUserNoteOff(midi: number, sourceDeviceName?: string): void {
    this.userActiveNotes.delete(midi)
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

        const unsatisfied = chordNotes.filter((n) => !this.userActiveNotes.has(n.midi))
        if (unsatisfied.length === 0) {
          for (const n of chordNotes) {
            this.satisfiedPracticeNoteIds.add(n.id)
            this.hitNotesCount++
            this.onVisualHit?.(n.midi, n.hand, 0.8)
          }
        } else {
          this.pendingWaitNotes = chordNotes
          this.satisfiedInCurrentChord.clear()
          for (const n of chordNotes) {
            if (this.userActiveNotes.has(n.midi)) {
              this.satisfiedInCurrentChord.add(n.midi)
              this.satisfiedPracticeNoteIds.add(n.id)
              this.hitNotesCount++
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

    if (this.currentTime > this.song.duration + 0.8) {
      this.isPlaying = false
      this.stopAllOutputs()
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
      totalPracticeNotes
    }
  }
}
