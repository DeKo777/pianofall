import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CalibrationModal } from './components/CalibrationModal'
import { MenuModal, type MenuTab } from './components/MenuModal'
import { MetronomePopover } from './components/MetronomePopover'
import { PianoCanvas } from './components/PianoCanvas'
import { ResultsModal } from './components/ResultsModal'
import { StatusFooter } from './components/StatusFooter'
import { TimelineBar } from './components/TimelineBar'
import { TopBar } from './components/TopBar'
import { PianoAudioEngine } from './core/audioEngine'
import { DEMO_SONGS } from './core/demoSongs'
import {
  detectBrowserLocale,
  resolveLocaleFromTag,
  TRANSLATIONS,
  type Locale
} from './core/i18n'
import { WebMidiInputManager, type MidiActivityEvent } from './core/midiInput'
import { parseMidiData } from './core/midiParser'
import {
  DEFAULT_KEY_RANGE,
  FIRST_MIDI,
  getKeyCount,
  KEYBOARD_NOTE_OFFSETS,
  LAST_MIDI,
  midiToNoteName
} from './core/musicTheory'
import { PlaybackEngine, type PlaybackSnapshot } from './core/playbackEngine'
import { PIANO_SOUNDS } from './core/themes'
import type {
  AudioOutputDeviceInfo,
  KeyRange,
  LoopRange,
  MetronomeSound,
  MidiDeviceInfo,
  OutputRole,
  PianoSoundId,
  PianoThemeId,
  PracticeMode,
  PracticeResult,
  Song,
  SoundLoadStatus,
  UiVisibilityConfig,
  UpdateState
} from './core/types'

const STORAGE_KEYS = {
  locale: 'pianofall:locale',
  theme: 'pianofall:theme:v2',
  sound: 'pianofall:sound',
  reverb: 'pianofall:reverb',
  range: 'pianofall:keyRange',
  calibrated: 'pianofall:calibrated',
  internalRole: 'pianofall:internalOutputRole',
  midiRoles: 'pianofall:midiOutputRoles',
  splitChannels: 'pianofall:splitMidiChannels',
  metroVolume: 'pianofall:metroVolume',
  metroSound: 'pianofall:metroSound',
  uiConfig: 'pianofall:uiConfig'
} as const

const DEFAULT_UI_CONFIG: UiVisibilityConfig = {
  showPracticeControls: true,
  showMetronome: true,
  showSoundButton: true,
  showLoopControls: false,
  showSpeedControl: true,
  showNowPlaying: true,
  showStatusFooter: true
}

function loadSavedUiConfig(): UiVisibilityConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.uiConfig)
    if (!raw) return { ...DEFAULT_UI_CONFIG }
    const parsed = JSON.parse(raw) as Partial<UiVisibilityConfig>
    return { ...DEFAULT_UI_CONFIG, ...parsed }
  } catch {
    return { ...DEFAULT_UI_CONFIG }
  }
}

function loadInitialLocale(): Locale {
  const saved = resolveLocaleFromTag(localStorage.getItem(STORAGE_KEYS.locale))
  if (saved) return saved
  return detectBrowserLocale()
}

function loadSavedTheme(): PianoThemeId {
  const val = localStorage.getItem(STORAGE_KEYS.theme)
  if (
    val === 'april_lie' ||
    val === 'neon' ||
    val === 'synthesia' ||
    val === 'grand' ||
    val === 'cyberpunk' ||
    val === 'light'
  ) {
    return val
  }
  return 'april_lie'
}

function loadSavedSound(): PianoSoundId {
  const val = localStorage.getItem(STORAGE_KEYS.sound)
  if (val && val in PIANO_SOUNDS) {
    return val as PianoSoundId
  }
  return 'steinway_grand'
}

function loadSavedRole(raw: string | null, fallback: OutputRole): OutputRole {
  if (raw === 'off' || raw === 'all' || raw === 'song' || raw === 'user') {
    return raw
  }
  return fallback
}

function loadSavedMidiRoles(): Record<string, OutputRole> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.midiRoles)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const result: Record<string, OutputRole> = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'off' || v === 'all' || v === 'song' || v === 'user') {
        result[k] = v
      }
    }
    return result
  } catch {
    return {}
  }
}

function loadSavedKeyRange(): KeyRange {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.range)
    if (!raw) return { ...DEFAULT_KEY_RANGE }
    const parsed = JSON.parse(raw) as KeyRange
    if (
      typeof parsed.minMidi === 'number' &&
      typeof parsed.maxMidi === 'number' &&
      parsed.maxMidi - parsed.minMidi >= 11
    ) {
      return parsed
    }
  } catch {
    // Ignore
  }
  return { ...DEFAULT_KEY_RANGE }
}

function roleAllowsSong(role: OutputRole): boolean {
  return role === 'all' || role === 'song'
}

function roleAllowsUser(role: OutputRole): boolean {
  return role === 'all' || role === 'user'
}

export function App() {
  const audioRef = useRef<PianoAudioEngine | null>(null)
  const engineRef = useRef<PlaybackEngine | null>(null)
  const midiManagerRef = useRef<WebMidiInputManager | null>(null)

  if (!audioRef.current) {
    audioRef.current = new PianoAudioEngine()
  }
  if (!engineRef.current) {
    engineRef.current = new PlaybackEngine(DEMO_SONGS[0], audioRef.current)
  }

  const audio = audioRef.current
  const engine = engineRef.current

  // Language (auto-detects OS locale on first launch; falls back to English)
  const [locale, setLocale] = useState<Locale>(loadInitialLocale)
  const t = TRANSLATIONS[locale]
  const tRef = useRef(t)
  tRef.current = t

  useEffect(() => {
    const hasExplicitChoice = localStorage.getItem(STORAGE_KEYS.locale)
    if (hasExplicitChoice) return
    if (window.electronAPI?.getLocale) {
      void window.electronAPI.getLocale().then((osTag) => {
        const matched = resolveLocaleFromTag(osTag) ?? 'en'
        setLocale(matched)
      })
    }
  }, [])

  useEffect(() => {
    const api = window.electronAPI
    if (!api?.getUpdateState) return
    void api.getUpdateState().then(setUpdateState)
    const unsubscribe = api.onUpdateStatus((next) => {
      setUpdateState(next)
      if (next.status === 'available' && next.latestVersion) {
        setToastMessage(tRef.current.updateAvailable(next.latestVersion))
      }
    })
    return unsubscribe
  }, [])

  const handleChangeLocale = useCallback((next: Locale) => {
    setLocale(next)
    localStorage.setItem(STORAGE_KEYS.locale, next)
  }, [])

  const [songs, setSongs] = useState<Song[]>(DEMO_SONGS)
  const [currentSong, setCurrentSong] = useState<Song>(DEMO_SONGS[0])
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('watch')
  const [waitMode, setWaitMode] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [speed, setSpeed] = useState(1.0)
  const [volume, setVolume] = useState(0.78)
  const [muted, setMuted] = useState(false)
  const [loop, setLoop] = useState<LoopRange>({ start: null, end: null })
  const [baseOctaveMidi, setBaseOctaveMidi] = useState(48)

  // Metronome state (song-synced + standalone practice mode)
  const [metronomeEnabled, setMetronomeEnabled] = useState(false)
  const [metronomePopoverOpen, setMetronomePopoverOpen] = useState(false)
  const [metronomeStandaloneBpm, setMetronomeStandaloneBpm] = useState<number>(DEMO_SONGS[0].bpm)
  const [metronomeStandaloneBeats, setMetronomeStandaloneBeats] = useState<number>(4)
  const [metronomeVolume, setMetronomeVolume] = useState<number>(() => {
    const raw = Number(localStorage.getItem(STORAGE_KEYS.metroVolume))
    return Number.isFinite(raw) && raw >= 0 && raw <= 1 ? raw : 0.78
  })
  const [metronomeSound, setMetronomeSound] = useState<MetronomeSound>(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.metroSound)
    return raw === 'wood' || raw === 'classic' || raw === 'digital' ? raw : 'wood'
  })
  const [metronomeCountIn, setMetronomeCountIn] = useState(true)
  const [metronomeActiveBeat, setMetronomeActiveBeat] = useState<number>(-1)

  // Visual theme, UI visibility & sampled grand piano sound
  const [themeId, setThemeId] = useState<PianoThemeId>(loadSavedTheme)
  const [uiConfig, setUiConfig] = useState<UiVisibilityConfig>(loadSavedUiConfig)
  const [focusMode, setFocusMode] = useState(false)
  const [soundId, setSoundId] = useState<PianoSoundId>(loadSavedSound)
  const [soundLoadStatus, setSoundLoadStatus] = useState<SoundLoadStatus>({
    soundId: loadSavedSound(),
    state: 'idle',
    progress: 0
  })
  const [reverbMix, setReverbMix] = useState<number>(() => {
    const raw = Number(localStorage.getItem(STORAGE_KEYS.reverb))
    return Number.isFinite(raw) && raw >= 0 && raw <= 0.85 ? raw : 0.24
  })

  // Synthesia-style multi-output routing
  const [internalOutputRole, setInternalOutputRole] = useState<OutputRole>(() =>
    loadSavedRole(localStorage.getItem(STORAGE_KEYS.internalRole), 'all')
  )
  const [midiOutputRoles, setMidiOutputRoles] =
    useState<Record<string, OutputRole>>(loadSavedMidiRoles)
  const [splitMidiChannelsByHand, setSplitMidiChannelsByHand] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.splitChannels) === 'true'
  )
  const [audioOutputs, setAudioOutputs] = useState<AudioOutputDeviceInfo[]>([])
  const [selectedAudioOutputId, setSelectedAudioOutputId] = useState<string>('default')

  // Keyboard calibration state
  const [keyRange, setKeyRange] = useState<KeyRange>(loadSavedKeyRange)
  const [isCalibrated, setIsCalibrated] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.calibrated) === 'true'
  )
  const [calibrationOpen, setCalibrationOpen] = useState(false)
  const [calFirstMidi, setCalFirstMidi] = useState<number | null>(null)
  const [calSecondMidi, setCalSecondMidi] = useState<number | null>(null)
  const [calError, setCalError] = useState<string | null>(null)
  const pendingPracticeModeRef = useRef<PracticeMode | null>(null)

  // Main menu modal state
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuTab, setMenuTab] = useState<MenuTab>('songs')

  // MIDI devices
  const [midiInputs, setMidiInputs] = useState<MidiDeviceInfo[]>([])
  const [midiOutputs, setMidiOutputs] = useState<MidiDeviceInfo[]>([])
  const [lastMidiActivity, setLastMidiActivity] = useState<MidiActivityEvent | null>(null)
  const [midiSupported, setMidiSupported] = useState(true)
  const [isRefreshingMidi, setIsRefreshingMidi] = useState(false)
  const [midiRefreshNotice, setMidiRefreshNotice] = useState<string | null>(null)
  const lastCalPressTimeRef = useRef<number>(0)

  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [practiceResult, setPracticeResult] = useState<PracticeResult | null>(null)
  const [pendingSongAction, setPendingSongAction] = useState<(() => void) | null>(null)
  const [snapshot, setSnapshot] = useState<PlaybackSnapshot>(() => engine.getSnapshot())
  const [updateState, setUpdateState] = useState<UpdateState>({
    status: 'idle',
    currentVersion: '0.1.0',
    canAutoInstall: false
  })

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const heldKeysRef = useRef<Map<string, number>>(new Map())

  const isCalibratedRef = useRef(isCalibrated)
  const calibrationOpenRef = useRef(calibrationOpen)
  const calFirstMidiRef = useRef(calFirstMidi)
  const calSecondMidiRef = useRef(calSecondMidi)
  const internalOutputRoleRef = useRef(internalOutputRole)
  const midiOutputRolesRef = useRef(midiOutputRoles)
  const splitMidiChannelsRef = useRef(splitMidiChannelsByHand)

  isCalibratedRef.current = isCalibrated
  calibrationOpenRef.current = calibrationOpen
  calFirstMidiRef.current = calFirstMidi
  calSecondMidiRef.current = calSecondMidi
  internalOutputRoleRef.current = internalOutputRole
  midiOutputRolesRef.current = midiOutputRoles
  splitMidiChannelsRef.current = splitMidiChannelsByHand

  // Bind audio engine callbacks & settings
  useEffect(() => {
    audio.onSoundLoadStatus = setSoundLoadStatus
    audio.setSound(soundId)
    audio.setReverbMix(reverbMix)
    return () => {
      audio.onSoundLoadStatus = undefined
    }
  }, [audio]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    audio.setSound(soundId)
    localStorage.setItem(STORAGE_KEYS.sound, soundId)
  }, [audio, soundId])

  useEffect(() => {
    audio.setReverbMix(reverbMix)
    localStorage.setItem(STORAGE_KEYS.reverb, String(reverbMix))
  }, [audio, reverbMix])

  useEffect(() => {
    audio.setMetronomeSettings(metronomeVolume, metronomeSound)
    localStorage.setItem(STORAGE_KEYS.metroVolume, String(metronomeVolume))
    localStorage.setItem(STORAGE_KEYS.metroSound, metronomeSound)
  }, [audio, metronomeSound, metronomeVolume])

  useEffect(() => {
    engine.metronomeEnabled = metronomeEnabled
    engine.metronomeCountIn = metronomeCountIn
    if (!metronomeEnabled) {
      setMetronomeActiveBeat(-1)
    }
  }, [engine, metronomeCountIn, metronomeEnabled])

  // Receive visual beat pulses and practice completion results
  useEffect(() => {
    engine.onMetronomeBeat = (beatInMeasure) => {
      setMetronomeActiveBeat(beatInMeasure)
    }
    engine.onPracticeComplete = (result) => {
      setPracticeResult(result)
      setSnapshot(engine.getSnapshot())
    }
    return () => {
      engine.onMetronomeBeat = undefined
      engine.onPracticeComplete = undefined
    }
  }, [engine])

  // Standalone metronome ticking when enabled and song is NOT playing
  useEffect(() => {
    if (!metronomeEnabled || snapshot.isPlaying) return

    let beat = 0
    const tick = () => {
      const idx = beat % metronomeStandaloneBeats
      audio.playMetronomeClick(idx === 0)
      setMetronomeActiveBeat(idx)
      beat++
    }

    tick()
    const intervalMs = Math.max(200, Math.round(60000 / metronomeStandaloneBpm))
    const timer = setInterval(tick, intervalMs)
    return () => {
      clearInterval(timer)
    }
  }, [
    audio,
    metronomeEnabled,
    metronomeStandaloneBeats,
    metronomeStandaloneBpm,
    snapshot.isPlaying
  ])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.theme, themeId)
  }, [themeId])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.uiConfig, JSON.stringify(uiConfig))
  }, [uiConfig])

  useEffect(() => {
    engine.setKeyRange(keyRange)
    localStorage.setItem(STORAGE_KEYS.range, JSON.stringify(keyRange))
  }, [engine, keyRange])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.calibrated, String(isCalibrated))
  }, [isCalibrated])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.internalRole, internalOutputRole)
  }, [internalOutputRole])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.midiRoles, JSON.stringify(midiOutputRoles))
  }, [midiOutputRoles])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.splitChannels, String(splitMidiChannelsByHand))
  }, [splitMidiChannelsByHand])

  const refreshAudioOutputs = useCallback(async () => {
    const list = await audio.listAudioOutputDevices()
    setAudioOutputs(list)
  }, [audio])

  useEffect(() => {
    void refreshAudioOutputs()
  }, [refreshAudioOutputs])

  // Wire Synthesia-style multi-output router into PlaybackEngine
  useEffect(() => {
    engine.outputRouter = {
      onSongNote: (midi, vel, durationSeconds, hand) => {
        if (roleAllowsSong(internalOutputRoleRef.current)) {
          audio.noteOn(midi, vel, 'song', durationSeconds)
        }
        const manager = midiManagerRef.current
        if (!manager) return
        const channel = splitMidiChannelsRef.current ? (hand === 'right' ? 0 : 1) : 0
        for (const out of manager.getConnectedOutputs()) {
          const role = midiOutputRolesRef.current[out.name] ?? 'off'
          if (roleAllowsSong(role)) {
            manager.sendTimedNote(out.id, midi, vel, durationSeconds, channel)
          }
        }
      },
      onUserNoteOn: (midi, vel, sourceDeviceName) => {
        if (roleAllowsUser(internalOutputRoleRef.current)) {
          audio.noteOn(midi, vel, 'user')
        }
        const manager = midiManagerRef.current
        if (!manager) return
        for (const out of manager.getConnectedOutputs()) {
          const role = midiOutputRolesRef.current[out.name] ?? 'off'
          if (roleAllowsUser(role) && out.name !== sourceDeviceName) {
            manager.sendNoteOn(out.id, midi, vel, 0)
          }
        }
      },
      onUserNoteOff: (midi, sourceDeviceName) => {
        audio.noteOff(midi, 'user')
        const manager = midiManagerRef.current
        if (!manager) return
        for (const out of manager.getConnectedOutputs()) {
          const role = midiOutputRolesRef.current[out.name] ?? 'off'
          if (roleAllowsUser(role) && out.name !== sourceDeviceName) {
            manager.sendNoteOff(out.id, midi, 0)
          }
        }
      },
      onStopSongOutputs: () => {
        audio.stopSongVoices()
        midiManagerRef.current?.stopAllOutputNotes()
      }
    }

    return () => {
      engine.outputRouter = undefined
    }
  }, [audio, engine])

  const isMac = useMemo(() => {
    if (window.electronAPI?.platform) {
      return window.electronAPI.platform === 'darwin'
    }
    return navigator.platform.toLowerCase().includes('mac')
  }, [])

  const applyCalibrationRange = useCallback(
    (range: KeyRange, autoCloseDelayMs = 0) => {
      setKeyRange(range)
      setIsCalibrated(true)
      engine.setKeyRange(range)
      setCalError(null)
      setToastMessage(
        tRef.current.toastCalibrated(
          getKeyCount(range),
          midiToNoteName(range.minMidi),
          midiToNoteName(range.maxMidi)
        )
      )

      const finish = () => {
        setCalibrationOpen(false)
        if (pendingPracticeModeRef.current) {
          const targetMode = pendingPracticeModeRef.current
          pendingPracticeModeRef.current = null
          setPracticeMode(targetMode)
          engine.setPracticeMode(targetMode)
          setSnapshot(engine.getSnapshot())
        }
      }

      if (autoCloseDelayMs > 0) {
        setTimeout(finish, autoCloseDelayMs)
      } else {
        finish()
      }
    },
    [engine]
  )

  const openCalibrationWizard = useCallback((pendingMode: PracticeMode | null = null) => {
    pendingPracticeModeRef.current = pendingMode
    setMenuOpen(false)
    setMetronomePopoverOpen(false)
    setCalFirstMidi(null)
    setCalSecondMidi(null)
    setCalError(null)
    setCalibrationOpen(true)
  }, [])

  const handleCalibrationKeyPress = useCallback(
    (midi: number) => {
      const now = performance.now()
      if (now - lastCalPressTimeRef.current < 140) return
      lastCalPressTimeRef.current = now

      if (calFirstMidiRef.current === null) {
        setCalFirstMidi(midi)
        setCalSecondMidi(null)
        setCalError(null)
        return
      }

      if (calSecondMidiRef.current === null) {
        const first = calFirstMidiRef.current
        if (Math.abs(midi - first) < 11) {
          setCalError(tRef.current.calTooSmallError)
          return
        }
        const range: KeyRange = {
          minMidi: Math.min(first, midi),
          maxMidi: Math.max(first, midi)
        }
        setCalSecondMidi(midi)
        setCalError(null)
        applyCalibrationRange(range, 850)
      }
    },
    [applyCalibrationRange]
  )

  const handleIncomingUserNoteOn = useCallback(
    (midi: number, velocity: number, sourceDeviceName?: string) => {
      if (calibrationOpenRef.current) {
        if (!sourceDeviceName || roleAllowsUser(internalOutputRoleRef.current)) {
          audio.noteOn(midi, velocity, 'user', 0.35)
        }
        handleCalibrationKeyPress(midi)
        return
      }

      if (!isCalibratedRef.current) {
        openCalibrationWizard(null)
        setToastMessage(tRef.current.toastNeedCalibration)
        return
      }

      engine.handleUserNoteOn(midi, velocity, sourceDeviceName)
    },
    [audio, engine, handleCalibrationKeyPress, openCalibrationWizard]
  )

  const handleIncomingUserNoteOff = useCallback(
    (midi: number, sourceDeviceName?: string) => {
      if (calibrationOpenRef.current || !isCalibratedRef.current) return
      engine.handleUserNoteOff(midi, sourceDeviceName)
    },
    [engine]
  )

  // Initialize Web MIDI hardware listener
  useEffect(() => {
    const midiManager = new WebMidiInputManager({
      onNoteOn: (midi, velocity, deviceName) => {
        handleIncomingUserNoteOn(midi, velocity, deviceName)
      },
      onNoteOff: (midi, deviceName) => {
        handleIncomingUserNoteOff(midi, deviceName)
      },
      onSustain: (active) => {
        audio.setSustain(active)
        for (const out of midiManager.getConnectedOutputs()) {
          const role = midiOutputRolesRef.current[out.name] ?? 'off'
          if (roleAllowsUser(role)) {
            midiManager.sendSustain(out.id, active, 0)
          }
        }
      },
      onAllNotesOff: () => {
        engine.clearUserNotes()
      },
      onActivity: (event) => {
        if (event.type === 'on') {
          setLastMidiActivity(event)
        }
      },
      onDevicesChange: (inputs, outputs) => {
        setMidiInputs(inputs)
        setMidiOutputs(outputs)
      }
    })
    midiManagerRef.current = midiManager
    setMidiSupported(midiManager.isSupported())
    void midiManager.init()

    const handleBlur = () => {
      engine.clearUserNotes()
      heldKeysRef.current.clear()
    }
    window.addEventListener('blur', handleBlur)

    return () => {
      window.removeEventListener('blur', handleBlur)
      midiManager.dispose()
      midiManagerRef.current = null
    }
  }, [audio, engine, handleIncomingUserNoteOff, handleIncomingUserNoteOn])

  const handleRefreshMidi = useCallback(async () => {
    const manager = midiManagerRef.current
    if (!manager) return
    setIsRefreshingMidi(true)
    setMidiRefreshNotice(null)
    try {
      const [{ inputs, outputs }] = await Promise.all([
        manager.refresh(),
        refreshAudioOutputs()
      ])
      if (inputs.length > 0 || outputs.length > 0) {
        const names = Array.from(new Set([...inputs, ...outputs].map((d) => d.name)))
        setMidiRefreshNotice(tRef.current.toastFoundDevices(names.join(', ')))
      } else {
        setMidiRefreshNotice(tRef.current.toastNoDevices)
      }
    } finally {
      setTimeout(() => setIsRefreshingMidi(false), 320)
    }
  }, [refreshAudioOutputs])

  useEffect(() => {
    if (!midiRefreshNotice) return
    const timer = setTimeout(() => setMidiRefreshNotice(null), 3500)
    return () => clearTimeout(timer)
  }, [midiRefreshNotice])

  const loadMidiBuffer = useCallback(
    (data: Uint8Array | ArrayBuffer, fileName: string) => {
      try {
        const parsed = parseMidiData(data, fileName)
        if (parsed.notes.length === 0) {
          setToastMessage(tRef.current.toastNoNotes(fileName))
          return
        }
        setSongs((prev) => [parsed, ...prev])
        setCurrentSong(parsed)
        setMetronomeStandaloneBpm(parsed.bpm)
        engine.setSong(parsed)
        setLoop({ start: null, end: null })
        engine.loop = { start: null, end: null }
        setSnapshot(engine.getSnapshot())
        setMenuOpen(false)
        setToastMessage(tRef.current.toastLoaded(parsed.title))
      } catch (err) {
        console.error(err)
        setToastMessage(tRef.current.toastReadError(fileName))
      }
    },
    [engine]
  )

  const hasActivePracticeProgress = useCallback(() => {
    if (practiceMode === 'watch' || practiceMode === 'freeplay') return false
    const snap = engine.getSnapshot()
    return snap.hitNotes > 0 || snap.mistakeNotes > 0 || snap.missedNotes > 0
  }, [engine, practiceMode])

  const runWithProgressConfirm = useCallback(
    (action: () => void) => {
      if (hasActivePracticeProgress()) {
        engine.pause()
        setSnapshot(engine.getSnapshot())
        setPendingSongAction(() => action)
        return
      }
      action()
    },
    [engine, hasActivePracticeProgress]
  )

  const handleOpenMidi = useCallback(async () => {
    const pickAndLoad = async () => {
      if (window.electronAPI?.openMidiDialog) {
        const file = await window.electronAPI.openMidiDialog()
        if (file) {
          loadMidiBuffer(file.data, file.name)
        }
        return
      }
      fileInputRef.current?.click()
    }
    runWithProgressConfirm(() => {
      void pickAndLoad()
    })
  }, [loadMidiBuffer, runWithProgressConfirm])

  const handleFileInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      const buffer = await file.arrayBuffer()
      loadMidiBuffer(buffer, file.name)
      e.target.value = ''
    },
    [loadMidiBuffer]
  )

  const applySelectSong = useCallback(
    (songId: string, closeMenu = false) => {
      const found = songs.find((s) => s.id === songId)
      if (!found) return
      setCurrentSong(found)
      setMetronomeStandaloneBpm(found.bpm)
      engine.setSong(found)
      setLoop({ start: null, end: null })
      engine.loop = { start: null, end: null }
      setPracticeResult(null)
      setSnapshot(engine.getSnapshot())
      if (closeMenu) setMenuOpen(false)
    },
    [engine, songs]
  )

  const handleSelectSong = useCallback(
    (songId: string, closeMenu = false) => {
      if (songId === currentSong.id) {
        if (closeMenu) setMenuOpen(false)
        return
      }
      runWithProgressConfirm(() => applySelectSong(songId, closeMenu))
    },
    [applySelectSong, currentSong.id, runWithProgressConfirm]
  )

  const handleChangePracticeMode = useCallback(
    (mode: PracticeMode) => {
      if (mode !== 'watch' && !isCalibrated) {
        openCalibrationWizard(mode)
        return
      }
      setPracticeMode(mode)
      engine.setPracticeMode(mode)
      setSnapshot(engine.getSnapshot())
    },
    [engine, isCalibrated, openCalibrationWizard]
  )

  const handleShiftOctave = useCallback((delta: number) => {
    setBaseOctaveMidi((prev) => Math.max(24, Math.min(72, prev + delta)))
  }, [])

  const handleApplyRoutingPreset = useCallback(
    (preset: 'mac_only' | 'piano_speakers' | 'hybrid') => {
      const firstOut = midiOutputs[0]
      if (preset === 'mac_only') {
        setInternalOutputRole('all')
        const cleared: Record<string, OutputRole> = {}
        for (const o of midiOutputs) cleared[o.name] = 'off'
        setMidiOutputRoles(cleared)
        setToastMessage(tRef.current.toastRoutingMac)
      } else if (preset === 'piano_speakers' && firstOut) {
        setInternalOutputRole('off')
        const next: Record<string, OutputRole> = {}
        for (const o of midiOutputs) next[o.name] = 'off'
        next[firstOut.name] = 'song'
        setMidiOutputRoles(next)
        setToastMessage(tRef.current.toastRoutingPiano(firstOut.name))
      } else if (preset === 'hybrid' && firstOut) {
        setInternalOutputRole('all')
        const next: Record<string, OutputRole> = { ...midiOutputRoles }
        next[firstOut.name] = 'song'
        setMidiOutputRoles(next)
        setToastMessage(tRef.current.toastRoutingHybrid(firstOut.name))
      }
    },
    [midiOutputRoles, midiOutputs]
  )

  // Computer keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return
      }

      if (e.code === 'Escape') {
        e.preventDefault()
        if (focusMode) {
          setFocusMode(false)
        } else if (metronomePopoverOpen) {
          setMetronomePopoverOpen(false)
        } else if (calibrationOpenRef.current) {
          setCalibrationOpen(false)
        } else {
          setMenuOpen((v) => !v)
        }
        return
      }

      if (menuOpen && !calibrationOpenRef.current) return

      if (e.code === 'KeyF' && !calibrationOpenRef.current && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        setMetronomePopoverOpen(false)
        setFocusMode((v) => !v)
        return
      }

      if (e.code === 'Space' && !calibrationOpenRef.current && engine.practiceMode !== 'freeplay') {
        e.preventDefault()
        engine.togglePlay()
        setSnapshot(engine.getSnapshot())
        return
      }
      if (e.code === 'ArrowLeft' && !calibrationOpenRef.current) {
        e.preventDefault()
        engine.seek(engine.currentTime - 3)
        setSnapshot(engine.getSnapshot())
        return
      }
      if (e.code === 'ArrowRight' && !calibrationOpenRef.current) {
        e.preventDefault()
        engine.seek(engine.currentTime + 3)
        setSnapshot(engine.getSnapshot())
        return
      }
      if (e.code === 'Backspace' && !calibrationOpenRef.current) {
        e.preventDefault()
        engine.reset()
        setSnapshot(engine.getSnapshot())
        return
      }
      if (e.code === 'BracketLeft') {
        handleShiftOctave(-12)
        return
      }
      if (e.code === 'BracketRight') {
        handleShiftOctave(12)
        return
      }

      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return

      const offset = KEYBOARD_NOTE_OFFSETS[e.code]
      if (offset !== undefined) {
        const midi = baseOctaveMidi + offset
        if (midi >= FIRST_MIDI && midi <= LAST_MIDI) {
          heldKeysRef.current.set(e.code, midi)
          handleIncomingUserNoteOn(midi, 0.8)
        }
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      const midi = heldKeysRef.current.get(e.code)
      if (midi !== undefined) {
        heldKeysRef.current.delete(e.code)
        handleIncomingUserNoteOff(midi)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [
    baseOctaveMidi,
    engine,
    handleIncomingUserNoteOff,
    handleIncomingUserNoteOn,
    handleShiftOctave,
    focusMode,
    menuOpen,
    metronomePopoverOpen
  ])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 3800)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const activeMidiOutCount = useMemo(
    () => midiOutputs.filter((o) => (midiOutputRoles[o.name] ?? 'off') !== 'off').length,
    [midiOutputRoles, midiOutputs]
  )

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    if (!isDraggingFile) setIsDraggingFile(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
    setIsDraggingFile(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDraggingFile(false)
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    const buffer = await file.arrayBuffer()
    const fileName = file.name
    runWithProgressConfirm(() => loadMidiBuffer(buffer, fileName))
  }

  const songBeatsPerMeasure = currentSong.timeSignature[0] || 4
  const displayedMetronomeBeats = snapshot.isPlaying
    ? songBeatsPerMeasure
    : metronomeStandaloneBeats

  return (
    <div
      className="app-shell"
      data-theme={themeId}
      onClick={() => {
        if (metronomePopoverOpen) setMetronomePopoverOpen(false)
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".mid,.midi"
        style={{ display: 'none' }}
        onChange={handleFileInputChange}
      />

      {!focusMode && (
        <TopBar
          isMac={isMac}
          songs={songs}
          currentSongId={currentSong.id}
          practiceMode={practiceMode}
          waitMode={waitMode}
          metronomeEnabled={metronomeEnabled}
          metronomeActiveBeat={metronomeActiveBeat}
          metronomeBeatsPerMeasure={displayedMetronomeBeats}
          isCalibrated={isCalibrated}
          soundId={soundId}
          soundLoadStatus={soundLoadStatus}
          activeMidiOutCount={activeMidiOutCount}
          uiConfig={uiConfig}
          t={t}
          onOpenMenu={(tab = 'songs') => {
            setMetronomePopoverOpen(false)
            setMenuTab(tab)
            setMenuOpen(true)
            if (tab === 'output') {
              audio.preloadActiveSound()
              void refreshAudioOutputs()
            }
          }}
          onSelectSong={handleSelectSong}
          onOpenMidi={handleOpenMidi}
          onChangePracticeMode={handleChangePracticeMode}
          onToggleWaitMode={() => {
            const next = !waitMode
            setWaitMode(next)
            engine.waitMode = next
            if (!next) {
              engine.setPracticeMode(practiceMode)
            }
          }}
          onToggleMetronome={() => {
            setMetronomeEnabled((v) => !v)
          }}
          onToggleMetronomePopover={() => {
            setMetronomePopoverOpen((v) => !v)
          }}
          onEnterFocusMode={() => {
            setMetronomePopoverOpen(false)
            setFocusMode(true)
          }}
        />
      )}

      <MetronomePopover
        isOpen={metronomePopoverOpen && !focusMode}
        enabled={metronomeEnabled}
        isSongPlaying={snapshot.isPlaying}
        songBpm={currentSong.bpm}
        songBeatsPerMeasure={songBeatsPerMeasure}
        standaloneBpm={metronomeStandaloneBpm}
        standaloneBeatsPerMeasure={metronomeStandaloneBeats}
        metronomeVolume={metronomeVolume}
        metronomeSound={metronomeSound}
        countInEnabled={metronomeCountIn}
        activeBeat={metronomeActiveBeat}
        t={t}
        onClose={() => setMetronomePopoverOpen(false)}
        onToggleEnabled={() => setMetronomeEnabled((v) => !v)}
        onChangeStandaloneBpm={setMetronomeStandaloneBpm}
        onChangeStandaloneBeats={setMetronomeStandaloneBeats}
        onChangeVolume={setMetronomeVolume}
        onChangeSound={setMetronomeSound}
        onToggleCountIn={() => setMetronomeCountIn((v) => !v)}
      />

      <PianoCanvas
        engine={engine}
        song={currentSong}
        isPlaying={snapshot.isPlaying}
        isFreePlay={practiceMode === 'freeplay'}
        showLabels={showLabels}
        showNowPlaying={uiConfig.showNowPlaying}
        focusMode={focusMode}
        lookAheadSeconds={3.0}
        themeId={themeId}
        keyRange={keyRange}
        isCalibrated={isCalibrated}
        waitingMidis={snapshot.waitingMidis}
        t={t}
        onSnapshot={setSnapshot}
        onRequestCalibration={() => openCalibrationWizard(null)}
        onTogglePlay={() => {
          engine.togglePlay()
          setSnapshot(engine.getSnapshot())
        }}
        onExitFocusMode={() => setFocusMode(false)}
      />

      {!focusMode && practiceMode !== 'freeplay' && (
        <TimelineBar
          currentTime={snapshot.currentTime}
          duration={currentSong.duration}
          isPlaying={snapshot.isPlaying}
          speed={speed}
          volume={volume}
          muted={muted}
          loop={loop}
          uiConfig={uiConfig}
          t={t}
          onTogglePlay={() => {
            engine.togglePlay()
            setSnapshot(engine.getSnapshot())
          }}
          onRestart={() => {
            engine.reset()
            setSnapshot(engine.getSnapshot())
          }}
          onSeek={(sec) => {
            engine.seek(sec)
            setSnapshot(engine.getSnapshot())
          }}
          onChangeSpeed={(nextSpeed) => {
            setSpeed(nextSpeed)
            engine.speed = nextSpeed
          }}
          onChangeVolume={(nextVol) => {
            setVolume(nextVol)
            setMuted(nextVol === 0)
            audio.setMuted(nextVol === 0)
            audio.setVolume(nextVol)
          }}
          onToggleMute={() => {
            const next = !muted
            setMuted(next)
            audio.setMuted(next)
          }}
          onSetLoopA={() => {
            const start = Math.max(0, engine.currentTime)
            const next: LoopRange = {
              start,
              end: loop.end !== null && loop.end > start ? loop.end : null
            }
            setLoop(next)
            engine.loop = next
          }}
          onSetLoopB={() => {
            const end = Math.max(0.5, engine.currentTime)
            const next: LoopRange = {
              start: loop.start !== null && loop.start < end ? loop.start : 0,
              end
            }
            setLoop(next)
            engine.loop = next
          }}
          onClearLoop={() => {
            const next: LoopRange = { start: null, end: null }
            setLoop(next)
            engine.loop = next
          }}
        />
      )}

      {!focusMode && uiConfig.showStatusFooter && (
        <StatusFooter
          midiDevices={midiInputs}
          midiSupported={midiSupported}
          isRefreshingMidi={isRefreshingMidi}
          midiRefreshNotice={midiRefreshNotice}
          keyRange={keyRange}
          isCalibrated={isCalibrated}
          themeId={themeId}
          baseOctaveMidi={baseOctaveMidi}
          practiceMode={practiceMode}
          hitNotes={snapshot.hitNotes}
          mistakeNotes={snapshot.mistakeNotes}
          accuracy={snapshot.accuracy}
          totalPracticeNotes={snapshot.totalPracticeNotes}
          bpm={currentSong.bpm}
          locale={locale}
          t={t}
          onChangeLocale={handleChangeLocale}
          onRefreshMidi={handleRefreshMidi}
          onOpenCalibration={() => openCalibrationWizard(null)}
          onShiftOctave={handleShiftOctave}
        />
      )}

      <MenuModal
        key={menuOpen ? `menu-${menuTab}` : 'menu-closed'}
        isOpen={menuOpen}
        initialTab={menuTab}
        locale={locale}
        t={t}
        songs={songs}
        currentSongId={currentSong.id}
        themeId={themeId}
        showLabels={showLabels}
        uiConfig={uiConfig}
        soundId={soundId}
        soundLoadStatus={soundLoadStatus}
        reverbMix={reverbMix}
        audioOutputs={audioOutputs}
        selectedAudioOutputId={selectedAudioOutputId}
        internalOutputRole={internalOutputRole}
        midiOutputRoles={midiOutputRoles}
        splitMidiChannelsByHand={splitMidiChannelsByHand}
        keyRange={keyRange}
        isCalibrated={isCalibrated}
        midiInputs={midiInputs}
        midiOutputs={midiOutputs}
        lastMidiActivity={lastMidiActivity}
        isRefreshingMidi={isRefreshingMidi}
        midiRefreshNotice={midiRefreshNotice}
        updateState={updateState}
        onCheckForUpdates={() => {
          void window.electronAPI?.checkForUpdates()
        }}
        onDownloadUpdate={() => {
          void window.electronAPI?.downloadUpdate()
        }}
        onInstallUpdate={() => {
          void window.electronAPI?.installUpdate()
        }}
        onOpenGithubRepo={() => {
          void window.electronAPI?.openExternal('https://github.com/DeKo777/pianofall')
        }}
        onChangeLocale={handleChangeLocale}
        onClose={() => setMenuOpen(false)}
        onSelectSongAndPlay={(songId) => {
          handleSelectSong(songId, true)
        }}
        onOpenMidiFile={handleOpenMidi}
        onSelectTheme={setThemeId}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onToggleUiElement={(key) =>
          setUiConfig((prev) => ({ ...prev, [key]: !prev[key] }))
        }
        onApplyUiPreset={(preset) => {
          if (preset === 'clean') {
            setUiConfig({
              showPracticeControls: false,
              showMetronome: false,
              showSoundButton: false,
              showLoopControls: false,
              showSpeedControl: false,
              showNowPlaying: true,
              showStatusFooter: false
            })
          } else {
            setUiConfig({
              showPracticeControls: true,
              showMetronome: true,
              showSoundButton: true,
              showLoopControls: true,
              showSpeedControl: true,
              showNowPlaying: true,
              showStatusFooter: true
            })
          }
        }}
        onSelectSound={(nextSound) => {
          setSoundId(nextSound)
          audio.setSound(nextSound)
          audio.ensureContext()
        }}
        onChangeReverbMix={setReverbMix}
        onSelectAudioOutput={(devId) => {
          setSelectedAudioOutputId(devId)
          void audio.setAudioOutputDevice(devId)
        }}
        onTestInternalAudio={() => {
          audio.playTestChord()
        }}
        onSetInternalOutputRole={setInternalOutputRole}
        onSetMidiOutputRole={(name, role) => {
          setMidiOutputRoles((prev) => ({ ...prev, [name]: role }))
        }}
        onTestMidiOutput={(outputId) => {
          midiManagerRef.current?.playTestChordOnOutput(outputId)
        }}
        onToggleSplitMidiChannels={() => setSplitMidiChannelsByHand((v) => !v)}
        onApplyRoutingPreset={handleApplyRoutingPreset}
        onRefreshMidi={handleRefreshMidi}
        onStartCalibration={() => openCalibrationWizard(null)}
        onResetCalibration={() => {
          setIsCalibrated(false)
          setKeyRange({ ...DEFAULT_KEY_RANGE })
          setPracticeMode('watch')
          engine.setPracticeMode('watch')
          setToastMessage(t.toastCalibrationReset)
        }}
      />

      <CalibrationModal
        isOpen={calibrationOpen}
        isCalibrated={isCalibrated}
        firstMidi={calFirstMidi}
        secondMidi={calSecondMidi}
        errorMessage={calError}
        midiDevices={midiInputs}
        lastMidiActivity={lastMidiActivity}
        isRefreshingMidi={isRefreshingMidi}
        t={t}
        onRefreshMidi={handleRefreshMidi}
        onResetSteps={() => {
          setCalFirstMidi(null)
          setCalSecondMidi(null)
          setCalError(null)
        }}
        onSelectPreset={(range) => applyCalibrationRange(range, 0)}
        onClose={() => {
          pendingPracticeModeRef.current = null
          setCalibrationOpen(false)
        }}
      />

      <ResultsModal
        result={practiceResult}
        t={t}
        onPlayAgain={() => {
          setPracticeResult(null)
          engine.reset()
          engine.play()
          setSnapshot(engine.getSnapshot())
        }}
        onChooseSong={() => {
          setPracticeResult(null)
          setMenuTab('songs')
          setMenuOpen(true)
        }}
        onClose={() => setPracticeResult(null)}
      />

      {pendingSongAction && (
        <div className="modal-backdrop" onClick={() => setPendingSongAction(null)}>
          <div
            className="modal-card calibration-card"
            style={{ width: 'min(440px, 90vw)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>{t.confirmSwitchTitle}</h2>
                <p className="modal-subtitle" style={{ marginTop: 8 }}>
                  {t.confirmSwitchBody(snapshot.hitNotes, snapshot.mistakeNotes)}
                </p>
              </div>
            </div>
            <div className="modal-footer-row" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn" onClick={() => setPendingSongAction(null)}>
                {t.confirmSwitchCancel}
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  const action = pendingSongAction
                  setPendingSongAction(null)
                  action()
                }}
              >
                {t.confirmSwitchProceed}
              </button>
            </div>
          </div>
        </div>
      )}

      {isDraggingFile && (
        <div className="drop-overlay">
          <h2>{t.dropTitle}</h2>
          <p>{t.dropSubtitle}</p>
        </div>
      )}

      {toastMessage && (
        <div
          className="wait-banner"
          style={{
            top: 'auto',
            bottom: 96,
            borderColor: 'rgba(56, 189, 248, 0.7)',
            color: '#e0f2fe'
          }}
        >
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}
