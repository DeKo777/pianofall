import { computeKeyLayout, DEFAULT_KEY_RANGE, isBlackKey, midiToNoteName } from './musicTheory'
import type { PlaybackEngine } from './playbackEngine'
import { PIANO_THEMES, type PianoTheme } from './themes'
import type { Hand, KeyRange, KeyRect, PianoThemeId } from './types'

interface SparkParticle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

export interface RenderOptions {
  showLabels: boolean
  lookAheadSeconds: number
  themeId: PianoThemeId
  keyRange: KeyRange
}

export class PianoFallRenderer {
  private keyRects: KeyRect[] = []
  private keyByMidi = new Map<number, KeyRect>()
  private particles: SparkParticle[] = []
  private width = 0
  private height = 0
  private keyboardHeight = 148
  private currentRange: KeyRange = { ...DEFAULT_KEY_RANGE }
  private activeTheme: PianoTheme = PIANO_THEMES.neon

  getKeyRects(): KeyRect[] {
    return this.keyRects
  }

  getKeyboardTop(): number {
    return this.height - this.keyboardHeight
  }

  resize(width: number, height: number, range?: KeyRange): void {
    this.width = width
    this.height = height
    if (range) {
      this.currentRange = { ...range }
    }
    this.keyboardHeight = Math.round(Math.max(116, Math.min(184, height * 0.24)))
    this.rebuildLayout()
  }

  setKeyRange(range: KeyRange): void {
    if (
      range.minMidi === this.currentRange.minMidi &&
      range.maxMidi === this.currentRange.maxMidi
    ) {
      return
    }
    this.currentRange = { ...range }
    if (this.width > 0) {
      this.rebuildLayout()
    }
  }

  private rebuildLayout(): void {
    this.keyRects = computeKeyLayout(
      this.width,
      this.keyboardHeight,
      this.currentRange.minMidi,
      this.currentRange.maxMidi
    )
    this.keyByMidi.clear()
    for (const r of this.keyRects) {
      this.keyByMidi.set(r.midi, r)
    }
  }

  spawnHitSparks(midi: number, hand: Hand, velocity: number): void {
    const rect = this.keyByMidi.get(midi)
    if (!rect) return

    const color =
      hand === 'right' ? this.activeTheme.rightWhiteBorder : this.activeTheme.leftWhiteBorder
    const cx = rect.x + rect.width / 2
    const cy = this.getKeyboardTop()
    const count = Math.round(5 + velocity * 7)

    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7
      const speed = 35 + Math.random() * 115
      this.particles.push({
        x: cx + (Math.random() - 0.5) * rect.width * 0.6,
        y: cy - 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.35,
        size: 1.6 + Math.random() * 2.4,
        color
      })
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    engine: PlaybackEngine,
    dt: number,
    options: RenderOptions,
    nowMs: number
  ): void {
    const w = this.width
    const h = this.height
    if (w <= 0 || h <= 0) return

    this.setKeyRange(options.keyRange)
    const theme = PIANO_THEMES[options.themeId] ?? PIANO_THEMES.neon
    this.activeTheme = theme

    const keyboardTop = this.getKeyboardTop()
    const fallHeight = keyboardTop
    const pxPerSec = fallHeight / options.lookAheadSeconds
    const currentTime = engine.currentTime
    const song = engine.getSong()

    // 1. Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, fallHeight)
    bgGrad.addColorStop(0, theme.bgTop)
    bgGrad.addColorStop(1, theme.bgBottom)
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, w, fallHeight)

    // 2. Vertical note lanes & C-octave guide lines
    for (const key of this.keyRects) {
      if (key.isBlack) {
        ctx.fillStyle = theme.laneBlack
        ctx.fillRect(key.x, 0, key.width, fallHeight)
      } else if (key.midi % 12 === 0) {
        ctx.strokeStyle = theme.octaveLine
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(key.x, 0)
        ctx.lineTo(key.x, fallHeight)
        ctx.stroke()
      }
    }

    // 3. Horizontal beat & measure grid lines
    const secPerBeat = 60 / song.bpm
    const beatsPerMeasure = song.timeSignature[0] || 4
    const minBeat = Math.max(0, Math.floor(currentTime / secPerBeat))
    const maxBeat = Math.ceil((currentTime + options.lookAheadSeconds) / secPerBeat)

    for (let b = minBeat; b <= maxBeat; b++) {
      const beatTime = b * secPerBeat
      const y = keyboardTop - (beatTime - currentTime) * pxPerSec
      if (y < 0 || y > keyboardTop) continue
      const isMeasure = b % beatsPerMeasure === 0
      ctx.strokeStyle = isMeasure ? theme.measureLine : theme.beatLine
      ctx.lineWidth = isMeasure ? 1.2 : 1
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    // 4. Loop range markers
    if (engine.loop.start !== null) {
      const yStart = keyboardTop - (engine.loop.start - currentTime) * pxPerSec
      if (yStart >= 0 && yStart <= keyboardTop) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)'
        ctx.lineWidth = 2
        ctx.setLineDash([6, 4])
        ctx.beginPath()
        ctx.moveTo(0, yStart)
        ctx.lineTo(w, yStart)
        ctx.stroke()
        ctx.setLineDash([])
      }
    }
    if (engine.loop.end !== null) {
      const yEnd = keyboardTop - (engine.loop.end - currentTime) * pxPerSec
      if (yEnd >= 0 && yEnd <= keyboardTop) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)'
        ctx.lineWidth = 2
        ctx.setLineDash([6, 4])
        ctx.beginPath()
        ctx.moveTo(0, yEnd)
        ctx.lineTo(w, yEnd)
        ctx.stroke()
        ctx.setLineDash([])
      }
    }

    // 5. Falling notes (only notes within calibrated keyboard range)
    const visibleStart = currentTime - 0.15
    const visibleEnd = currentTime + options.lookAheadSeconds + 0.15
    const waitingMidis = engine.getWaitingMidis()

    const drawNotePass = (drawBlack: boolean) => {
      for (const note of song.notes) {
        if (note.time > visibleEnd) break
        if (note.time + note.duration < visibleStart) continue
        const black = isBlackKey(note.midi)
        if (black !== drawBlack) continue

        const key = this.keyByMidi.get(note.midi)
        if (!key) continue

        const bottomY = keyboardTop - (note.time - currentTime) * pxPerSec
        const topY = keyboardTop - (note.time + note.duration - currentTime) * pxPerSec
        const clampedTop = Math.max(-10, topY)
        const clampedBottom = Math.min(keyboardTop, bottomY)
        const barH = Math.max(6, clampedBottom - clampedTop)
        const padX = black ? 0.5 : 1.2
        const barX = key.x + padX
        const barW = Math.max(4, key.width - padX * 2)

        const isActiveNow = note.time <= currentTime && note.time + note.duration >= currentTime
        const isWaitTarget =
          waitingMidis.has(note.midi) && Math.abs(note.time - currentTime) < 0.08

        const fill =
          note.hand === 'right'
            ? black
              ? theme.rightBlack
              : theme.rightWhite
            : black
              ? theme.leftBlack
              : theme.leftWhite

        const border =
          note.hand === 'right'
            ? black
              ? theme.rightBlackBorder
              : theme.rightWhiteBorder
            : black
              ? theme.leftBlackBorder
              : theme.leftWhiteBorder

        ctx.save()
        if (isActiveNow || isWaitTarget) {
          ctx.shadowColor = isWaitTarget ? theme.waitGlow : fill
          ctx.shadowBlur = isWaitTarget ? 18 : 12
        }

        const radius = Math.min(6, barW / 2, barH / 2)
        roundRectPath(ctx, barX, clampedTop, barW, barH, radius)

        const noteGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0)
        noteGrad.addColorStop(0, fill)
        noteGrad.addColorStop(0.5, border)
        noteGrad.addColorStop(1, fill)
        ctx.fillStyle = noteGrad
        ctx.fill()

        ctx.strokeStyle = isWaitTarget
          ? '#ffffff'
          : theme.isLight
            ? 'rgba(15, 23, 42, 0.2)'
            : 'rgba(255, 255, 255, 0.25)'
        ctx.lineWidth = isWaitTarget ? 1.8 : 0.9
        ctx.stroke()
        ctx.restore()

        if (options.showLabels && barH >= 20 && barW >= 14) {
          ctx.fillStyle = theme.labelOnNote
          ctx.font = `600 ${Math.min(12, Math.floor(barW * 0.48))}px -apple-system, BlinkMacSystemFont, sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'bottom'
          ctx.fillText(midiToNoteName(note.midi), barX + barW / 2, clampedBottom - 3)
        }
      }
    }

    drawNotePass(false)
    drawNotePass(true)

    // 6. Sparks & hit glow line
    this.updateAndDrawParticles(ctx, dt)

    const lineGrad = ctx.createLinearGradient(0, keyboardTop - 6, 0, keyboardTop + 2)
    lineGrad.addColorStop(0, 'rgba(0, 0, 0, 0)')
    lineGrad.addColorStop(1, theme.hitLineColor)
    ctx.fillStyle = lineGrad
    ctx.fillRect(0, keyboardTop - 6, w, 6)

    ctx.fillStyle = theme.keyboardRail
    ctx.fillRect(0, keyboardTop, w, 3)

    // 7. Dynamic-range Piano Keyboard
    this.drawKeyboard(ctx, engine, keyboardTop, options.showLabels, nowMs, theme)
  }

  private drawKeyboard(
    ctx: CanvasRenderingContext2D,
    engine: PlaybackEngine,
    keyboardTop: number,
    showLabels: boolean,
    nowMs: number,
    theme: PianoTheme
  ): void {
    const activeSongNotes = engine.getActiveSongNotesAtCurrentTime()
    const waitingMidis = engine.getWaitingMidis()
    const pulse = 0.55 + 0.45 * Math.sin(nowMs * 0.01)

    ctx.fillStyle = theme.keyboardRail
    ctx.fillRect(0, keyboardTop, this.width, this.keyboardHeight)

    // White keys
    for (const key of this.keyRects) {
      if (key.isBlack) continue

      const isUser = engine.userActiveNotes.has(key.midi)
      const songHand = activeSongNotes.get(key.midi)
      const isWaiting = waitingMidis.has(key.midi)

      let topColor = theme.whiteKeyTop
      let bottomColor = theme.whiteKeyBottom

      if (isUser) {
        topColor = theme.userActive
        bottomColor = theme.userActiveDark
      } else if (isWaiting) {
        topColor = '#fda4af'
        bottomColor = theme.waitGlow
      } else if (songHand === 'right') {
        topColor = theme.rightWhiteBorder
        bottomColor = theme.rightWhite
      } else if (songHand === 'left') {
        topColor = theme.leftWhiteBorder
        bottomColor = theme.leftWhite
      }

      const grad = ctx.createLinearGradient(0, keyboardTop, 0, keyboardTop + key.height)
      grad.addColorStop(0, topColor)
      grad.addColorStop(1, bottomColor)

      ctx.fillStyle = grad
      roundRectPath(ctx, key.x + 0.5, keyboardTop + 2, key.width - 1, key.height - 3, 3)
      ctx.fill()

      ctx.strokeStyle = theme.whiteKeyBorder
      ctx.lineWidth = 0.8
      ctx.stroke()

      if (isWaiting) {
        ctx.fillStyle = `rgba(244, 63, 94, ${0.25 + pulse * 0.5})`
        ctx.beginPath()
        ctx.arc(key.x + key.width / 2, keyboardTop + key.height - 26, 5.5, 0, Math.PI * 2)
        ctx.fill()
      }

      const isC = key.midi % 12 === 0
      if ((showLabels && key.width >= 15) || isC) {
        ctx.fillStyle = isUser || songHand ? '#0f172a' : isC ? '#334155' : '#64748b'
        ctx.font = `${isC ? 700 : 500} ${Math.min(12, Math.floor(key.width * 0.44))}px -apple-system, BlinkMacSystemFont, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'bottom'
        ctx.fillText(key.label, key.x + key.width / 2, keyboardTop + key.height - 6)
      }
    }

    // Black keys
    for (const key of this.keyRects) {
      if (!key.isBlack) continue

      const isUser = engine.userActiveNotes.has(key.midi)
      const songHand = activeSongNotes.get(key.midi)
      const isWaiting = waitingMidis.has(key.midi)

      let topColor = theme.blackKeyTop
      let bottomColor = theme.blackKeyBottom

      if (isUser) {
        topColor = theme.userActive
        bottomColor = theme.userActiveDark
      } else if (isWaiting) {
        topColor = '#fb7185'
        bottomColor = '#be123c'
      } else if (songHand === 'right') {
        topColor = theme.rightWhite
        bottomColor = theme.rightBlack
      } else if (songHand === 'left') {
        topColor = theme.leftWhite
        bottomColor = theme.leftBlack
      }

      ctx.save()
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
      ctx.shadowBlur = 4
      ctx.shadowOffsetY = 2

      const grad = ctx.createLinearGradient(0, keyboardTop, 0, keyboardTop + key.height)
      grad.addColorStop(0, topColor)
      grad.addColorStop(1, bottomColor)

      ctx.fillStyle = grad
      roundRectPath(ctx, key.x, keyboardTop + 2, key.width, key.height, 3)
      ctx.fill()
      ctx.restore()

      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
      ctx.fillRect(key.x + 2, keyboardTop + 4, Math.max(1, key.width - 4), key.height * 0.72)

      if (isWaiting) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.45 + pulse * 0.5})`
        ctx.beginPath()
        ctx.arc(key.x + key.width / 2, keyboardTop + key.height - 12, 3.8, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Felt strip
    ctx.fillStyle = theme.feltColor
    ctx.fillRect(0, keyboardTop, this.width, 3)

    // Middle C subtle indicator
    const middleC = this.keyByMidi.get(60)
    if (middleC) {
      ctx.fillStyle = theme.rightWhite
      ctx.beginPath()
      ctx.arc(middleC.x + middleC.width / 2, keyboardTop + 10, 2.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  private updateAndDrawParticles(ctx: CanvasRenderingContext2D, dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0, dt))
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.life += safeDt
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1)
        continue
      }
      p.x += p.vx * safeDt
      p.y += p.vy * safeDt
      p.vy += 120 * safeDt

      const alpha = 1 - p.life / p.maxLife
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}
