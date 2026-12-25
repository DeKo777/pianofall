import { Pause, Play, Repeat, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import type { TranslationStrings } from '../core/i18n'
import { formatTime } from '../core/musicTheory'
import type { LoopRange, UiVisibilityConfig } from '../core/types'

interface TimelineBarProps {
  currentTime: number
  duration: number
  isPlaying: boolean
  speed: number
  volume: number
  muted: boolean
  loop: LoopRange
  uiConfig: UiVisibilityConfig
  t: TranslationStrings
  onTogglePlay: () => void
  onRestart: () => void
  onSeek: (seconds: number) => void
  onChangeSpeed: (speed: number) => void
  onChangeVolume: (volume: number) => void
  onToggleMute: () => void
  onSetLoopA: () => void
  onSetLoopB: () => void
  onClearLoop: () => void
}

export function TimelineBar({
  currentTime,
  duration,
  isPlaying,
  speed,
  volume,
  muted,
  loop,
  uiConfig,
  t,
  onTogglePlay,
  onRestart,
  onSeek,
  onChangeSpeed,
  onChangeVolume,
  onToggleMute,
  onSetLoopA,
  onSetLoopB,
  onClearLoop
}: TimelineBarProps) {
  const safeDuration = Math.max(1, duration)
  const progressPct = Math.max(0, Math.min(100, (currentTime / safeDuration) * 100))

  const hasLoop = loop.start !== null || loop.end !== null
  const loopStartPct =
    loop.start !== null ? Math.max(0, Math.min(100, (loop.start / safeDuration) * 100)) : 0
  const loopEndPct =
    loop.end !== null ? Math.max(0, Math.min(100, (loop.end / safeDuration) * 100)) : 100

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    onSeek(ratio * safeDuration)
  }

  return (
    <div className="transport-bar">
      <div className="transport-controls">
        <button className="btn btn-primary" onClick={onTogglePlay} title={t.playPauseTitle}>
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          <span>{isPlaying ? t.pause : t.play}</span>
        </button>

        <button className="btn btn-icon" onClick={onRestart} title={t.restartTitle}>
          <RotateCcw size={15} />
        </button>
      </div>

      <div className="timeline-track-wrap">
        <span className="time-label">{formatTime(currentTime)}</span>

        <div className="timeline-bar" onClick={handleTimelineClick} title={t.seekTitle}>
          <div className="timeline-rail">
            {loop.start !== null && loop.end !== null && loop.end > loop.start && (
              <div
                className="timeline-loop"
                style={{
                  left: `${loopStartPct}%`,
                  width: `${Math.max(1, loopEndPct - loopStartPct)}%`
                }}
              />
            )}
            <div className="timeline-progress" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="timeline-thumb" style={{ left: `${progressPct}%` }} />
        </div>

        <span className="time-label">{formatTime(safeDuration)}</span>
      </div>

      {uiConfig.showLoopControls && (
        <div className="transport-controls" title={t.loopTitle}>
          <button
            className={`btn ${loop.start !== null ? 'btn-active-amber' : ''}`}
            onClick={onSetLoopA}
            style={{ padding: '0 8px' }}
          >
            <Repeat size={13} />
            <span>A</span>
          </button>
          <button
            className={`btn ${loop.end !== null ? 'btn-active-rose' : ''}`}
            onClick={onSetLoopB}
            style={{ padding: '0 8px' }}
          >
            <span>B</span>
          </button>
          {hasLoop && (
            <button className="btn btn-icon" onClick={onClearLoop} title={t.clearLoopTitle}>
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {uiConfig.showSpeedControl && (
        <div className="speed-control" title={t.tempoTitle}>
          <span>{t.tempo}</span>
          <input
            type="range"
            className="range-slider"
            min={25}
            max={150}
            step={5}
            value={Math.round(speed * 100)}
            onChange={(e) => onChangeSpeed(Number(e.target.value) / 100)}
          />
          <span className="speed-badge">{Math.round(speed * 100)}%</span>
        </div>
      )}

      <div className="volume-control">
        <button
          className="btn btn-icon"
          onClick={onToggleMute}
          title={muted ? t.unmuteTitle : t.muteTitle}
        >
          {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
        <input
          type="range"
          className="range-slider"
          min={0}
          max={100}
          value={muted ? 0 : Math.round(volume * 100)}
          onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
          style={{ width: 64 }}
        />
      </div>
    </div>
  )
}
