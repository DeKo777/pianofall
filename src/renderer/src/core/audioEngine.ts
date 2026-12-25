import {
  CacheStorage,
  ElectricPiano,
  Soundfont,
  SplendidGrandPiano
} from 'smplr'
import { FIRST_MIDI, LAST_MIDI, midiToFrequency } from './musicTheory'
import type {
  AudioOutputDeviceInfo,
  MetronomeSound,
  PianoSoundId,
  SoundLoadStatus
} from './types'

interface FallbackVoice {
  stop: (releaseTime?: number) => void
  midi: number
  source: 'user' | 'song'
  released: boolean
  startedAt: number
}

interface SampledNoteStopFn {
  (time?: number): void
}

interface SampledInstrumentHandle {
  start: (event: {
    note: number
    velocity?: number
    duration?: number
    stopId?: string | number
  }) => SampledNoteStopFn | unknown
  stop: (target?: { stopId?: string | number }) => void
  load: Promise<unknown>
  disconnect?: () => void
}

interface ActiveSampledNote {
  stopId: string
  stopHandle?: SampledNoteStopFn
  instrument: SampledInstrumentHandle
  midi: number
  source: 'user' | 'song'
  released: boolean
}

type SinkCapableAudioContext = AudioContext & {
  setSinkId?: (sinkId: string) => Promise<void>
}

export class PianoAudioEngine {
  private ctx: SinkCapableAudioContext | null = null
  private inputBus: GainNode | null = null
  private dryGain: GainNode | null = null
  private reverbNode: ConvolverNode | null = null
  private wetGain: GainNode | null = null
  private compressor: DynamicsCompressorNode | null = null
  private masterGain: GainNode | null = null

  private fallbackVoices: Map<string, FallbackVoice> = new Map()
  private sampledVoices: Map<string, ActiveSampledNote> = new Map()

  private instruments: Map<PianoSoundId, SampledInstrumentHandle> = new Map()
  private readyInstruments: Set<PianoSoundId> = new Set()
  private failedInstruments: Set<PianoSoundId> = new Set()
  private storage = typeof caches !== 'undefined' ? CacheStorage('pianofall-pianos-v1') : undefined

  private sustainActive = false
  private volume = 0.78
  private muted = false
  private reverbMix = 0.24
  private soundId: PianoSoundId = 'steinway_grand'
  private sinkId = ''
  private metronomeVolume = 0.78
  private metronomeSound: MetronomeSound = 'wood'

  public onSoundLoadStatus?: (status: SoundLoadStatus) => void

  setMetronomeSettings(volume: number, sound: MetronomeSound): void {
    this.metronomeVolume = Math.max(0, Math.min(1, volume))
    this.metronomeSound = sound
  }

  setSound(soundId: PianoSoundId): void {
    this.soundId = soundId
    if (soundId === 'warm_felt') {
      this.onSoundLoadStatus?.({ soundId, state: 'ready', progress: 100 })
      return
    }
    if (this.readyInstruments.has(soundId)) {
      this.onSoundLoadStatus?.({ soundId, state: 'ready', progress: 100 })
      return
    }
    if (this.ctx) {
      this.preloadInstrument(soundId)
    } else {
      this.onSoundLoadStatus?.({ soundId, state: 'idle', progress: 0 })
    }
  }

  getSound(): PianoSoundId {
    return this.soundId
  }

  setReverbMix(mix: number): void {
    this.reverbMix = Math.max(0, Math.min(0.85, mix))
    if (this.wetGain && this.dryGain && this.ctx) {
      const now = this.ctx.currentTime
      this.wetGain.gain.setTargetAtTime(this.reverbMix, now, 0.02)
      this.dryGain.gain.setTargetAtTime(1 - this.reverbMix * 0.25, now, 0.02)
    }
  }

  async listAudioOutputDevices(): Promise<AudioOutputDeviceInfo[]> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return []
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      return devices
        .filter((d) => d.kind === 'audiooutput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || (idx === 0 ? 'Системный выход по умолчанию' : `Аудиовыход ${idx + 1}`)
        }))
    } catch {
      return []
    }
  }

  async setAudioOutputDevice(deviceId: string): Promise<boolean> {
    this.sinkId = deviceId
    const ctx = this.ensureContext()
    if (typeof ctx.setSinkId === 'function') {
      try {
        await ctx.setSinkId(deviceId)
        return true
      } catch (err) {
        console.warn('setSinkId failed:', err)
        return false
      }
    }
    return false
  }

  ensureContext(): SinkCapableAudioContext {
    if (!this.ctx) {
      const ctx = new AudioContext({ latencyHint: 'interactive' }) as SinkCapableAudioContext
      this.ctx = ctx

      this.inputBus = ctx.createGain()
      this.inputBus.gain.value = 1.0

      this.dryGain = ctx.createGain()
      this.dryGain.gain.value = 1 - this.reverbMix * 0.25

      this.reverbNode = ctx.createConvolver()
      this.reverbNode.buffer = createHallImpulseResponse(ctx, 2.3, 2.8)

      this.wetGain = ctx.createGain()
      this.wetGain.gain.value = this.reverbMix

      this.compressor = ctx.createDynamicsCompressor()
      this.compressor.threshold.value = -12
      this.compressor.knee.value = 16
      this.compressor.ratio.value = 3.5
      this.compressor.attack.value = 0.004
      this.compressor.release.value = 0.2

      this.masterGain = ctx.createGain()
      this.masterGain.gain.value = this.muted ? 0 : this.volume

      this.inputBus.connect(this.dryGain)
      this.dryGain.connect(this.compressor)

      this.inputBus.connect(this.reverbNode)
      this.reverbNode.connect(this.wetGain)
      this.wetGain.connect(this.compressor)

      this.compressor.connect(this.masterGain)
      this.masterGain.connect(ctx.destination)

      if (this.sinkId && typeof ctx.setSinkId === 'function') {
        void ctx.setSinkId(this.sinkId).catch(() => {})
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }

    if (
      this.soundId !== 'warm_felt' &&
      !this.instruments.has(this.soundId) &&
      !this.failedInstruments.has(this.soundId)
    ) {
      this.preloadInstrument(this.soundId)
    }

    return this.ctx
  }

  preloadActiveSound(): void {
    this.ensureContext()
    if (this.soundId !== 'warm_felt') {
      this.preloadInstrument(this.soundId)
    }
  }

  private preloadInstrument(soundId: PianoSoundId): void {
    if (soundId === 'warm_felt') return
    if (this.instruments.has(soundId)) {
      if (this.readyInstruments.has(soundId)) {
        this.onSoundLoadStatus?.({ soundId, state: 'ready', progress: 100 })
      }
      return
    }

    const ctx = this.ctx
    const destination = this.inputBus
    if (!ctx || !destination) return

    this.onSoundLoadStatus?.({ soundId, state: 'loading', progress: 4 })

    const onLoadProgress = ({ loaded, total }: { loaded: number; total: number }) => {
      if (this.soundId !== soundId) return
      const pct = total > 0 ? Math.min(99, Math.round((loaded / total) * 100)) : 50
      this.onSoundLoadStatus?.({ soundId, state: 'loading', progress: pct })
    }

    let inst: SampledInstrumentHandle
    if (soundId === 'steinway_grand') {
      inst = new SplendidGrandPiano(ctx, {
        destination,
        storage: this.storage,
        decayTime: 0.45,
        volume: 112,
        onLoadProgress
      })
    } else if (soundId === 'acoustic_grand') {
      inst = new Soundfont(ctx, {
        instrument: 'acoustic_grand_piano',
        kit: 'MusyngKite',
        destination,
        storage: this.storage,
        volume: 118,
        onLoadProgress
      })
    } else if (soundId === 'bright_grand') {
      inst = new Soundfont(ctx, {
        instrument: 'bright_acoustic_piano',
        kit: 'MusyngKite',
        destination,
        storage: this.storage,
        volume: 114,
        onLoadProgress
      })
    } else if (soundId === 'yamaha_cp80') {
      inst = new ElectricPiano(ctx, {
        instrument: 'CP80',
        destination,
        storage: this.storage,
        volume: 110,
        onLoadProgress
      })
    } else {
      inst = new ElectricPiano(ctx, {
        instrument: 'WurlitzerEP200',
        destination,
        storage: this.storage,
        volume: 110,
        onLoadProgress
      })
    }

    this.instruments.set(soundId, inst)

    inst.load
      .then(() => {
        this.readyInstruments.add(soundId)
        this.failedInstruments.delete(soundId)
        if (this.soundId === soundId) {
          this.onSoundLoadStatus?.({ soundId, state: 'ready', progress: 100 })
        }
      })
      .catch((err) => {
        console.warn(`Sampled piano "${soundId}" failed to load, using offline synth:`, err)
        this.instruments.delete(soundId)
        this.failedInstruments.add(soundId)
        if (this.soundId === soundId) {
          this.onSoundLoadStatus?.({ soundId, state: 'fallback', progress: 0 })
        }
      })
  }

  setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value))
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015
      )
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015
      )
    }
  }

  setSustain(active: boolean): void {
    this.sustainActive = active
    if (!active) {
      for (const [key, voice] of this.fallbackVoices.entries()) {
        if (voice.source === 'user' && voice.released) {
          voice.stop(0.24)
          this.fallbackVoices.delete(key)
        }
      }
      for (const [key, voice] of this.sampledVoices.entries()) {
        if (voice.source === 'user' && voice.released) {
          voice.instrument.stop({ stopId: voice.stopId })
          this.sampledVoices.delete(key)
        }
      }
    }
  }

  noteOn(
    midi: number,
    velocity = 0.78,
    source: 'user' | 'song' = 'user',
    autoReleaseSeconds?: number
  ): void {
    this.ensureContext()

    const sampledInst =
      this.soundId !== 'warm_felt' && this.readyInstruments.has(this.soundId)
        ? this.instruments.get(this.soundId)
        : undefined

    if (sampledInst) {
      const voiceKey = `${source}:${midi}`
      const prev = this.sampledVoices.get(voiceKey)
      if (prev) {
        prev.instrument.stop({ stopId: prev.stopId })
        this.sampledVoices.delete(voiceKey)
      }

      const stopId = `${voiceKey}:${performance.now()}`
      const velMidi = Math.max(12, Math.min(127, Math.round(velocity * 127)))

      const startParams: {
        note: number
        velocity: number
        duration?: number
        stopId: string
      } = {
        note: midi,
        velocity: velMidi,
        stopId
      }
      if (autoReleaseSeconds !== undefined) {
        startParams.duration = autoReleaseSeconds
      }

      const maybeHandle = sampledInst.start(startParams)
      const stopHandle = typeof maybeHandle === 'function' ? (maybeHandle as SampledNoteStopFn) : undefined

      const entry: ActiveSampledNote = {
        stopId,
        stopHandle,
        instrument: sampledInst,
        midi,
        source,
        released: false
      }
      this.sampledVoices.set(voiceKey, entry)

      if (autoReleaseSeconds !== undefined) {
        setTimeout(() => {
          if (this.sampledVoices.get(voiceKey) === entry) {
            this.sampledVoices.delete(voiceKey)
          }
        }, Math.max(80, (autoReleaseSeconds + 0.35) * 1000))
      }
      return
    }

    this.playWarmFeltNote(midi, velocity, source, autoReleaseSeconds)
  }

  noteOff(midi: number, source: 'user' | 'song' = 'user'): void {
    const voiceKey = `${source}:${midi}`

    const sampled = this.sampledVoices.get(voiceKey)
    if (sampled) {
      if (source === 'user' && this.sustainActive) {
        sampled.released = true
      } else {
        if (sampled.stopHandle) {
          sampled.stopHandle()
        } else {
          sampled.instrument.stop({ stopId: sampled.stopId })
        }
        this.sampledVoices.delete(voiceKey)
      }
    }

    const fallback = this.fallbackVoices.get(voiceKey)
    if (fallback) {
      if (source === 'user' && this.sustainActive) {
        fallback.released = true
      } else {
        fallback.stop(0.24)
        this.fallbackVoices.delete(voiceKey)
      }
    }
  }

  releaseAllUserVoices(): void {
    this.sustainActive = false
    for (const [key, voice] of this.fallbackVoices.entries()) {
      if (voice.source === 'user') {
        voice.stop(0.12)
        this.fallbackVoices.delete(key)
      }
    }
    for (const [key, voice] of this.sampledVoices.entries()) {
      if (voice.source === 'user') {
        if (voice.stopHandle) {
          voice.stopHandle()
        } else {
          voice.instrument.stop({ stopId: voice.stopId })
        }
        this.sampledVoices.delete(key)
      }
    }
  }

  stopSongVoices(): void {
    for (const [key, voice] of this.fallbackVoices.entries()) {
      if (voice.source === 'song') {
        voice.stop(0.1)
        this.fallbackVoices.delete(key)
      }
    }
    for (const [key, voice] of this.sampledVoices.entries()) {
      if (voice.source === 'song') {
        voice.instrument.stop({ stopId: voice.stopId })
        this.sampledVoices.delete(key)
      }
    }
  }

  playTestChord(): void {
    this.ensureContext()
    // Cmaj9 arpeggio so the user hears bass richness + treble shimmer
    const notes = [48, 55, 60, 64, 67, 71, 74]
    notes.forEach((midi, i) => {
      setTimeout(() => {
        this.noteOn(midi, 0.72 + (i % 2) * 0.08, 'song', 1.4)
      }, i * 70)
    })
  }

  playMetronomeClick(accent: boolean): void {
    const ctx = this.ensureContext()
    if (!this.compressor) return

    const now = ctx.currentTime
    const vol = Math.max(0, Math.min(1, this.metronomeVolume))
    if (vol <= 0.001) return

    const baseGain = (accent ? 0.34 : 0.2) * vol
    const sound = this.metronomeSound

    if (sound === 'wood') {
      // Warm acoustic woodblock (pitched body + crisp percussive transient)
      const osc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(accent ? 1180 : 820, now)
      osc.frequency.exponentialRampToValueAtTime(accent ? 920 : 640, now + 0.032)

      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(accent ? 1450 : 980, now)
      filter.Q.value = 3.2

      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(baseGain * 1.3, now + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.compressor)

      osc.start(now)
      osc.stop(now + 0.06)
      return
    }

    if (sound === 'classic') {
      // Sharp mechanical pendulum tick
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(accent ? 1760 : 1175, now)

      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 700

      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(baseGain * 0.75, now + 0.0015)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028)

      osc.connect(hp)
      hp.connect(gain)
      gain.connect(this.compressor)

      osc.start(now)
      osc.stop(now + 0.032)
      return
    }

    // Digital clean studio beep
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(accent ? 1200 : 760, now)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(baseGain * 0.9, now + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)

    osc.connect(gain)
    gain.connect(this.compressor)

    osc.start(now)
    osc.stop(now + 0.055)
  }

  private playWarmFeltNote(
    midi: number,
    velocity: number,
    source: 'user' | 'song',
    autoReleaseSeconds?: number
  ): void {
    const ctx = this.ctx
    const destination = this.inputBus
    if (!ctx || !destination) return

    const voiceKey = `${source}:${midi}`
    const existing = this.fallbackVoices.get(voiceKey)
    if (existing) {
      existing.stop(0.03)
      this.fallbackVoices.delete(voiceKey)
    }

    if (this.fallbackVoices.size > 44) {
      let oldestKey: string | null = null
      let oldestTime = Infinity
      for (const [k, v] of this.fallbackVoices.entries()) {
        if (v.startedAt < oldestTime) {
          oldestTime = v.startedAt
          oldestKey = k
        }
      }
      if (oldestKey) {
        this.fallbackVoices.get(oldestKey)?.stop(0.03)
        this.fallbackVoices.delete(oldestKey)
      }
    }

    const now = ctx.currentTime
    const freq = midiToFrequency(midi)
    const vel = Math.max(0.08, Math.min(1, velocity))
    const registerNorm = Math.max(0, Math.min(1, (midi - FIRST_MIDI) / (LAST_MIDI - FIRST_MIDI)))
    const decayTime = 4.2 - registerNorm * 2.5
    const peakGain = (0.18 + vel * 0.25) * (1.12 - registerNorm * 0.24)

    const panner = ctx.createStereoPanner()
    panner.pan.value = (registerNorm - 0.5) * 0.65

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    const startCutoff = Math.min(9500, freq * (2.6 + vel * 4.4))
    const endCutoff = Math.max(280, freq * 1.25)
    filter.frequency.setValueAtTime(startCutoff, now)
    filter.frequency.exponentialRampToValueAtTime(endCutoff, now + decayTime * 0.5)
    filter.Q.value = 0.65

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(peakGain, now + 0.008)
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain * 0.45), now + 0.22)
    env.gain.exponentialRampToValueAtTime(0.0007, now + decayTime)

    // Unison warm strings + gentle 2nd & 3rd harmonics
    const osc1a = ctx.createOscillator()
    osc1a.type = 'triangle'
    osc1a.frequency.setValueAtTime(freq, now)
    osc1a.detune.setValueAtTime(-2.5, now)

    const osc1b = ctx.createOscillator()
    osc1b.type = 'sine'
    osc1b.frequency.setValueAtTime(freq, now)
    osc1b.detune.setValueAtTime(2.5, now)

    const osc2 = ctx.createOscillator()
    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(freq * 2, now)
    osc2.detune.setValueAtTime(1.5, now)

    const osc3 = ctx.createOscillator()
    osc3.type = 'sine'
    osc3.frequency.setValueAtTime(freq * 3, now)

    const osc1bGain = ctx.createGain()
    osc1bGain.gain.value = 0.55

    const osc2Gain = ctx.createGain()
    osc2Gain.gain.setValueAtTime(0.22 * vel, now)
    osc2Gain.gain.exponentialRampToValueAtTime(0.015, now + decayTime * 0.45)

    const osc3Gain = ctx.createGain()
    osc3Gain.gain.setValueAtTime(0.06 * vel, now)
    osc3Gain.gain.exponentialRampToValueAtTime(0.004, now + decayTime * 0.22)

    osc1a.connect(filter)
    osc1b.connect(osc1bGain)
    osc1bGain.connect(filter)
    osc2.connect(osc2Gain)
    osc2Gain.connect(filter)
    osc3.connect(osc3Gain)
    osc3Gain.connect(filter)

    filter.connect(env)
    env.connect(panner)
    panner.connect(destination)

    osc1a.start(now)
    osc1b.start(now)
    osc2.start(now)
    osc3.start(now)

    let stopped = false
    const stopVoice = (release = 0.26) => {
      if (stopped) return
      stopped = true
      const t = ctx.currentTime
      env.gain.cancelScheduledValues(t)
      env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), t)
      env.gain.exponentialRampToValueAtTime(0.0001, t + release)
      const endAt = t + release + 0.04
      try {
        osc1a.stop(endAt)
        osc1b.stop(endAt)
        osc2.stop(endAt)
        osc3.stop(endAt)
      } catch {
        // Already stopped
      }
      setTimeout(() => {
        osc1a.disconnect()
        osc1b.disconnect()
        osc1bGain.disconnect()
        osc2.disconnect()
        osc2Gain.disconnect()
        osc3.disconnect()
        osc3Gain.disconnect()
        filter.disconnect()
        env.disconnect()
        panner.disconnect()
      }, (release + 0.1) * 1000)
    }

    const voice: FallbackVoice = {
      stop: stopVoice,
      midi,
      source,
      released: false,
      startedAt: now
    }

    this.fallbackVoices.set(voiceKey, voice)

    if (autoReleaseSeconds !== undefined) {
      const holdMs = Math.max(40, autoReleaseSeconds * 1000)
      setTimeout(() => {
        if (this.fallbackVoices.get(voiceKey) === voice) {
          voice.stop(0.32)
          this.fallbackVoices.delete(voiceKey)
        }
      }, holdMs)
    }
  }
}

function createHallImpulseResponse(
  ctx: AudioContext,
  durationSeconds: number,
  decay: number
): AudioBuffer {
  const sampleRate = ctx.sampleRate
  const length = Math.floor(sampleRate * durationSeconds)
  const impulse = ctx.createBuffer(2, length, sampleRate)

  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch)
    let lp = 0
    for (let i = 0; i < length; i++) {
      const t = i / length
      // Gentle pre-delay + smooth warm exponential hall tail
      const preDelayFactor = i < sampleRate * 0.014 ? 0.15 : 1
      const env = Math.pow(1 - t, decay) * preDelayFactor
      const white = Math.random() * 2 - 1
      // Soft low-pass smoothing so hall reverb sounds warm, never metallic
      lp = lp * 0.72 + white * 0.28
      channelData[i] = lp * env * 0.55
    }
  }
  return impulse
}
