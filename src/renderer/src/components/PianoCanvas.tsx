import { Eye, Lock, Pause, Play } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { TranslationStrings } from '../core/i18n'
import { hitTestKey, midiToNoteName } from '../core/musicTheory'
import { PianoFallRenderer } from '../core/pianoRenderer'
import type { PlaybackEngine, PlaybackSnapshot } from '../core/playbackEngine'
import type { KeyRange, PianoThemeId, Song } from '../core/types'

interface PianoCanvasProps {
  engine: PlaybackEngine
  song: Song
  isPlaying: boolean
  isFreePlay: boolean
  showLabels: boolean
  showNowPlaying: boolean
  focusMode: boolean
  lookAheadSeconds: number
  themeId: PianoThemeId
  keyRange: KeyRange
  isCalibrated: boolean
  waitingMidis: number[]
  t: TranslationStrings
  onSnapshot: (snapshot: PlaybackSnapshot) => void
  onRequestCalibration: () => void
  onTogglePlay: () => void
  onExitFocusMode: () => void
}

export function PianoCanvas({
  engine,
  song,
  isPlaying,
  isFreePlay,
  showLabels,
  showNowPlaying,
  focusMode,
  lookAheadSeconds,
  themeId,
  keyRange,
  isCalibrated,
  waitingMidis,
  t,
  onSnapshot,
  onRequestCalibration,
  onTogglePlay,
  onExitFocusMode
}: PianoCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rendererRef = useRef<PianoFallRenderer | null>(null)
  const pointerMidiRef = useRef<number | null>(null)
  const optionsRef = useRef({ showLabels, lookAheadSeconds, themeId, keyRange })

  optionsRef.current = { showLabels, lookAheadSeconds, themeId, keyRange }

  useEffect(() => {
    const renderer = new PianoFallRenderer()
    rendererRef.current = renderer
    engine.onVisualHit = (midi, hand, velocity) => {
      renderer.spawnHitSparks(midi, hand, velocity)
    }

    const canvas = canvasRef.current
    const wrapper = wrapperRef.current
    if (!canvas || !wrapper) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const syncSize = () => {
      const rect = wrapper.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      renderer.resize(rect.width, rect.height, optionsRef.current.keyRange)
    }

    syncSize()
    const resizeObserver = new ResizeObserver(syncSize)
    resizeObserver.observe(wrapper)

    let rafId = 0
    let lastTime = performance.now()
    let lastSnapshotTime = 0

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000
      lastTime = now

      engine.update(dt)
      renderer.render(ctx, engine, dt, optionsRef.current, now)

      if (now - lastSnapshotTime > 55) {
        lastSnapshotTime = now
        onSnapshot(engine.getSnapshot())
      }

      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      engine.onVisualHit = undefined
    }
  }, [engine, onSnapshot])

  const getMidiFromPointer = (clientX: number, clientY: number): number | null => {
    const canvas = canvasRef.current
    const renderer = rendererRef.current
    if (!canvas || !renderer) return null
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    return hitTestKey(renderer.getKeyRects(), x, y, renderer.getKeyboardTop())
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const midi = getMidiFromPointer(e.clientX, e.clientY)
    if (midi === null) return

    if (!isCalibrated) {
      onRequestCalibration()
      return
    }

    e.currentTarget.setPointerCapture(e.pointerId)
    pointerMidiRef.current = midi
    engine.handleUserNoteOn(midi, 0.85)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerMidiRef.current === null || !isCalibrated) return
    const midi = getMidiFromPointer(e.clientX, e.clientY)
    if (midi !== pointerMidiRef.current) {
      engine.handleUserNoteOff(pointerMidiRef.current)
      if (midi !== null) {
        engine.handleUserNoteOn(midi, 0.82)
      }
      pointerMidiRef.current = midi
    }
  }

  const handlePointerUp = () => {
    if (pointerMidiRef.current !== null) {
      engine.handleUserNoteOff(pointerMidiRef.current)
      pointerMidiRef.current = null
    }
  }

  return (
    <div className="stage-wrapper" ref={wrapperRef}>
      <canvas
        ref={canvasRef}
        className="piano-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />

      {isPlaying && !isFreePlay && showNowPlaying && (
        <div className={`now-playing-badge ${focusMode ? 'focus-offset' : ''}`}>
          <div className="eq-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="now-playing-text">
            <span className="now-playing-label">{t.nowPlaying}:</span>{' '}
            <strong>{song.title}</strong>
            {song.composer && song.source === 'demo' && (
              <span className="now-playing-composer"> — {song.composer}</span>
            )}
          </div>
        </div>
      )}

      {isFreePlay && !focusMode && (
        <div className="now-playing-badge">
          <div className="now-playing-text">
            <span className="now-playing-label">{t.freePlayBanner}</span>
            <span className="now-playing-composer"> · {t.freePlayHint}</span>
          </div>
        </div>
      )}

      {focusMode && (
        <div className="focus-floating-bar">
          {!isFreePlay && (
            <button className="btn btn-primary btn-sm" onClick={onTogglePlay} title={t.playPauseTitle}>
              {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            </button>
          )}
          <button className="btn btn-sm" onClick={onExitFocusMode} title={t.focusModeTitle}>
            <Eye size={13} />
            <span>{t.exitFocusMode}</span>
          </button>
        </div>
      )}

      {!isCalibrated && !focusMode && (
        <div className="calibration-prompt-banner">
          <Lock size={14} />
          <span>{t.calibrationPrompt}</span>
          <button className="btn btn-primary btn-sm" onClick={onRequestCalibration}>
            {t.calibrateNow}
          </button>
        </div>
      )}

      {isCalibrated && waitingMidis.length > 0 && (
        <div className="wait-banner">
          <span className="wait-pulse" />
          <span>
            {t.pressKeys}: {waitingMidis.map((m) => midiToNoteName(m)).join(' + ')}
          </span>
        </div>
      )}
    </div>
  )
}
