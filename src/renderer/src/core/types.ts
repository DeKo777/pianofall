export type Hand = 'left' | 'right'

export type PracticeMode = 'watch' | 'right' | 'left' | 'both'

export type PianoThemeId = 'neon' | 'synthesia' | 'grand' | 'cyberpunk' | 'light'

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
