import { midiToNoteName } from './musicTheory'
import type { MidiDeviceInfo } from './types'

export interface MidiActivityEvent {
  midi: number
  noteName: string
  velocity: number
  deviceName: string
  type: 'on' | 'off'
}

export interface MidiInputCallbacks {
  onNoteOn: (midi: number, velocity: number, deviceName: string) => void
  onNoteOff: (midi: number, deviceName: string) => void
  onSustain?: (active: boolean) => void
  onAllNotesOff?: () => void
  onActivity?: (event: MidiActivityEvent) => void
  onDevicesChange?: (inputs: MidiDeviceInfo[], outputs: MidiDeviceInfo[]) => void
}

export class WebMidiInputManager {
  private midiAccess: MIDIAccess | null = null
  private callbacks: MidiInputCallbacks
  private connectedInputs: Map<string, MIDIInput> = new Map()
  private connectedOutputs: Map<string, MIDIOutput> = new Map()
  private activeTimedOutputs = new Map<string, ReturnType<typeof setTimeout>>()
  private lastNoteOnByMidi = new Map<number, { time: number; deviceName: string }>()
  private supported = typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator

  constructor(callbacks: MidiInputCallbacks) {
    this.callbacks = callbacks
  }

  isSupported(): boolean {
    return this.supported
  }

  async init(): Promise<{ inputs: MidiDeviceInfo[]; outputs: MidiDeviceInfo[] }> {
    return this.refresh()
  }

  async refresh(): Promise<{ inputs: MidiDeviceInfo[]; outputs: MidiDeviceInfo[] }> {
    if (!this.supported) {
      this.callbacks.onDevicesChange?.([], [])
      return { inputs: [], outputs: [] }
    }

    try {
      if (this.midiAccess) {
        this.midiAccess.onstatechange = null
      }
      this.midiAccess = await navigator.requestMIDIAccess({ sysex: false })
      this.midiAccess.onstatechange = () => {
        void this.syncPorts()
      }
      return await this.syncPorts()
    } catch (err) {
      console.warn('Web MIDI refresh failed:', err)
      this.callbacks.onDevicesChange?.([], [])
      return { inputs: [], outputs: [] }
    }
  }

  private async syncPorts(): Promise<{ inputs: MidiDeviceInfo[]; outputs: MidiDeviceInfo[] }> {
    if (!this.midiAccess) return { inputs: [], outputs: [] }

    for (const input of this.connectedInputs.values()) {
      input.onmidimessage = null
    }
    this.connectedInputs.clear()
    this.connectedOutputs.clear()

    const inputs: MidiDeviceInfo[] = []
    const openPromises: Array<Promise<unknown>> = []

    for (const input of this.midiAccess.inputs.values()) {
      if (input.state === 'connected') {
        const name = input.name || 'USB MIDI Input'
        this.connectedInputs.set(input.id, input)
        input.onmidimessage = (event) => this.handleMidiMessage(event, name)
        if (input.connection !== 'open') {
          openPromises.push(input.open().catch(() => {}))
        }
        inputs.push({
          id: input.id,
          name,
          manufacturer: input.manufacturer || ''
        })
      }
    }

    const outputs: MidiDeviceInfo[] = []
    for (const output of this.midiAccess.outputs.values()) {
      if (output.state === 'connected') {
        const name = output.name || 'USB MIDI Output'
        this.connectedOutputs.set(output.id, output)
        if (output.connection !== 'open') {
          openPromises.push(output.open().catch(() => {}))
        }
        outputs.push({
          id: output.id,
          name,
          manufacturer: output.manufacturer || ''
        })
      }
    }

    if (openPromises.length > 0) {
      await Promise.allSettled(openPromises)
    }

    this.callbacks.onDevicesChange?.(inputs, outputs)
    return { inputs, outputs }
  }

  getConnectedOutputs(): Array<{ id: string; name: string }> {
    const list: Array<{ id: string; name: string }> = []
    for (const [id, output] of this.connectedOutputs.entries()) {
      list.push({ id, name: output.name || 'USB MIDI Output' })
    }
    return list
  }

  sendNoteOn(outputId: string, midi: number, velocity: number, channel = 0): boolean {
    const output = this.connectedOutputs.get(outputId)
    if (!output) return false
    const ch = Math.max(0, Math.min(15, channel))
    const velByte = Math.max(1, Math.min(127, Math.round(velocity * 127)))
    try {
      output.send([0x90 | ch, midi, velByte])
      return true
    } catch {
      return false
    }
  }

  sendNoteOff(outputId: string, midi: number, channel = 0): void {
    const output = this.connectedOutputs.get(outputId)
    if (!output) return
    const ch = Math.max(0, Math.min(15, channel))
    try {
      output.send([0x80 | ch, midi, 0])
    } catch {
      // Ignore
    }
  }

  sendTimedNote(
    outputId: string,
    midi: number,
    velocity: number,
    durationSeconds: number,
    channel = 0
  ): boolean {
    const output = this.connectedOutputs.get(outputId)
    if (!output) return false

    const ch = Math.max(0, Math.min(15, channel))
    const key = `${outputId}:${ch}:${midi}`
    const prevTimer = this.activeTimedOutputs.get(key)
    if (prevTimer) {
      clearTimeout(prevTimer)
      this.sendNoteOff(outputId, midi, ch)
    }

    if (!this.sendNoteOn(outputId, midi, velocity, ch)) {
      return false
    }

    const timer = setTimeout(() => {
      this.activeTimedOutputs.delete(key)
      this.sendNoteOff(outputId, midi, ch)
    }, Math.max(40, durationSeconds * 1000))

    this.activeTimedOutputs.set(key, timer)
    return true
  }

  sendSustain(outputId: string, active: boolean, channel = 0): void {
    const output = this.connectedOutputs.get(outputId)
    if (!output) return
    const ch = Math.max(0, Math.min(15, channel))
    try {
      output.send([0xb0 | ch, 64, active ? 127 : 0])
    } catch {
      // Ignore
    }
  }

  playTestChordOnOutput(outputId: string): void {
    const notes = [48, 55, 60, 64, 67, 71, 74]
    notes.forEach((midi, i) => {
      setTimeout(() => {
        this.sendTimedNote(outputId, midi, 0.72, 1.2, 0)
      }, i * 70)
    })
  }

  stopAllOutputNotes(onlyOutputId?: string): void {
    for (const [key, timer] of this.activeTimedOutputs.entries()) {
      const [outId, chStr, midiStr] = key.split(':')
      if (onlyOutputId && outId !== onlyOutputId) continue
      clearTimeout(timer)
      this.sendNoteOff(outId, Number(midiStr), Number(chStr))
      this.activeTimedOutputs.delete(key)
    }

    for (const [outId, output] of this.connectedOutputs.entries()) {
      if (onlyOutputId && outId !== onlyOutputId) continue
      try {
        output.send([0xb0, 123, 0])
        output.send([0xb1, 123, 0])
      } catch {
        // Ignore
      }
    }
  }

  private handleMidiMessage(event: MIDIMessageEvent, deviceName: string): void {
    const data = event.data
    if (!data || data.length < 2) return

    const statusByte = data[0]
    // Ignore System Real-Time (Active Sensing 0xFE, Clock 0xF8, etc.) and SysEx
    if (statusByte >= 0xf0) return

    const status = statusByte & 0xf0
    const data1 = data[1] & 0x7f
    const data2 = data.length > 2 ? data[2] & 0x7f : 0

    if (status === 0x90) {
      if (data2 > 0) {
        // Deduplicate cross-port echoes (e.g., same keyboard connected via 2 ports) within 8ms
        const now = performance.now()
        const prev = this.lastNoteOnByMidi.get(data1)
        if (prev && prev.deviceName !== deviceName && now - prev.time < 8) {
          return
        }
        this.lastNoteOnByMidi.set(data1, { time: now, deviceName })

        const vel = Math.max(0.08, Math.min(1, data2 / 127))
        this.callbacks.onActivity?.({
          midi: data1,
          noteName: midiToNoteName(data1),
          velocity: data2,
          deviceName,
          type: 'on'
        })
        this.callbacks.onNoteOn(data1, vel, deviceName)
      } else {
        this.callbacks.onActivity?.({
          midi: data1,
          noteName: midiToNoteName(data1),
          velocity: 0,
          deviceName,
          type: 'off'
        })
        this.callbacks.onNoteOff(data1, deviceName)
      }
    } else if (status === 0x80) {
      this.callbacks.onActivity?.({
        midi: data1,
        noteName: midiToNoteName(data1),
        velocity: 0,
        deviceName,
        type: 'off'
      })
      this.callbacks.onNoteOff(data1, deviceName)
    } else if (status === 0xb0) {
      if (data1 === 64) {
        // Sustain / Damper pedal
        this.callbacks.onSustain?.(data2 >= 64)
      } else if (data1 === 120 || data1 === 123) {
        // All Sound Off / All Notes Off -> clear stuck notes
        this.callbacks.onSustain?.(false)
        this.callbacks.onAllNotesOff?.()
      }
    }
  }

  dispose(): void {
    this.stopAllOutputNotes()
    for (const input of this.connectedInputs.values()) {
      input.onmidimessage = null
    }
    this.connectedInputs.clear()
    this.connectedOutputs.clear()
    if (this.midiAccess) {
      this.midiAccess.onstatechange = null
    }
  }
}
