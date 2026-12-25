import type { PianoSoundId, PianoThemeId } from './types'

export type Locale = 'en' | 'ru' | 'tt'

export const SUPPORTED_LOCALES: Array<{ code: Locale; label: string; short: string }> = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'tt', label: 'Татарча', short: 'TT' }
]

export function resolveLocaleFromTag(tag?: string | null): Locale | null {
  if (!tag) return null
  const norm = tag.toLowerCase().trim()
  if (norm.startsWith('ru')) return 'ru'
  if (norm.startsWith('tt') || norm.startsWith('tat')) return 'tt'
  if (norm.startsWith('en')) return 'en'
  return null
}

export function detectBrowserLocale(): Locale {
  if (typeof navigator !== 'undefined') {
    const candidates = navigator.languages?.length
      ? navigator.languages
      : [navigator.language]
    for (const lang of candidates) {
      const matched = resolveLocaleFromTag(lang)
      if (matched) return matched
    }
  }
  return 'en'
}

export interface TranslationStrings {
  // TopBar
  menu: string
  openMidi: string
  openMidiTitle: string
  selectSongTitle: string
  watch: string
  rightHand: string
  leftHand: string
  bothHands: string
  freePlay: string
  freePlayTitle: string
  freePlayBanner: string
  freePlayHint: string
  waitNote: string
  waitNoteTitle: string
  soundOutput: string
  outputMidiCount: (count: number) => string
  pianoLoading: (pct: number) => string
  pianoStyleTitle: string
  metronome: string
  metronomeTitle: string
  noteLabelsTitle: string
  practiceTooltipLocked: string
  practiceTooltipReady: string

  // Stage banners
  nowPlaying: string
  calibrationPrompt: string
  calibrateNow: string
  pressKeys: string
  dropTitle: string
  dropSubtitle: string

  // Timeline
  play: string
  pause: string
  playPauseTitle: string
  restartTitle: string
  seekTitle: string
  loopTitle: string
  clearLoopTitle: string
  tempo: string
  tempoTitle: string
  muteTitle: string
  unmuteTitle: string

  // Metronome popover
  metronomeHeader: string
  metronomeOn: string
  metronomeOff: string
  metronomeFollowSong: string
  metronomeStandaloneHint: string
  metronomeBpm: string
  metronomeTimeSig: string
  metronomeVolume: string
  metronomeSound: string
  metronomeWood: string
  metronomeClassic: string
  metronomeDigital: string
  metronomeTap: string
  metronomeCountIn: string

  // Footer
  midiNotConnected: string
  webMidiUnavailable: string
  refresh: string
  refreshMidiTitle: string
  keysShort: (count: number, min: string, max: string) => string
  keyCalibration: string
  keyCalibrationTitle: string
  octaveDownTitle: string
  octaveUpTitle: string
  notesScore: (hit: number, total: number) => string
  mistakesShort: (mistakes: number) => string
  legendRight: string
  legendLeft: string

  // Menu
  mainMenu: string
  tabSongs: string
  tabOutput: string
  tabStyles: string
  tabMidi: string
  tabControls: string
  languageLabel: string
  headerSongs: string
  headerOutput: string
  headerStyles: string
  headerMidi: string
  headerControls: string
  closeMenuTitle: string
  notCalibrated: string
  midiOutActive: (count: number) => string
  songsHint: string
  openMidiFileBtn: string
  notesUnit: string
  openBtn: string
  selectBtn: string

  // Output tab
  outputTitle: string
  outputHint: string
  refreshDevicesTitle: string
  quickPresets: string
  presetMacOnly: string
  presetPianoSpeakers: (name?: string) => string
  presetHybrid: string
  noMidi: string
  internalPianoName: string
  internalPianoSub: string
  externalMidiSub: string
  roleOff: string
  roleSong: string
  roleUser: string
  roleAll: string
  testBtn: string
  testInternalTitle: string
  testMidiTitle: (name: string) => string
  noMidiOutputsHint: string
  splitChannelsTitle: string
  splitChannelsHint: string
  grandSoundsTitle: string
  grandSoundsHint: string
  loadingPct: (pct: number) => string
  offlineMode: string
  listenChord: string
  hallReverb: string
  audioOutputLabel: string
  defaultAudioOutput: string

  // Styles tab
  visualStyleTitle: string

  // MIDI tab
  midiInputTitle: string
  midiInputHint: string
  refreshMidiBtn: string
  noMidiInputs: string
  calibrationSectionTitle: string
  calibrationDoneDesc: (count: number, min: string, max: string) => string
  calibrationPendingDesc: string
  recalibrateBtn: string
  calibrateBtn: string
  resetBtn: string

  // Controls tab
  shortcutsTitle: string
  shortcutSpace: string
  shortcutArrows: string
  shortcutBackspace: string
  shortcutEsc: string
  shortcutMacKeys: string
  shortcutOctave: string
  rolandGuideTitle: string
  rolandGuideUsb: string
  rolandGuideBle: string
  rolandGuideDaw: string

  // Updates
  updatesTitle: string
  currentVersionLabel: (v: string) => string
  checkUpdatesBtn: string
  checkingUpdates: string
  updateUpToDate: string
  updateAvailable: (v: string) => string
  updateDownloadBtn: string
  updateDownloading: (pct: number) => string
  updateDownloaded: (v: string) => string
  updateRestartInstallBtn: string
  updateError: (msg: string) => string
  openGithubRepo: string

  // UI Declutter & Focus Mode
  focusModeTitle: string
  exitFocusMode: string
  uiVisibilityTitle: string
  uiVisibilityHint: string
  uiPresetClean: string
  uiPresetFull: string
  togglePracticeControls: string
  toggleMetronomeBar: string
  toggleSoundBar: string
  toggleLoopControls: string
  toggleSpeedControl: string
  toggleNowPlaying: string
  toggleStatusFooter: string
  shortcutFocus: string

  // Results modal
  resultsTitle: string
  resultsSubtitleS: string
  resultsSubtitleA: string
  resultsSubtitleB: string
  resultsSubtitleC: string
  resultsSubtitleD: string
  resultsAccuracy: string
  resultsHits: string
  resultsMistakes: string
  resultsMissed: string
  resultsBestStreak: string
  resultsPlayAgain: string
  resultsChooseSong: string
  resultsClose: string

  // Confirm switch song during practice
  confirmSwitchTitle: string
  confirmSwitchBody: (hits: number, mistakes: number) => string
  confirmSwitchCancel: string
  confirmSwitchProceed: string

  // Calibration modal
  calTitle: string
  calSubtitle: string
  calConnected: string
  calNotFound: string
  calStep1Title: string
  calStep1Wait: string
  calStep2Title: string
  calStep2Wait: string
  calStep2Pending: string
  calCaptured: (note: string, midi: number) => string
  calTooSmallError: string
  calSuccess: (count: number, min: string, max: string) => string
  calPresetsLabel: string
  calPresetLabel: (keys: number, range: string) => string
  calRestartBtn: string
  calDoneBtn: string
  calWatchOnlyBtn: string

  // Toasts & notices
  toastCalibrated: (count: number, min: string, max: string) => string
  toastNeedCalibration: string
  toastCalibrationReset: string
  toastLoaded: (title: string) => string
  toastNoNotes: (file: string) => string
  toastReadError: (file: string) => string
  toastFoundDevices: (names: string) => string
  toastNoDevices: string
  toastRoutingMac: string
  toastRoutingPiano: (name: string) => string
  toastRoutingHybrid: (name: string) => string

  // Theme & Sound names
  themes: Record<PianoThemeId, { name: string; description: string }>
  sounds: Record<PianoSoundId, { name: string; badge: string; description: string }>
}

const EN: TranslationStrings = {
  menu: 'Menu',
  openMidi: 'MIDI',
  openMidiTitle: 'Open .mid file',
  selectSongTitle: 'Select song',
  watch: 'Watch',
  rightHand: 'Right',
  leftHand: 'Left',
  bothHands: 'Both',
  freePlay: 'Free Play',
  freePlayTitle: 'Free Play mode — pressed keys rise upward like Synthesia',
  freePlayBanner: 'Free Play',
  freePlayHint: 'Play freely on your MIDI piano, computer keyboard, or mouse',
  waitNote: 'Wait Note',
  waitNoteTitle: 'Wait for the right note before advancing (Wait Mode)',
  soundOutput: 'Sound / Output',
  outputMidiCount: (c) => `Output (${c} MIDI)`,
  pianoLoading: (p) => `Piano ${p}%`,
  pianoStyleTitle: 'Choose piano visual style',
  metronome: 'Metronome',
  metronomeTitle: 'Metronome settings and beat indicator',
  noteLabelsTitle: 'Show note labels on keys and falling notes',
  practiceTooltipLocked: 'Calibrate your first and last key first to unlock self-play',
  practiceTooltipReady: 'Hand practice mode',

  nowPlaying: 'Now playing',
  calibrationPrompt: 'Calibrate your piano (press lowest and highest key) to play yourself',
  calibrateNow: 'Calibrate',
  pressKeys: 'Press',
  dropTitle: 'Drop your .mid file',
  dropSubtitle: 'The song will load and split into right and left hands automatically',

  play: 'Play',
  pause: 'Pause',
  playPauseTitle: 'Play / Pause (Space)',
  restartTitle: 'Restart (Backspace)',
  seekTitle: 'Seek timeline',
  loopTitle: 'A–B Loop section',
  clearLoopTitle: 'Clear A–B loop',
  tempo: 'Speed',
  tempoTitle: 'Playback speed',
  muteTitle: 'Mute audio',
  unmuteTitle: 'Unmute audio',

  metronomeHeader: 'Metronome',
  metronomeOn: 'On',
  metronomeOff: 'Off',
  metronomeFollowSong: 'Syncs with song BPM during playback',
  metronomeStandaloneHint: 'Ticks on its own when paused for free practice',
  metronomeBpm: 'BPM',
  metronomeTimeSig: 'Time signature',
  metronomeVolume: 'Volume',
  metronomeSound: 'Click sound',
  metronomeWood: 'Woodblock',
  metronomeClassic: 'Classic',
  metronomeDigital: 'Digital',
  metronomeTap: 'Tap Tempo',
  metronomeCountIn: 'Count-in during lead-in',

  midiNotConnected: 'MIDI not connected',
  webMidiUnavailable: 'Web MIDI unavailable',
  refresh: 'Refresh',
  refreshMidiTitle: 'Refresh MIDI devices',
  keysShort: (c, min, max) => `${c} keys (${min}–${max})`,
  keyCalibration: 'Calibrate keys',
  keyCalibrationTitle: 'Calibrate lowest and highest piano keys',
  octaveDownTitle: 'Octave down ([)',
  octaveUpTitle: 'Octave up (])',
  notesScore: (hit, total) => `Hits: ${hit}/${total}`,
  mistakesShort: (m) => `Err: ${m}`,
  legendRight: 'Right',
  legendLeft: 'Left',

  mainMenu: 'Main Menu',
  tabSongs: 'Songs',
  tabOutput: 'Sound & Output',
  tabStyles: 'Piano Style',
  tabMidi: 'MIDI & Calibration',
  tabControls: 'Controls',
  languageLabel: 'Language',
  headerSongs: 'Song Library',
  headerOutput: 'Grand Pianos & Output Routing',
  headerStyles: 'Piano Visual Styles',
  headerMidi: 'MIDI Input & Key Calibration',
  headerControls: 'Controls & Roland FP-10 Setup',
  closeMenuTitle: 'Close menu (Esc)',
  notCalibrated: 'Not calibrated',
  midiOutActive: (c) => `MIDI Out: ${c} active`,
  songsHint: 'Choose a built-in piece or load any .mid / .midi file from your computer.',
  openMidiFileBtn: 'Open .mid file',
  notesUnit: 'notes',
  openBtn: 'Open',
  selectBtn: 'Select',

  outputTitle: 'Playback & Practice Output Routing',
  outputHint:
    'Enable any output or multiple outputs at once: built-in grand piano, Roland FP-10, IAC Driver (Logic / GarageBand / Pianoteq), or any MIDI port.',
  refreshDevicesTitle: 'Refresh MIDI and audio devices',
  quickPresets: 'Quick presets:',
  presetMacOnly: 'Built-in Grand Piano only',
  presetPianoSpeakers: (n) => `Send song to piano (${n ?? 'no MIDI'})`,
  presetHybrid: 'Both outputs together',
  noMidi: 'no MIDI',
  internalPianoName: 'Chelsea Built-in Grand',
  internalPianoSub: 'Internal sampled piano engine + concert hall reverb',
  externalMidiSub: 'External MIDI piano, synth, or virtual port (IAC / DAW)',
  roleOff: 'Off',
  roleSong: 'Song only',
  roleUser: 'My playing',
  roleAll: 'All',
  testBtn: 'Test',
  testInternalTitle: 'Play a test chord',
  testMidiTitle: (n) => `Send test chord to ${n}`,
  noMidiOutputsHint:
    'No external MIDI outputs found. Connect your Roland FP-10 or enable IAC Driver in macOS Audio MIDI Setup to route MIDI to GarageBand, Logic Pro, Pianoteq, or Ableton.',
  splitChannelsTitle: 'Split MIDI channels by hand (Right → Ch. 1, Left → Ch. 2)',
  splitChannelsHint: 'Useful when routing to DAWs (Logic / Ableton / Pianoteq) or multi-timbral synths.',
  grandSoundsTitle: 'Built-in Grand Piano Sounds',
  grandSoundsHint: 'Real multi-velocity samples are cached locally after the first download.',
  loadingPct: (p) => `Loading ${p}%`,
  offlineMode: 'Offline fallback',
  listenChord: 'Audition chord',
  hallReverb: 'Hall Reverb:',
  audioOutputLabel: 'Audio Output:',
  defaultAudioOutput: 'System Default Output',

  visualStyleTitle: 'Choose Piano Visual Theme',

  midiInputTitle: 'Connected MIDI Inputs',
  midiInputHint: 'Just connected your piano over USB or Bluetooth MIDI? Click "Refresh MIDI".',
  refreshMidiBtn: 'Refresh MIDI',
  noMidiInputs: 'No MIDI input devices detected',
  calibrationSectionTitle: 'Keyboard Key-Count Calibration',
  calibrationDoneDesc: (c, min, max) =>
    `Calibrated: ${c} keys (${min} – ${max}). Self-play practice is unlocked.`,
  calibrationPendingDesc:
    'Not calibrated yet. Press the lowest and highest key on your piano to unlock self-play.',
  recalibrateBtn: 'Recalibrate',
  calibrateBtn: 'Calibrate',
  resetBtn: 'Reset',

  shortcutsTitle: 'Keyboard Shortcuts',
  shortcutSpace: 'Play / Pause',
  shortcutArrows: 'Seek ±3 seconds',
  shortcutBackspace: 'Return to start',
  shortcutEsc: 'Open / close menu',
  shortcutMacKeys: 'Play notes on computer keyboard',
  shortcutOctave: 'Shift computer keyboard octave',
  rolandGuideTitle: 'Roland FP-10 & macOS DAW Routing Guide',
  rolandGuideUsb: 'USB: Connect USB-B → USB-C to the USB COMPUTER port (no drivers needed).',
  rolandGuideBle:
    'Bluetooth MIDI: Open macOS Audio MIDI Setup → Window → Show MIDI Studio → Bluetooth icon → Connect FP-10 → click "Refresh MIDI".',
  rolandGuideDaw:
    'Route to GarageBand / Logic / Pianoteq / Ableton: In MIDI Studio double-click IAC Driver → check "Device is online" → refresh in Sound & Output.',

  updatesTitle: 'App Updates (GitHub Releases)',
  currentVersionLabel: (v) => `Current version: v${v}`,
  checkUpdatesBtn: 'Check for updates',
  checkingUpdates: 'Checking GitHub Releases...',
  updateUpToDate: 'You are on the latest version.',
  updateAvailable: (v) => `New version available: v${v}`,
  updateDownloadBtn: 'Download update',
  updateDownloading: (p) => `Downloading update... ${p}%`,
  updateDownloaded: (v) => `Version v${v} downloaded and ready to install.`,
  updateRestartInstallBtn: 'Restart & Install',
  updateError: (m) => `Update check failed: ${m}`,
  openGithubRepo: 'GitHub Repository',

  focusModeTitle: 'Focus Mode — hide all toolbars (F)',
  exitFocusMode: 'Show panels',
  uiVisibilityTitle: 'Visible Interface Elements',
  uiVisibilityHint: 'Hide controls you do not need right now to keep the screen clean.',
  uiPresetClean: 'Minimal',
  uiPresetFull: 'Show all',
  togglePracticeControls: 'Hand selector & Wait Note on top bar',
  toggleMetronomeBar: 'Metronome button on top bar',
  toggleSoundBar: 'Sound / Output button on top bar',
  toggleLoopControls: 'A–B loop buttons on transport bar',
  toggleSpeedControl: 'Speed slider on transport bar',
  toggleNowPlaying: '"Now playing..." badge on stage',
  toggleStatusFooter: 'Bottom status bar (MIDI, keys, language)',
  shortcutFocus: 'Toggle Focus Mode (hide panels)',

  resultsTitle: 'Performance Summary',
  resultsSubtitleS: 'Flawless performance! Pure musical magic.',
  resultsSubtitleA: 'Wonderful playing! Just a few tiny slips.',
  resultsSubtitleB: 'Great progress! Try slowing the tempo slightly to polish tricky bars.',
  resultsSubtitleC: 'Good practice run! Keep going — you are getting closer.',
  resultsSubtitleD: 'Warm-up complete! Try Wait Mode or 75% speed for this piece.',
  resultsAccuracy: 'Accuracy',
  resultsHits: 'Correct notes',
  resultsMistakes: 'Wrong keys',
  resultsMissed: 'Missed notes',
  resultsBestStreak: 'Best streak',
  resultsPlayAgain: 'Play again',
  resultsChooseSong: 'Choose song',
  resultsClose: 'Close',

  confirmSwitchTitle: 'Switch song?',
  confirmSwitchBody: (hits, mistakes) =>
    `You have already started practicing (correct: ${hits}, mistakes: ${mistakes}). Switching songs will reset your current progress. Continue?`,
  confirmSwitchCancel: 'Keep practicing',
  confirmSwitchProceed: 'Switch & reset',

  calTitle: 'Piano Range Calibration',
  calSubtitle:
    'Press the lowest and highest key on your piano so Chelsea adapts to your exact key count and unlocks self-play.',
  calConnected: 'Connected:',
  calNotFound:
    'No MIDI piano detected — connect it and click "Refresh MIDI" (or use your computer keyboard)',
  calStep1Title: 'Lowest (leftmost) key',
  calStep1Wait: 'Press the leftmost key on your piano...',
  calStep2Title: 'Highest (rightmost) key',
  calStep2Wait: 'Now press the rightmost key on your piano...',
  calStep2Pending: 'Waiting for step 1',
  calCaptured: (note, midi) => `Captured: ${note} (MIDI ${midi})`,
  calTooSmallError:
    'Range is too narrow — press the leftmost and rightmost key (at least 1 octave apart).',
  calSuccess: (c, min, max) => `Done! Detected ${c} keys (${min} – ${max})`,
  calPresetsLabel: 'Or pick a standard keyboard size manually:',
  calPresetLabel: (k, r) => `${k} keys (${r})`,
  calRestartBtn: 'Start over',
  calDoneBtn: 'Done — Start playing',
  calWatchOnlyBtn: 'Watch only for now',

  toastCalibrated: (c, min, max) => `Piano calibrated: ${c} keys (${min} – ${max})`,
  toastNeedCalibration:
    'Calibrate your keyboard first: press the lowest and highest key on your piano.',
  toastCalibrationReset: 'Calibration reset — press lowest and highest key again',
  toastLoaded: (t) => `Loaded: ${t}`,
  toastNoNotes: (f) => `No piano notes found in "${f}".`,
  toastReadError: (f) => `Failed to parse MIDI file "${f}".`,
  toastFoundDevices: (n) => `Found: ${n}`,
  toastNoDevices: 'No MIDI devices found',
  toastRoutingMac: 'Output: Chelsea built-in grand piano only',
  toastRoutingPiano: (n) => `Song output routed to ${n} (no double sound)`,
  toastRoutingHybrid: (n) => `Output: Built-in grand + ${n}`,

  themes: {
    april_lie: {
      name: 'Your Lie in April',
      description: 'Spring sakura petals, clear April sky, and warm sunlight'
    },
    neon: {
      name: 'Night Studio',
      description: 'Deep dark stage with crisp cyan and emerald notes'
    },
    synthesia: {
      name: 'Synthesia Classic',
      description: 'Familiar green and blue contrast on graphite'
    },
    grand: {
      name: 'Concert Grand Wood',
      description: 'Warm mahogany, golden notes, and ivory keys'
    },
    cyberpunk: {
      name: 'Neon Synthwave',
      description: 'Vibrant magenta and electric cyan glow'
    },
    light: {
      name: 'Daylight Studio',
      description: 'Clean minimal light theme for daytime practice'
    }
  },
  sounds: {
    steinway_grand: {
      name: 'Steinway Concert Grand',
      badge: 'Real Samples',
      description: 'Multi-velocity concert grand piano with deep bass and rich overtones'
    },
    acoustic_grand: {
      name: 'Classic Acoustic Grand',
      badge: 'Real Samples',
      description: 'Warm salon grand piano (MusyngKite) for classical pieces and etudes'
    },
    bright_grand: {
      name: 'Stage Bright Grand',
      badge: 'Real Samples',
      description: 'Crisp bright concert grand with clear attack for fast passages'
    },
    yamaha_cp80: {
      name: 'Yamaha CP-80 Electric Grand',
      badge: 'Real Samples',
      description: 'Iconic stringed electric grand piano with shimmering highs'
    },
    wurlitzer: {
      name: 'Wurlitzer EP200',
      badge: 'Real Samples',
      description: 'Warm vintage electric piano for jazz, soul, and relaxed sessions'
    },
    warm_felt: {
      name: 'Chamber Felt Piano',
      badge: '100% Offline',
      description: 'Soft intimate felt piano with hall reverb — instant offline sound'
    }
  }
}

const RU: TranslationStrings = {
  menu: 'Меню',
  openMidi: 'MIDI',
  openMidiTitle: 'Открыть .mid файл',
  selectSongTitle: 'Выбрать композицию',
  watch: 'Прослушать',
  rightHand: 'Правая',
  leftHand: 'Левая',
  bothHands: 'Обе',
  freePlay: 'Свободно',
  freePlayTitle: 'Режим свободной игры — нажатые ноты улетают вверх как в Synthesia',
  freePlayBanner: 'Свободная игра',
  freePlayHint: 'Играйте свободно на MIDI-пианино, клавиатуре Mac или мышкой',
  waitNote: 'Ждать ноту',
  waitNoteTitle: 'Ждать нажатия правильной ноты (Wait Mode)',
  soundOutput: 'Звук / Вывод',
  outputMidiCount: (c) => `Вывод (${c} MIDI)`,
  pianoLoading: (p) => `Рояль ${p}%`,
  pianoStyleTitle: 'Выбрать стиль пианино',
  metronome: 'Метроном',
  metronomeTitle: 'Настройки метронома и индикатор долей',
  noteLabelsTitle: 'Подписи нот на клавишах и блоках',
  practiceTooltipLocked: 'Для самостоятельной игры сначала откалибруйте 1-ю и последнюю клавишу',
  practiceTooltipReady: 'Режим тренировки рук',

  nowPlaying: 'Сейчас играет',
  calibrationPrompt: 'Чтобы играть самому, откалибруйте пианино (нажмите первую и последнюю клавишу)',
  calibrateNow: 'Откалибровать',
  pressKeys: 'Нажмите',
  dropTitle: 'Отпустите .mid файл',
  dropSubtitle: 'Композиция сразу загрузится и разделится на правую и левую руки',

  play: 'Играть',
  pause: 'Пауза',
  playPauseTitle: 'Старт / Пауза (Space)',
  restartTitle: 'Сначала (Backspace)',
  seekTitle: 'Перемотка',
  loopTitle: 'Зацикливание фрагмента A–B',
  clearLoopTitle: 'Сбросить луп A–B',
  tempo: 'Темп',
  tempoTitle: 'Скорость воспроизведения',
  muteTitle: 'Выключить звук',
  unmuteTitle: 'Включить звук',

  metronomeHeader: 'Метроном',
  metronomeOn: 'Вкл',
  metronomeOff: 'Выкл',
  metronomeFollowSong: 'Во время песни синхронизируется с её BPM и размером',
  metronomeStandaloneHint: 'Работает и на паузе — удобно заниматься гаммами',
  metronomeBpm: 'BPM',
  metronomeTimeSig: 'Размер такта',
  metronomeVolume: 'Громкость',
  metronomeSound: 'Звук клика',
  metronomeWood: 'Дерево',
  metronomeClassic: 'Классика',
  metronomeDigital: 'Электро',
  metronomeTap: 'Настучать темп',
  metronomeCountIn: 'Отсчёт перед стартом песни',

  midiNotConnected: 'MIDI не подключён',
  webMidiUnavailable: 'Web MIDI недоступен',
  refresh: 'Обновить',
  refreshMidiTitle: 'Обновить статус MIDI-устройств',
  keysShort: (c, min, max) => `${c} кл. (${min}–${max})`,
  keyCalibration: 'Калибровка клавиш',
  keyCalibrationTitle: 'Калибровка первой и последней клавиши пианино',
  octaveDownTitle: 'Октава ниже ([)',
  octaveUpTitle: 'Октава выше (])',
  notesScore: (hit, total) => `Верно: ${hit}/${total}`,
  mistakesShort: (m) => `Ошибок: ${m}`,
  legendRight: 'Правая',
  legendLeft: 'Левая',

  mainMenu: 'Главное меню',
  tabSongs: 'Композиции',
  tabOutput: 'Звук и Вывод',
  tabStyles: 'Стиль пианино',
  tabMidi: 'MIDI и Калибровка',
  tabControls: 'Управление',
  languageLabel: 'Язык',
  headerSongs: 'Библиотека композиций',
  headerOutput: 'Рояли и вывод звука (как в Synthesia)',
  headerStyles: 'Визуальный стиль пианино',
  headerMidi: 'MIDI-вход и калибровка клавиш',
  headerControls: 'Управление и подключение Roland FP-10',
  closeMenuTitle: 'Закрыть меню (Esc)',
  notCalibrated: 'Не откалибровано',
  midiOutActive: (c) => `MIDI Out: ${c} акт.`,
  songsHint: 'Выберите встроенную композицию или откройте любой свой .mid / .midi файл.',
  openMidiFileBtn: 'Открыть .mid файл',
  notesUnit: 'нот',
  openBtn: 'Открыть',
  selectBtn: 'Выбрать',

  outputTitle: 'Куда выводить звук при воспроизведении',
  outputHint:
    'Вы можете включить любой выход или несколько сразу: встроенный рояль, Roland FP-10, IAC Driver (Logic / GarageBand / Pianoteq) и любые MIDI-устройства.',
  refreshDevicesTitle: 'Обновить список MIDI и аудио устройств',
  quickPresets: 'Быстрые схемы:',
  presetMacOnly: 'Только встроенный рояль',
  presetPianoSpeakers: (n) => `Вывод песни на пианино (${n ?? 'нет MIDI'})`,
  presetHybrid: 'Оба выхода одновременно',
  noMidi: 'нет MIDI',
  internalPianoName: 'Встроенный рояль Chelsea',
  internalPianoSub: 'Аудиодвижок приложения (живые сэмплы роялей + реверберация зала)',
  externalMidiSub: 'Внешнее MIDI-пианино, синтезатор или виртуальный порт (IAC / DAW)',
  roleOff: 'Выкл',
  roleSong: 'Только песня',
  roleUser: 'Моя игра',
  roleAll: 'Всё',
  testBtn: 'Тест',
  testInternalTitle: 'Проиграть тестовый аккорд',
  testMidiTitle: (n) => `Отправить тестовый аккорд на ${n}`,
  noMidiOutputsHint:
    'Внешние MIDI-выходы не обнаружены. Подключите Roland FP-10 или включите IAC Driver в «Настройка Audio-MIDI» (macOS), чтобы выводить MIDI в GarageBand, Logic Pro, Pianoteq или Ableton.',
  splitChannelsTitle: 'Разделять MIDI-каналы по рукам (правая → канал 1, левая → канал 2)',
  splitChannelsHint:
    'Удобно при выводе в DAW (Logic / Ableton / Pianoteq) или мультитембральные синтезаторы.',
  grandSoundsTitle: 'Звуки встроенных роялей',
  grandSoundsHint: 'Живые сэмплы кэшируются на вашем Mac после первой загрузки.',
  loadingPct: (p) => `Загрузка ${p}%`,
  offlineMode: 'Офлайн-режим',
  listenChord: 'Послушать аккорд',
  hallReverb: 'Реверберация зала:',
  audioOutputLabel: 'Аудиовыход Mac:',
  defaultAudioOutput: 'Системный выход по умолчанию',

  visualStyleTitle: 'Визуальный стиль пианино',

  midiInputTitle: 'Подключённые MIDI-устройства (вход)',
  midiInputHint: 'Если вы подключили пианино по USB или Bluetooth MIDI только что — нажмите «Обновить MIDI».',
  refreshMidiBtn: 'Обновить MIDI',
  noMidiInputs: 'Входные MIDI-устройства не обнаружены',
  calibrationSectionTitle: 'Калибровка количества клавиш',
  calibrationDoneDesc: (c, min, max) =>
    `Откалибровано: ${c} клавиш (${min} – ${max}). Самостоятельная игра разблокирована.`,
  calibrationPendingDesc:
    'Не откалибровано. Перед самостоятельной игрой нужно нажать первую и последнюю клавишу вашего пианино.',
  recalibrateBtn: 'Перекалибровать',
  calibrateBtn: 'Откалибровать',
  resetBtn: 'Сбросить',

  shortcutsTitle: 'Горячие клавиши',
  shortcutSpace: 'Старт / Пауза',
  shortcutArrows: 'Перемотка на ±3 сек',
  shortcutBackspace: 'Вернуться в начало песни',
  shortcutEsc: 'Открыть / закрыть меню',
  shortcutMacKeys: 'Играть ноты с клавиатуры Mac',
  shortcutOctave: 'Сдвинуть октаву клавиатуры Mac',
  rolandGuideTitle: 'Подключение Roland FP-10 и вывод в другие программы',
  rolandGuideUsb: 'USB: кабель USB-B → USB-C в разъём USB COMPUTER, драйверы не нужны.',
  rolandGuideBle:
    'Bluetooth MIDI: откройте «Настройка Audio-MIDI» → Окно → Показать MIDI-студию → значок Bluetooth → подключите FP-10 → нажмите «Обновить MIDI».',
  rolandGuideDaw:
    'Вывод в GarageBand / Logic / Pianoteq / Ableton: в MIDI-студии откройте Драйвер IAC → включите «Устройство подключено» → нажмите «Обновить» во вкладке «Звук и Вывод».',

  updatesTitle: 'Обновления приложения (GitHub Releases)',
  currentVersionLabel: (v) => `Текущая версия: v${v}`,
  checkUpdatesBtn: 'Проверить обновления',
  checkingUpdates: 'Проверка релизов на GitHub...',
  updateUpToDate: 'У вас установлена последняя версия.',
  updateAvailable: (v) => `Доступна новая версия: v${v}`,
  updateDownloadBtn: 'Скачать обновление',
  updateDownloading: (p) => `Скачивание обновления... ${p}%`,
  updateDownloaded: (v) => `Версия v${v} скачана и готова к установке.`,
  updateRestartInstallBtn: 'Перезапустить и обновить',
  updateError: (m) => `Не удалось проверить обновления: ${m}`,
  openGithubRepo: 'Репозиторий на GitHub',

  focusModeTitle: 'Режим фокуса — скрыть все панели (F)',
  exitFocusMode: 'Показать панели',
  uiVisibilityTitle: 'Видимые элементы интерфейса',
  uiVisibilityHint: 'Скройте лишние кнопки и панели, чтобы оставить на экране только музыку.',
  uiPresetClean: 'Минимализм',
  uiPresetFull: 'Показать всё',
  togglePracticeControls: 'Выбор рук и «Ждать ноту» в верхней панели',
  toggleMetronomeBar: 'Кнопка метронома в верхней панели',
  toggleSoundBar: 'Кнопка «Звук / Вывод» в верхней панели',
  toggleLoopControls: 'Кнопки лупа A–B в нижней панели',
  toggleSpeedControl: 'Ползунок темпа в нижней панели',
  toggleNowPlaying: 'Плашка «Сейчас играет…» на сцене',
  toggleStatusFooter: 'Нижняя строка статуса (MIDI, октавы, язык)',
  shortcutFocus: 'Режим фокуса (скрыть/показать панели)',

  resultsTitle: 'Результаты игры',
  resultsSubtitleS: 'Безупречное исполнение! Настоящая магия музыки.',
  resultsSubtitleA: 'Отличная игра! Совсем чуть-чуть до идеала.',
  resultsSubtitleB: 'Хороший результат! Попробуйте пройти сложные такты чуть медленнее.',
  resultsSubtitleC: 'Неплохая тренировка! С каждым разом получается всё увереннее.',
  resultsSubtitleD: 'Отличная разминка! Попробуйте «Ждать ноту» или темп 75%.',
  resultsAccuracy: 'Точность',
  resultsHits: 'Верных нажатий',
  resultsMistakes: 'Ошибок',
  resultsMissed: 'Пропущено',
  resultsBestStreak: 'Лучшая серия',
  resultsPlayAgain: 'Сыграть ещё раз',
  resultsChooseSong: 'Выбрать песню',
  resultsClose: 'Закрыть',

  confirmSwitchTitle: 'Сменить композицию?',
  confirmSwitchBody: (hits, mistakes) =>
    `Вы уже начали тренировку (верно: ${hits}, ошибок: ${mistakes}). При смене композиции текущий прогресс будет сброшен. Продолжить?`,
  confirmSwitchCancel: 'Остаться',
  confirmSwitchProceed: 'Сменить и сбросить',

  calTitle: 'Калибровка диапазона пианино',
  calSubtitle:
    'Нажмите самую первую и самую последнюю клавишу, чтобы программа подстроилась под ваше пианино и разблокировала самостоятельную игру',
  calConnected: 'Подключено:',
  calNotFound:
    'MIDI-пианино не найдено — подключите его и нажмите «Обновить MIDI» (или нажмите клавиши на клавиатуре Mac)',
  calStep1Title: 'Самая левая (первая) клавиша',
  calStep1Wait: 'Нажмите крайнюю левую клавишу на вашем пианино...',
  calStep2Title: 'Самая правая (последняя) клавиша',
  calStep2Wait: 'Теперь нажмите крайнюю правую клавишу на вашем пианино...',
  calStep2Pending: 'Ожидание первого шага',
  calCaptured: (note, midi) => `Зафиксировано: ${note} (MIDI ${midi})`,
  calTooSmallError:
    'Слишком маленький диапазон — нажмите самую левую и самую правую клавишу (минимум 1 октава).',
  calSuccess: (c, min, max) => `Готово! Определено ${c} клавиш (${min} – ${max})`,
  calPresetsLabel: 'Или выберите стандартный размер вручную:',
  calPresetLabel: (k, r) => `${k} клавиш (${r})`,
  calRestartBtn: 'Начать заново',
  calDoneBtn: 'Готово — к игре',
  calWatchOnlyBtn: 'Пока только просмотр',

  toastCalibrated: (c, min, max) => `Пианино откалибровано: ${c} клавиш (${min} – ${max})`,
  toastNeedCalibration:
    'Сначала откалибруйте клавиатуру: нажмите первую и последнюю клавишу вашего пианино.',
  toastCalibrationReset: 'Калибровка сброшена — нажмите первую и последнюю клавишу снова',
  toastLoaded: (t) => `Загружено: ${t}`,
  toastNoNotes: (f) => `В файле "${f}" не найдено фортепианных нот.`,
  toastReadError: (f) => `Не удалось прочитать MIDI-файл "${f}".`,
  toastFoundDevices: (n) => `Найдено: ${n}`,
  toastNoDevices: 'MIDI-устройства не найдены',
  toastRoutingMac: 'Вывод: только встроенный рояль Chelsea',
  toastRoutingPiano: (n) => `Вывод песни отправляется на ${n} (без двойного звука)`,
  toastRoutingHybrid: (n) => `Вывод: встроенный рояль + ${n}`,

  themes: {
    april_lie: {
      name: 'Твоя апрельская ложь',
      description: 'Лепестки сакуры, чистое апрельское небо и тёплый весенний свет'
    },
    neon: {
      name: 'Ночная студия',
      description: 'Глубокий тёмный фон с голубыми и изумрудными нотами'
    },
    synthesia: {
      name: 'Synthesia Классика',
      description: 'Знакомый зелёный и синий контраст на графитовом фоне'
    },
    grand: {
      name: 'Концертный рояль',
      description: 'Тёплое красное дерево, золотые ноты и слоновая кость'
    },
    cyberpunk: {
      name: 'Неон Киберпанк',
      description: 'Яркая маджента и электрический циан в стиле Synthwave'
    },
    light: {
      name: 'Светлая студия',
      description: 'Минималистичная светлая тема для дневных занятий'
    }
  },
  sounds: {
    steinway_grand: {
      name: 'Steinway Concert Grand',
      badge: 'Живые сэмплы',
      description: 'Многослойный концертный рояль с глубоким басом и богатыми обертонами'
    },
    acoustic_grand: {
      name: 'Classic Acoustic Grand',
      badge: 'Живые сэмплы',
      description: 'Тёплый классический салонный рояль (MusyngKite) для романтики и этюдов'
    },
    bright_grand: {
      name: 'Stage Bright Grand',
      badge: 'Живые сэмплы',
      description: 'Яркий концертный рояль с чёткой атакой для быстрых пассажей'
    },
    yamaha_cp80: {
      name: 'Yamaha CP-80 Electric Grand',
      badge: 'Живые сэмплы',
      description: 'Легендарный струнный электророяль с хрустальным верхним регистром'
    },
    wurlitzer: {
      name: 'Wurlitzer EP200',
      badge: 'Живые сэмплы',
      description: 'Мягкое винтажное электропиано для джаза и спокойных занятий'
    },
    warm_felt: {
      name: 'Камерный Felt Piano',
      badge: '100% офлайн',
      description: 'Мягкий приглушённый рояль с реверберацией зала — работает без интернета'
    }
  }
}

const TT: TranslationStrings = {
  menu: 'Меню',
  openMidi: 'MIDI',
  openMidiTitle: '.mid файлын ачу',
  selectSongTitle: 'Көй сайлау',
  watch: 'Тыңлау',
  rightHand: 'Уң кул',
  leftHand: 'Сул кул',
  bothHands: 'Ике кул',
  freePlay: 'Ирекле',
  freePlayTitle: 'Ирекле уен режимы — басылган ноталар Synthesia кебек өскә оча',
  freePlayBanner: 'Ирекле уен',
  freePlayHint: 'MIDI-пианинода, Mac клавиатурасында яки тычкан белән ирекле уйнагыз',
  waitNote: 'Нотаны көтү',
  waitNoteTitle: 'Дөрес нотага басканчы көтеп тору (Wait Mode)',
  soundOutput: 'Тавыш / Чыгару',
  outputMidiCount: (c) => `Чыгару (${c} MIDI)`,
  pianoLoading: (p) => `Рояль ${p}%`,
  pianoStyleTitle: 'Пианино стилен сайлау',
  metronome: 'Метроном',
  metronomeTitle: 'Метроном көйләүләре һәм ритм күрсәткече',
  noteLabelsTitle: 'Клавишаларда һәм ноталарда исемнәрне күрсәтү',
  practiceTooltipLocked: 'Үзегез уйнар өчен башта беренче һәм соңгы клавишаны калибрлагыз',
  practiceTooltipReady: 'Куллар белән шөгыльләнү режимы',

  nowPlaying: 'Хәзер уйный',
  calibrationPrompt: 'Үзегез уйнар өчен пианиноны калибрлагыз (беренче һәм соңгы клавишага басыгыз)',
  calibrateNow: 'Калибрлау',
  pressKeys: 'Басыгыз',
  dropTitle: '.mid файлын бирегә ташлагыз',
  dropSubtitle: 'Көй шунда ук йөкләнер һәм уң белән сул кулга бүленер',

  play: 'Уйнату',
  pause: 'Туктату',
  playPauseTitle: 'Уйнату / Туктату (Space)',
  restartTitle: 'Башыннан (Backspace)',
  seekTitle: 'Көй буйлап күчү',
  loopTitle: 'A–B кисәген кабатлау',
  clearLoopTitle: 'A–B кабатлауны бетерү',
  tempo: 'Тизлек',
  tempoTitle: 'Уйнату тизлеге',
  muteTitle: 'Тавышны сүндерү',
  unmuteTitle: 'Тавышны кабызу',

  metronomeHeader: 'Метроном',
  metronomeOn: 'Кабыз.',
  metronomeOff: 'Сүнгән',
  metronomeFollowSong: 'Көй уйнаганда аның BPM һәм үлчәменә көйләнә',
  metronomeStandaloneHint: 'Паузада да аерым эшли — гаммалар уйнау өчен уңайлы',
  metronomeBpm: 'BPM',
  metronomeTimeSig: 'Такт үлчәме',
  metronomeVolume: 'Тавыш көче',
  metronomeSound: 'Чиртү тавышы',
  metronomeWood: 'Агач',
  metronomeClassic: 'Классик',
  metronomeDigital: 'Электро',
  metronomeTap: 'Ритм сугу',
  metronomeCountIn: 'Көй башланганчы санау',

  midiNotConnected: 'MIDI тоташмаган',
  webMidiUnavailable: 'Web MIDI эшләми',
  refresh: 'Яңарту',
  refreshMidiTitle: 'MIDI җайланмаларын яңарту',
  keysShort: (c, min, max) => `${c} кл. (${min}–${max})`,
  keyCalibration: 'Клавишаларны калибрлау',
  keyCalibrationTitle: 'Беренче һәм соңгы клавишаны калибрлау',
  octaveDownTitle: 'Октава түбән ([)',
  octaveUpTitle: 'Октава югары (])',
  notesScore: (hit, total) => `Дөрес: ${hit}/${total}`,
  mistakesShort: (m) => `Хата: ${m}`,
  legendRight: 'Уң кул',
  legendLeft: 'Сул кул',

  mainMenu: 'Төп меню',
  tabSongs: 'Көйләр',
  tabOutput: 'Тавыш һәм Чыгару',
  tabStyles: 'Пианино стиле',
  tabMidi: 'MIDI һәм Калибрлау',
  tabControls: 'Идарә',
  languageLabel: 'Тел',
  headerSongs: 'Көйләр китапханәсе',
  headerOutput: 'Рояльләр һәм тавыш чыгару (Synthesia кебек)',
  headerStyles: 'Пианиноның тышкы стиле',
  headerMidi: 'MIDI кертү һәм клавишаларны калибрлау',
  headerControls: 'Идарә һәм Roland FP-10 тоташтыру',
  closeMenuTitle: 'Менюны ябу (Esc)',
  notCalibrated: 'Калибрланмаган',
  midiOutActive: (c) => `MIDI Out: ${c} актив`,
  songsHint: 'Әзер көйне сайлагыз яки үзегезнең .mid / .midi файлыгызны ачыгыз.',
  openMidiFileBtn: '.mid файлын ачу',
  notesUnit: 'нота',
  openBtn: 'Ачу',
  selectBtn: 'Сайлау',

  outputTitle: 'Уйнатканда тавышны кая чыгарырга',
  outputHint:
    'Бер яки берничә чыгаруны бергә кабыза аласыз: эчке рояль, Roland FP-10, IAC Driver (Logic / GarageBand / Pianoteq) һәм башка MIDI җайланмалар.',
  refreshDevicesTitle: 'MIDI һәм аудио җайланмаларны яңарту',
  quickPresets: 'Тиз схемалар:',
  presetMacOnly: 'Эчке рояль генә',
  presetPianoSpeakers: (n) => `Көйне пианинога чыгару (${n ?? 'MIDI юк'})`,
  presetHybrid: 'Ике чыгару бергә',
  noMidi: 'MIDI юк',
  internalPianoName: 'Chelsea эчке рояле',
  internalPianoSub: 'Кушымтаның аудио-движогы (тере рояль сэмпллары + зал реверберациясе)',
  externalMidiSub: 'Тышкы MIDI-пианино, синтезатор яки виртуаль порт (IAC / DAW)',
  roleOff: 'Сүнгән',
  roleSong: 'Көй генә',
  roleUser: 'Минем уен',
  roleAll: 'Барысы',
  testBtn: 'Тест',
  testInternalTitle: 'Сынау аккордын уйнату',
  testMidiTitle: (n) => `${n} җайланмасына сынау аккордын җибәрү`,
  noMidiOutputsHint:
    'Тышкы MIDI-чыгарулар табылмады. Roland FP-10 тоташтырыгыз яки macOS «Audio-MIDI көйләү»дә IAC Driver кабызыгыз (GarageBand, Logic Pro, Pianoteq, Ableton өчен).',
  splitChannelsTitle: 'MIDI каналларын кулларга бүлү (уң → 1-нче канал, сул → 2-нче канал)',
  splitChannelsHint: 'DAW (Logic / Ableton / Pianoteq) яки синтезаторларга чыгарганда уңайлы.',
  grandSoundsTitle: 'Эчке рояль тавышлары',
  grandSoundsHint: 'Тере сэмпллар беренче йөкләнештән соң Mac хәтерендә саклана.',
  loadingPct: (p) => `Йөкләнә ${p}%`,
  offlineMode: 'Офлайн режим',
  listenChord: 'Аккордны тыңлау',
  hallReverb: 'Зал реверберациясе:',
  audioOutputLabel: 'Mac аудиочыгаруы:',
  defaultAudioOutput: 'Системаның төп чыгаруы',

  visualStyleTitle: 'Пианино бизәлеш стилен сайлагыз',

  midiInputTitle: 'Тоташкан MIDI җайланмалар (кертү)',
  midiInputHint: 'Пианиноны USB яки Bluetooth MIDI аша яңа гына тоташтырдыгызмы? «MIDI яңарту»га басыгыз.',
  refreshMidiBtn: 'MIDI яңарту',
  noMidiInputs: 'Кертү MIDI җайланмалары табылмады',
  calibrationSectionTitle: 'Клавишалар санын калибрлау',
  calibrationDoneDesc: (c, min, max) =>
    `Калибрланды: ${c} клавиша (${min} – ${max}). Үзегез уйнау ачылды.`,
  calibrationPendingDesc:
    'Калибрланмаган. Үзегез уйнар алдыннан пианиноның беренче һәм соңгы клавишасына басыгыз.',
  recalibrateBtn: 'Яңадан калибрлау',
  calibrateBtn: 'Калибрлау',
  resetBtn: 'Ташлату',

  shortcutsTitle: 'Тиз төймәләр',
  shortcutSpace: 'Уйнату / Туктату',
  shortcutArrows: '±3 секундка күчерү',
  shortcutBackspace: 'Көй башына кайту',
  shortcutEsc: 'Менюны ачу / ябу',
  shortcutMacKeys: 'Mac клавиатурасында ноталар уйнау',
  shortcutOctave: 'Mac клавиатурасы октавасын күчерү',
  rolandGuideTitle: 'Roland FP-10 һәм башка программаларга чыгару',
  rolandGuideUsb: 'USB: USB-B → USB-C кабелен USB COMPUTER портына тоташтырыгыз (драйвер кирәкми).',
  rolandGuideBle:
    'Bluetooth MIDI: «Audio-MIDI көйләү» → Тәрәзә → MIDI-студия → Bluetooth билгесе → FP-10 тоташтырыгыз → «MIDI яңарту»га басыгыз.',
  rolandGuideDaw:
    'GarageBand / Logic / Pianoteq / Ableton өчен: MIDI-студиядә IAC Driver кабызыгыз → «Тавыш һәм Чыгару»да яңартыгыз.',

  updatesTitle: 'Кушымтаны яңарту (GitHub Releases)',
  currentVersionLabel: (v) => `Хәзерге версия: v${v}`,
  checkUpdatesBtn: 'Яңартуларны тикшерү',
  checkingUpdates: 'GitHub релизлары тикшерелә...',
  updateUpToDate: 'Сездә иң соңгы версия урнаштырылган.',
  updateAvailable: (v) => `Яңа версия бар: v${v}`,
  updateDownloadBtn: 'Яңартуны йөкләү',
  updateDownloading: (p) => `Йөкләнә... ${p}%`,
  updateDownloaded: (v) => `v${v} версиясе йөкләнде һәм урнаштырырга әзер.`,
  updateRestartInstallBtn: 'Яңадан кабызып урнаштыру',
  updateError: (m) => `Тикшерү хатасы: ${m}`,
  openGithubRepo: 'GitHub репозиторие',

  focusModeTitle: 'Фокус режимы — панельләрне яшерү (F)',
  exitFocusMode: 'Панельләрне күрсәтү',
  uiVisibilityTitle: 'Интерфейс элементлары',
  uiVisibilityHint: 'Экран чиста булсын өчен кирәкмәгән төймәләрне яшереп куя аласыз.',
  uiPresetClean: 'Минимализм',
  uiPresetFull: 'Барысын күрсәтү',
  togglePracticeControls: 'Өстә куллар сайлау һәм «Нотаны көтү»',
  toggleMetronomeBar: 'Өстә метроном төймәсе',
  toggleSoundBar: 'Өстә «Тавыш / Чыгару» төймәсе',
  toggleLoopControls: 'Аста A–B кабатлау төймәләре',
  toggleSpeedControl: 'Аста тизлек сызыгы',
  toggleNowPlaying: 'Сәхнәдә «Хәзер уйный…» язуы',
  toggleStatusFooter: 'Аскы статус юлы (MIDI, октава, тел)',
  shortcutFocus: 'Фокус режимы (панельләрне яшерү/күрсәтү)',

  resultsTitle: 'Уен нәтиҗәләре',
  resultsSubtitleS: 'Искиткеч башкару! Чын музыка тылсымы.',
  resultsSubtitleA: 'Бик яхшы уйнадыгыз! Камиллеккә бераз гына калды.',
  resultsSubtitleB: 'Яхшы нәтиҗә! Авыр урыннарны акрынрак тизлектә кабатлап карагыз.',
  resultsSubtitleC: 'Яхшы күнегү! Һәр кабатлау саен ышанычлырак килеп чыга.',
  resultsSubtitleD: 'Яхшы башлангыч! «Нотаны көтү» яки 75% тизлекне кулланып карагыз.',
  resultsAccuracy: 'Төгәллек',
  resultsHits: 'Дөрес басулар',
  resultsMistakes: 'Хаталар',
  resultsMissed: 'Калдырылган',
  resultsBestStreak: 'Иң озын серия',
  resultsPlayAgain: 'Яңадан уйнау',
  resultsChooseSong: 'Көй сайлау',
  resultsClose: 'Ябу',

  confirmSwitchTitle: 'Көйне алыштырыргамы?',
  confirmSwitchBody: (hits, mistakes) =>
    `Сез инде күнегүне башладыгыз (дөрес: ${hits}, хата: ${mistakes}). Көйне алыштырганда агымдагы нәтиҗә югалачак. Дәвам итәргәме?`,
  confirmSwitchCancel: 'Калырга',
  confirmSwitchProceed: 'Алыштырырга',

  calTitle: 'Пианино диапазонын калибрлау',
  calSubtitle:
    'Кушымта сезнең пианинога туры килсен һәм үзегез уйнау ачылсын өчен иң беренче һәм иң соңгы клавишага басыгыз',
  calConnected: 'Тоташкан:',
  calNotFound:
    'MIDI-пианино табылмады — аны тоташтырыгыз һәм «MIDI яңарту»га басыгыз (яки Mac клавиатурасын кулланыгыз)',
  calStep1Title: 'Иң сул (беренче) клавиша',
  calStep1Wait: 'Пианиногыздагы иң сул клавишага басыгыз...',
  calStep2Title: 'Иң уң (соңгы) клавиша',
  calStep2Wait: 'Хәзер пианиногыздагы иң уң клавишага басыгыз...',
  calStep2Pending: 'Беренче адым көтелә',
  calCaptured: (note, midi) => `Теркәлде: ${note} (MIDI ${midi})`,
  calTooSmallError:
    'Диапазон бик кечкенә — иң сул һәм иң уң клавишага басыгыз (кимендә 1 октава).',
  calSuccess: (c, min, max) => `Әзер! ${c} клавиша билгеләнде (${min} – ${max})`,
  calPresetsLabel: 'Яки стандарт үлчәмне кулдан сайлагыз:',
  calPresetLabel: (k, r) => `${k} клавиша (${r})`,
  calRestartBtn: 'Яңадан башлау',
  calDoneBtn: 'Әзер — уйнауга күчү',
  calWatchOnlyBtn: 'Әлегә тыңлау гына',

  toastCalibrated: (c, min, max) => `Пианино калибрланды: ${c} клавиша (${min} – ${max})`,
  toastNeedCalibration:
    'Башта клавиатураны калибрлагыз: пианиноның беренче һәм соңгы клавишасына басыгыз.',
  toastCalibrationReset: 'Калибрлау ташлатылды — беренче һәм соңгы клавишага яңадан басыгыз',
  toastLoaded: (t) => `Йөкләнде: ${t}`,
  toastNoNotes: (f) => `"${f}" файлында фортепиано ноталары табылмады.`,
  toastReadError: (f) => `"${f}" MIDI файлын укып булмады.`,
  toastFoundDevices: (n) => `Табылды: ${n}`,
  toastNoDevices: 'MIDI җайланмалар табылмады',
  toastRoutingMac: 'Чыгару: Chelsea эчке рояле генә',
  toastRoutingPiano: (n) => `Көй тавышы ${n} пианиносына җибәрелә`,
  toastRoutingHybrid: (n) => `Чыгару: эчке рояль + ${n}`,

  themes: {
    april_lie: {
      name: 'Апрель сакурасы',
      description: 'Язгы сакура таҗлары, аяз апрель күге һәм җылы кояш нуры'
    },
    neon: {
      name: 'Төнге студия',
      description: 'Караңгы сәхнә, зәңгәрсу һәм зөбәрҗәт ноталар'
    },
    synthesia: {
      name: 'Synthesia Классик',
      description: 'Таныш яшел һәм зәңгәр контраст'
    },
    grand: {
      name: 'Концерт рояле',
      description: 'Җылы кызыл агач, алтын ноталар һәм фил сөяге төсе'
    },
    cyberpunk: {
      name: 'Неон Киберпанк',
      description: 'Якты алсу һәм электр зәңгәр Synthwave стиле'
    },
    light: {
      name: 'Якты студия',
      description: 'Көндезге шөгыльләр өчен чиста якты тема'
    }
  },
  sounds: {
    steinway_grand: {
      name: 'Steinway Concert Grand',
      badge: 'Тере сэмпл',
      description: 'Тирән баслы һәм бай яңгырашлы чын концерт рояле'
    },
    acoustic_grand: {
      name: 'Classic Acoustic Grand',
      badge: 'Тере сэмпл',
      description: 'Классик әсәрләр өчен җылы салон рояле (MusyngKite)'
    },
    bright_grand: {
      name: 'Stage Bright Grand',
      badge: 'Тере сэмпл',
      description: 'Тиз пассажлар өчен ачык һәм якты концерт рояле'
    },
    yamaha_cp80: {
      name: 'Yamaha CP-80 Electric Grand',
      badge: 'Тере сэмпл',
      description: 'Кыңгыраудай яңгырашлы атаклы электр рояле'
    },
    wurlitzer: {
      name: 'Wurlitzer EP200',
      badge: 'Тере сэмпл',
      description: 'Джаз һәм тыныч уйнау өчен йомшак винтаж электропиано'
    },
    warm_felt: {
      name: 'Камера Felt Piano',
      badge: '100% офлайн',
      description: 'Зал реверберациясе белән йомшак рояль — интернетсыз да эшли'
    }
  }
}

export const TRANSLATIONS: Record<Locale, TranslationStrings> = {
  en: EN,
  ru: RU,
  tt: TT
}
