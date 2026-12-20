import { Minus, Plus, Timer, Volume2, X } from 'lucide-react'
import { useRef } from 'react'
import type { TranslationStrings } from '../core/i18n'
import type { MetronomeSound } from '../core/types'

interface MetronomePopoverProps {
  isOpen: boolean
  enabled: boolean
  isSongPlaying: boolean
  songBpm: number
  songBeatsPerMeasure: number
  standaloneBpm: number
  standaloneBeatsPerMeasure: number
  metronomeVolume: number
  metronomeSound: MetronomeSound
  countInEnabled: boolean
  activeBeat: number
  t: TranslationStrings
  onClose: () => void
  onToggleEnabled: () => void
  onChangeStandaloneBpm: (bpm: number) => void
  onChangeStandaloneBeats: (beats: number) => void
  onChangeVolume: (vol: number) => void
  onChangeSound: (sound: MetronomeSound) => void
  onToggleCountIn: () => void
}

const TIME_SIGS: Array<{ beats: number; label: string }> = [
  { beats: 2, label: '2/4' },
  { beats: 3, label: '3/4' },
  { beats: 4, label: '4/4' },
  { beats: 6, label: '6/8' }
]

export function MetronomePopover({
  isOpen,
  enabled,
  isSongPlaying,
  songBpm,
  songBeatsPerMeasure,
  standaloneBpm,
  standaloneBeatsPerMeasure,
  metronomeVolume,
  metronomeSound,
  countInEnabled,
  activeBeat,
  t,
  onClose,
  onToggleEnabled,
  onChangeStandaloneBpm,
  onChangeStandaloneBeats,
  onChangeVolume,
  onChangeSound,
  onToggleCountIn
}: MetronomePopoverProps) {
  const tapTimesRef = useRef<number[]>([])

  if (!isOpen) return null

  const displayBpm = isSongPlaying ? songBpm : standaloneBpm
  const displayBeats = isSongPlaying ? songBeatsPerMeasure : standaloneBeatsPerMeasure

  const handleTapTempo = () => {
    const now = performance.now()
    const recent = tapTimesRef.current.filter((ts) => now - ts < 2200)
    recent.push(now)
    tapTimesRef.current = recent.slice(-5)

    if (recent.length >= 2) {
      let sum = 0
      for (let i = 1; i < recent.length; i++) {
        sum += recent[i] - recent[i - 1]
      }
      const avgMs = sum / (recent.length - 1)
      const bpm = Math.round(60000 / avgMs)
      onChangeStandaloneBpm(Math.max(40, Math.min(220, bpm)))
    }
  }

  return (
    <div className="metronome-popover" onClick={(e) => e.stopPropagation()}>
      <div className="metronome-pop-header">
        <div className="metronome-pop-title">
          <Timer size={15} className="accent-icon" />
          <span>{t.metronomeHeader}</span>
        </div>
        <div className="inline-actions">
          <button
            className={`btn btn-sm ${enabled ? 'btn-active-amber' : ''}`}
            onClick={onToggleEnabled}
          >
            {enabled ? t.metronomeOn : t.metronomeOff}
          </button>
          <button className="btn btn-icon btn-sm" onClick={onClose}>
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Live visual beat dots */}
      <div className="metronome-beats-bar">
        {Array.from({ length: displayBeats }).map((_, idx) => {
          const isCurrent = enabled && activeBeat === idx
          return (
            <div
              key={idx}
              className={`beat-bulb ${idx === 0 ? 'accent' : ''} ${isCurrent ? 'lit' : ''}`}
            >
              {idx + 1}
            </div>
          )
        })}
      </div>

      <p className="section-hint" style={{ fontSize: 11.5 }}>
        {isSongPlaying ? t.metronomeFollowSong : t.metronomeStandaloneHint}
      </p>

      {/* BPM control */}
      <div className="metronome-row">
        <span className="metronome-label">
          {t.metronomeBpm}: <strong>{displayBpm}</strong>
        </span>
        <div className="inline-actions">
          <button
            className="btn btn-icon btn-sm"
            disabled={isSongPlaying}
            onClick={() => onChangeStandaloneBpm(Math.max(40, standaloneBpm - 5))}
          >
            <Minus size={12} />
          </button>
          <input
            type="range"
            className="range-slider"
            min={40}
            max={220}
            disabled={isSongPlaying}
            value={displayBpm}
            onChange={(e) => onChangeStandaloneBpm(Number(e.target.value))}
            style={{ width: 96 }}
          />
          <button
            className="btn btn-icon btn-sm"
            disabled={isSongPlaying}
            onClick={() => onChangeStandaloneBpm(Math.min(220, standaloneBpm + 5))}
          >
            <Plus size={12} />
          </button>
        </div>
      </div>

      {!isSongPlaying && (
        <div className="metronome-row">
          <span className="metronome-label">{t.metronomeTimeSig}</span>
          <div className="segmented">
            {TIME_SIGS.map((sig) => (
              <button
                key={sig.label}
                className={standaloneBeatsPerMeasure === sig.beats ? 'active' : ''}
                onClick={() => onChangeStandaloneBeats(sig.beats)}
              >
                {sig.label}
              </button>
            ))}
          </div>
          <button className="btn btn-sm" onClick={handleTapTempo}>
            {t.metronomeTap}
          </button>
        </div>
      )}

      {/* Sound selector */}
      <div className="metronome-row">
        <span className="metronome-label">{t.metronomeSound}</span>
        <div className="segmented">
          <button
            className={metronomeSound === 'wood' ? 'active' : ''}
            onClick={() => onChangeSound('wood')}
          >
            {t.metronomeWood}
          </button>
          <button
            className={metronomeSound === 'classic' ? 'active' : ''}
            onClick={() => onChangeSound('classic')}
          >
            {t.metronomeClassic}
          </button>
          <button
            className={metronomeSound === 'digital' ? 'active' : ''}
            onClick={() => onChangeSound('digital')}
          >
            {t.metronomeDigital}
          </button>
        </div>
      </div>

      {/* Volume */}
      <div className="metronome-row">
        <span className="metronome-label">
          <Volume2 size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
          {t.metronomeVolume}
        </span>
        <div className="inline-actions">
          <input
            type="range"
            className="range-slider"
            min={0}
            max={100}
            value={Math.round(metronomeVolume * 100)}
            onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
            style={{ width: 115 }}
          />
          <span className="speed-badge">{Math.round(metronomeVolume * 100)}%</span>
        </div>
      </div>

      {/* Count-in toggle */}
      <label className="toggle-row" style={{ alignItems: 'center' }}>
        <input type="checkbox" checked={countInEnabled} onChange={onToggleCountIn} />
        <span style={{ fontSize: 12.5 }}>{t.metronomeCountIn}</span>
      </label>
    </div>
  )
}
