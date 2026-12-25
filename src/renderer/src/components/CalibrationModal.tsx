import { CheckCircle2, Piano, RefreshCw, RotateCcw, X } from 'lucide-react'
import type { TranslationStrings } from '../core/i18n'
import type { MidiActivityEvent } from '../core/midiInput'
import { getKeyCount, midiToNoteName } from '../core/musicTheory'
import type { KeyRange, MidiDeviceInfo } from '../core/types'

interface CalibrationModalProps {
  isOpen: boolean
  isCalibrated: boolean
  firstMidi: number | null
  secondMidi: number | null
  errorMessage: string | null
  midiDevices: MidiDeviceInfo[]
  lastMidiActivity: MidiActivityEvent | null
  isRefreshingMidi: boolean
  t: TranslationStrings
  onRefreshMidi: () => void
  onResetSteps: () => void
  onSelectPreset: (range: KeyRange) => void
  onClose: () => void
}

const PRESETS: Array<{ keys: number; rangeText: string; range: KeyRange }> = [
  { keys: 88, rangeText: 'A0–C8', range: { minMidi: 21, maxMidi: 108 } },
  { keys: 76, rangeText: 'E1–G7', range: { minMidi: 28, maxMidi: 103 } },
  { keys: 61, rangeText: 'C2–C7', range: { minMidi: 36, maxMidi: 96 } },
  { keys: 49, rangeText: 'C2–C6', range: { minMidi: 36, maxMidi: 84 } }
]

export function CalibrationModal({
  isOpen,
  isCalibrated,
  firstMidi,
  secondMidi,
  errorMessage,
  midiDevices,
  lastMidiActivity,
  isRefreshingMidi,
  t,
  onRefreshMidi,
  onResetSteps,
  onSelectPreset,
  onClose
}: CalibrationModalProps) {
  if (!isOpen) return null

  const step = firstMidi === null ? 1 : secondMidi === null ? 2 : 3
  const detectedRange: KeyRange | null =
    firstMidi !== null && secondMidi !== null
      ? {
          minMidi: Math.min(firstMidi, secondMidi),
          maxMidi: Math.max(firstMidi, secondMidi)
        }
      : null

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card calibration-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Piano size={20} className="accent-icon" />
            <div>
              <h2>{t.calTitle}</h2>
              <p className="modal-subtitle">{t.calSubtitle}</p>
            </div>
          </div>
          <button className="btn btn-icon" onClick={onClose} title={t.closeMenuTitle}>
            <X size={16} />
          </button>
        </div>

        <div className="midi-banner">
          <div className="midi-pill">
            <span className={`midi-dot ${midiDevices.length > 0 ? 'connected' : ''}`} />
            {midiDevices.length > 0 ? (
              <span>
                {t.calConnected} <strong>{midiDevices.map((d) => d.name).join(', ')}</strong>
                {lastMidiActivity && lastMidiActivity.type === 'on' && (
                  <span className="pill-badge midi" style={{ marginLeft: 8 }}>
                    ♪ {lastMidiActivity.noteName} ({lastMidiActivity.velocity})
                  </span>
                )}
              </span>
            ) : (
              <span>{t.calNotFound}</span>
            )}
          </div>
          <button
            className="btn"
            onClick={onRefreshMidi}
            disabled={isRefreshingMidi}
            title={t.refreshMidiTitle}
          >
            <RefreshCw size={13} className={isRefreshingMidi ? 'spin' : ''} />
            <span>{t.refreshMidiBtn}</span>
          </button>
        </div>

        <div className="calibration-steps">
          <div className={`cal-step ${step === 1 ? 'active' : firstMidi !== null ? 'done' : ''}`}>
            <div className="cal-step-num">
              {firstMidi !== null ? <CheckCircle2 size={18} /> : '1'}
            </div>
            <div className="cal-step-body">
              <div className="cal-step-title">{t.calStep1Title}</div>
              <div className="cal-step-desc">
                {firstMidi !== null
                  ? t.calCaptured(midiToNoteName(firstMidi), firstMidi)
                  : t.calStep1Wait}
              </div>
            </div>
          </div>

          <div className={`cal-step ${step === 2 ? 'active' : secondMidi !== null ? 'done' : ''}`}>
            <div className="cal-step-num">
              {secondMidi !== null ? <CheckCircle2 size={18} /> : '2'}
            </div>
            <div className="cal-step-body">
              <div className="cal-step-title">{t.calStep2Title}</div>
              <div className="cal-step-desc">
                {secondMidi !== null
                  ? t.calCaptured(midiToNoteName(secondMidi), secondMidi)
                  : step === 2
                    ? t.calStep2Wait
                    : t.calStep2Pending}
              </div>
            </div>
          </div>
        </div>

        {errorMessage && <div className="cal-error">{errorMessage}</div>}

        {detectedRange && (
          <div className="cal-success">
            <CheckCircle2 size={18} />
            <span>
              {t.calSuccess(
                getKeyCount(detectedRange),
                midiToNoteName(detectedRange.minMidi),
                midiToNoteName(detectedRange.maxMidi)
              )}
            </span>
          </div>
        )}

        <div className="cal-presets">
          <span className="cal-presets-label">{t.calPresetsLabel}</span>
          <div className="cal-preset-buttons">
            {PRESETS.map((p) => (
              <button key={p.keys} className="btn" onClick={() => onSelectPreset(p.range)}>
                {t.calPresetLabel(p.keys, p.rangeText)}
              </button>
            ))}
          </div>
        </div>

        <div className="modal-footer-row">
          <button className="btn" onClick={onResetSteps}>
            <RotateCcw size={14} />
            <span>{t.calRestartBtn}</span>
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            {isCalibrated ? t.calDoneBtn : t.calWatchOnlyBtn}
          </button>
        </div>
      </div>
    </div>
  )
}
