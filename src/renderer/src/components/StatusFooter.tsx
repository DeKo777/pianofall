import { Globe, RefreshCw, Sliders } from 'lucide-react'
import { SUPPORTED_LOCALES, type Locale, type TranslationStrings } from '../core/i18n'
import { getKeyCount, midiToNoteName } from '../core/musicTheory'
import { PIANO_THEMES } from '../core/themes'
import type { KeyRange, MidiDeviceInfo, PianoThemeId, PracticeMode } from '../core/types'

interface StatusFooterProps {
  midiDevices: MidiDeviceInfo[]
  midiSupported: boolean
  isRefreshingMidi: boolean
  midiRefreshNotice: string | null
  keyRange: KeyRange
  isCalibrated: boolean
  themeId: PianoThemeId
  baseOctaveMidi: number
  practiceMode: PracticeMode
  hitNotes: number
  mistakeNotes: number
  accuracy: number
  totalPracticeNotes: number
  bpm: number
  locale: Locale
  t: TranslationStrings
  onChangeLocale: (locale: Locale) => void
  onRefreshMidi: () => void
  onOpenCalibration: () => void
  onShiftOctave: (delta: number) => void
}

export function StatusFooter({
  midiDevices,
  midiSupported,
  isRefreshingMidi,
  midiRefreshNotice,
  keyRange,
  isCalibrated,
  themeId,
  baseOctaveMidi,
  practiceMode,
  hitNotes,
  mistakeNotes,
  accuracy,
  totalPracticeNotes,
  bpm,
  locale,
  t,
  onChangeLocale,
  onRefreshMidi,
  onOpenCalibration,
  onShiftOctave
}: StatusFooterProps) {
  const connected = midiDevices.length > 0
  const theme = PIANO_THEMES[themeId] ?? PIANO_THEMES.neon

  return (
    <footer className="status-footer">
      <div className="status-left">
        <div className="midi-pill">
          <span className={`midi-dot ${connected ? 'connected' : ''}`} />
          {connected ? (
            <span style={{ color: 'var(--text)' }}>
              MIDI: {midiDevices.map((d) => d.name).join(', ')}
            </span>
          ) : midiSupported ? (
            <span>{t.midiNotConnected}</span>
          ) : (
            <span>{t.webMidiUnavailable}</span>
          )}

          <button
            className="footer-action-btn"
            onClick={onRefreshMidi}
            disabled={isRefreshingMidi}
            title={t.refreshMidiTitle}
          >
            <RefreshCw size={11} className={isRefreshingMidi ? 'spin' : ''} />
            <span>{t.refresh}</span>
          </button>

          {midiRefreshNotice && <span className="footer-notice">{midiRefreshNotice}</span>}
        </div>

        <button
          className={`footer-action-btn ${!isCalibrated ? 'warn' : ''}`}
          onClick={onOpenCalibration}
          title={t.keyCalibrationTitle}
        >
          <Sliders size={11} />
          <span>
            {isCalibrated
              ? t.keysShort(
                  getKeyCount(keyRange),
                  midiToNoteName(keyRange.minMidi),
                  midiToNoteName(keyRange.maxMidi)
                )
              : t.keyCalibration}
          </span>
        </button>

        <div className="midi-pill">
          <span>
            Mac: {midiToNoteName(baseOctaveMidi)}–{midiToNoteName(baseOctaveMidi + 28)}
          </span>
          <button
            className="octave-btn"
            onClick={() => onShiftOctave(-12)}
            title={t.octaveDownTitle}
          >
            −
          </button>
          <button
            className="octave-btn"
            onClick={() => onShiftOctave(12)}
            title={t.octaveUpTitle}
          >
            +
          </button>
        </div>
      </div>

      <div className="status-right">
        {practiceMode !== 'watch' && practiceMode !== 'freeplay' && (
          <span className="footer-score-pill">
            <span className="score-hit">{t.notesScore(hitNotes, totalPracticeNotes)}</span>
            <span className={mistakeNotes > 0 ? 'score-err' : ''}>
              {t.mistakesShort(mistakeNotes)}
            </span>
            <span className="score-acc">{accuracy}%</span>
          </span>
        )}
        <span>{bpm} BPM</span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: theme.rightWhite }} />
          {t.legendRight}
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: theme.leftWhite }} />
          {t.legendLeft}
        </span>

        {/* Quick language switcher */}
        <div className="lang-switcher" title={t.languageLabel}>
          <Globe size={11} />
          {SUPPORTED_LOCALES.map((loc) => (
            <button
              key={loc.code}
              className={`lang-btn ${locale === loc.code ? 'active' : ''}`}
              onClick={() => onChangeLocale(loc.code)}
            >
              {loc.short}
            </button>
          ))}
        </div>
      </div>
    </footer>
  )
}
