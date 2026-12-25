export type Hand = 'left' | 'right'

export type PracticeMode = 'watch' | 'right' | 'left' | 'both' | 'freeplay'

export interface FreePlayNote {
  id: number
  midi: number
  hand: Hand
  velocity: number
  startedAtMs: number
  endedAtMs: number | null
}

export type PerformanceGrade = 'S' | 'A' | 'B' | 'C' | 'D'

export interface PracticeResult {
  songTitle: string
  songComposer: string
  practiceMode: PracticeMode
  speed: number
  hitNotes: number
  mistakeNotes: number
  missedNotes: number
  totalPracticeNotes: number
  bestStreak: number
  accuracy: number
  grade: PerformanceGrade
  stars: 1 | 2 | 3
}

export type PianoThemeId = 'april_lie' | 'neon' | 'synthesia' | 'grand' | 'cyberpunk' | 'light'

export interface UiVisibilityConfig {
  showPracticeControls: boolean
  showMetronome: boolean
  showSoundButton: boolean
  showLoopControls: boolean
  showSpeedControl: boolean
  showNowPlaying: boolean
  showStatusFooter: boolean
}

export type PianoSoundId =
  | 'steinway_grand'
  | 'acoustic_grand'
  | 'bright_grand'
  | 'yamaha_cp80'
  | 'wurlitzer'
  | 'warm_felt'

export type OutputRole = 'off' | 'all' | 'song' | 'user'

export type MetronomeSound = 'wood' | 'classic' | 'digital'

export interface SoundLoadStatus {
  soundId: PianoSoundId
  state: 'idle' | 'loading' | 'ready' | 'fallback'
  progress: number
}

export interface AudioOutputDeviceInfo {
  deviceId: string
  label: string
}

export interface KeyRange {
  minMidi: number
  maxMidi: number
}

export interface SongNote {
  id: number
  midi: number
  time: number
  duration: number
  velocity: number
  hand: Hand
  trackIndex: number
}

export interface Song {
  id: string
  title: string
  composer: string
  bpm: number
  timeSignature: [number, number]
  duration: number
  notes: SongNote[]
  source: 'demo' | 'file'
}

export interface MidiDeviceInfo {
  id: string
  name: string
  manufacturer: string
}

export interface LoopRange {
  start: number | null
  end: number | null
}

export interface KeyRect {
  midi: number
  isBlack: boolean
  x: number
  width: number
  height: number
  label: string
}

export interface UpdateState {
  status:
    | 'idle'
    | 'checking'
    | 'available'
    | 'not-available'
    | 'downloading'
    | 'downloaded'
    | 'error'
  currentVersion: string
  latestVersion?: string
  downloadProgress?: number
  releaseUrl?: string
  releaseNotes?: string
  canAutoInstall: boolean
  errorMessage?: string
}
