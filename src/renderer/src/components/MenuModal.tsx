import {
  Check,
  Download,
  ExternalLink,
  FolderOpen,
  Globe,
  Headphones,
  Keyboard,
  Loader2,
  Music,
  Palette,
  Piano,
  Play,
  RefreshCw,
  Sliders,
  Volume2,
  X
} from 'lucide-react'
import { useState } from 'react'
import { SUPPORTED_LOCALES, type Locale, type TranslationStrings } from '../core/i18n'
import type { MidiActivityEvent } from '../core/midiInput'
import { formatTime, getKeyCount, midiToNoteName } from '../core/musicTheory'
import { PIANO_SOUND_LIST, PIANO_THEME_LIST } from '../core/themes'
import type {
  AudioOutputDeviceInfo,
  KeyRange,
  MidiDeviceInfo,
  OutputRole,
  PianoSoundId,
  PianoThemeId,
  Song,
  SoundLoadStatus,
  UiVisibilityConfig,
  UpdateState
} from '../core/types'

export type MenuTab = 'songs' | 'output' | 'styles' | 'midi' | 'controls'

interface MenuModalProps {
  isOpen: boolean
  initialTab?: MenuTab
  locale: Locale
  t: TranslationStrings
  songs: Song[]
  currentSongId: string
  themeId: PianoThemeId
  showLabels: boolean
  uiConfig: UiVisibilityConfig
  soundId: PianoSoundId
  soundLoadStatus: SoundLoadStatus
  reverbMix: number
  audioOutputs: AudioOutputDeviceInfo[]
  selectedAudioOutputId: string
  internalOutputRole: OutputRole
  midiOutputRoles: Record<string, OutputRole>
  splitMidiChannelsByHand: boolean
  keyRange: KeyRange
  isCalibrated: boolean
  midiInputs: MidiDeviceInfo[]
  midiOutputs: MidiDeviceInfo[]
  lastMidiActivity: MidiActivityEvent | null
  isRefreshingMidi: boolean
  midiRefreshNotice: string | null
  updateState: UpdateState
  onCheckForUpdates: () => void
  onDownloadUpdate: () => void
  onInstallUpdate: () => void
  onOpenGithubRepo: () => void
  onChangeLocale: (locale: Locale) => void
  onClose: () => void
  onSelectSongAndPlay: (songId: string) => void
  onOpenMidiFile: () => void
  onSelectTheme: (themeId: PianoThemeId) => void
  onToggleLabels: () => void
  onToggleUiElement: (key: keyof UiVisibilityConfig) => void
  onApplyUiPreset: (preset: 'clean' | 'full') => void
  onSelectSound: (soundId: PianoSoundId) => void
  onChangeReverbMix: (mix: number) => void
  onSelectAudioOutput: (deviceId: string) => void
  onTestInternalAudio: () => void
  onSetInternalOutputRole: (role: OutputRole) => void
  onSetMidiOutputRole: (deviceName: string, role: OutputRole) => void
  onTestMidiOutput: (outputId: string) => void
  onToggleSplitMidiChannels: () => void
  onApplyRoutingPreset: (preset: 'mac_only' | 'piano_speakers' | 'hybrid') => void
  onRefreshMidi: () => void
  onStartCalibration: () => void
  onResetCalibration: () => void
}

export function MenuModal({
  isOpen,
  initialTab = 'songs',
  locale,
  t,
  songs,
  currentSongId,
  themeId,
  showLabels,
  uiConfig,
  soundId,
  soundLoadStatus,
  reverbMix,
  audioOutputs,
  selectedAudioOutputId,
  internalOutputRole,
  midiOutputRoles,
  splitMidiChannelsByHand,
  keyRange,
  isCalibrated,
  midiInputs,
  midiOutputs,
  lastMidiActivity,
  isRefreshingMidi,
  midiRefreshNotice,
  updateState,
  onCheckForUpdates,
  onDownloadUpdate,
  onInstallUpdate,
  onOpenGithubRepo,
  onChangeLocale,
  onClose,
  onSelectSongAndPlay,
  onOpenMidiFile,
  onSelectTheme,
  onToggleLabels,
  onToggleUiElement,
  onApplyUiPreset,
  onSelectSound,
  onChangeReverbMix,
  onSelectAudioOutput,
  onTestInternalAudio,
  onSetInternalOutputRole,
  onSetMidiOutputRole,
  onTestMidiOutput,
  onToggleSplitMidiChannels,
  onApplyRoutingPreset,
  onRefreshMidi,
  onStartCalibration,
  onResetCalibration
}: MenuModalProps) {
  const [activeTab, setActiveTab] = useState<MenuTab>(initialTab)

  if (!isOpen) return null

  const roleOptions: Array<{ value: OutputRole; label: string }> = [
    { value: 'off', label: t.roleOff },
    { value: 'song', label: t.roleSong },
    { value: 'user', label: t.roleUser },
    { value: 'all', label: t.roleAll }
  ]

  const activeMidiOutCount = midiOutputs.filter(
    (o) => (midiOutputRoles[o.name] ?? 'off') !== 'off'
  ).length

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card menu-card" onClick={(e) => e.stopPropagation()}>
        <aside className="menu-sidebar">
          <div className="menu-brand">
            <span className="brand-dot" />
            <div>
              <div className="menu-brand-title">Chelsea</div>
              <div className="menu-brand-sub">
                {t.mainMenu} · v{updateState.currentVersion}
              </div>
            </div>
          </div>

          <nav className="menu-nav">
            <button
              className={`menu-nav-item ${activeTab === 'songs' ? 'active' : ''}`}
              onClick={() => setActiveTab('songs')}
            >
              <Music size={16} />
              <span>{t.tabSongs}</span>
            </button>
            <button
              className={`menu-nav-item ${activeTab === 'output' ? 'active' : ''}`}
              onClick={() => setActiveTab('output')}
            >
              <Volume2 size={16} />
              <span>{t.tabOutput}</span>
            </button>
            <button
              className={`menu-nav-item ${activeTab === 'styles' ? 'active' : ''}`}
              onClick={() => setActiveTab('styles')}
            >
              <Palette size={16} />
              <span>{t.tabStyles}</span>
            </button>
            <button
              className={`menu-nav-item ${activeTab === 'midi' ? 'active' : ''}`}
              onClick={() => setActiveTab('midi')}
            >
              <Piano size={16} />
              <span>{t.tabMidi}</span>
              {!isCalibrated && <span className="nav-dot-warn" />}
            </button>
            <button
              className={`menu-nav-item ${activeTab === 'controls' ? 'active' : ''}`}
              onClick={() => setActiveTab('controls')}
            >
              <Keyboard size={16} />
              <span>{t.tabControls}</span>
              {(updateState.status === 'available' || updateState.status === 'downloaded') && (
                <span className="nav-dot-warn" style={{ background: '#34d399' }} />
              )}
            </button>
          </nav>

          <div className="menu-lang-box">
            <div className="menu-lang-label">
              <Globe size={12} />
              <span>{t.languageLabel}</span>
            </div>
            <div className="segmented" style={{ width: '100%' }}>
              {SUPPORTED_LOCALES.map((loc) => (
                <button
                  key={loc.code}
                  style={{ flex: 1 }}
                  className={locale === loc.code ? 'active' : ''}
                  onClick={() => onChangeLocale(loc.code)}
                >
                  {loc.short}
                </button>
              ))}
            </div>
          </div>

          <div className="menu-sidebar-footer">
            <div className="menu-status-chip">
              <span className={`midi-dot ${midiInputs.length > 0 ? 'connected' : ''}`} />
              <span>
                {midiInputs.length > 0 ? midiInputs[0].name : t.midiNotConnected}
              </span>
            </div>
            <div className="menu-status-chip">
              <Headphones size={12} />
              <span>
                {activeMidiOutCount > 0
                  ? t.midiOutActive(activeMidiOutCount)
                  : t.sounds[soundId].name}
              </span>
            </div>
            <div className="menu-status-chip">
              <Sliders size={12} />
              <span>
                {isCalibrated
                  ? t.keysShort(
                      getKeyCount(keyRange),
                      midiToNoteName(keyRange.minMidi),
                      midiToNoteName(keyRange.maxMidi)
                    )
                  : t.notCalibrated}
              </span>
            </div>
          </div>
        </aside>

        <section className="menu-content">
          <div className="menu-content-header">
            <h2>
              {activeTab === 'songs' && t.headerSongs}
              {activeTab === 'output' && t.headerOutput}
              {activeTab === 'styles' && t.headerStyles}
              {activeTab === 'midi' && t.headerMidi}
              {activeTab === 'controls' && t.headerControls}
            </h2>
            <button className="btn btn-icon" onClick={onClose} title={t.closeMenuTitle}>
              <X size={16} />
            </button>
          </div>

          <div className="menu-scroll">
            {activeTab === 'songs' && (
              <div className="menu-section">
                <div className="section-actions-row">
                  <p className="section-hint">{t.songsHint}</p>
                  <button className="btn btn-primary" onClick={onOpenMidiFile}>
                    <FolderOpen size={14} />
                    <span>{t.openMidiFileBtn}</span>
                  </button>
                </div>

                <div className="song-grid">
                  {songs.map((song) => {
                    const active = song.id === currentSongId
                    return (
                      <div
                        key={song.id}
                        className={`song-card ${active ? 'active' : ''}`}
                        onClick={() => onSelectSongAndPlay(song.id)}
                      >
                        <div className="song-card-main">
                          <div className="song-card-title">{song.title}</div>
                          <div className="song-card-meta">
                            {song.composer} · {song.bpm} BPM · {formatTime(song.duration)} ·{' '}
                            {song.notes.length} {t.notesUnit}
                          </div>
                        </div>
                        <button
                          className={`btn ${active ? 'btn-primary' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectSongAndPlay(song.id)
                          }}
                        >
                          <Play size={13} />
                          <span>{active ? t.openBtn : t.selectBtn}</span>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {activeTab === 'output' && (
              <div className="menu-section">
                <div className="settings-box">
                  <div className="settings-box-header">
                    <div>
                      <h3>{t.outputTitle}</h3>
                      <p className="section-hint">{t.outputHint}</p>
                    </div>
                    <button
                      className="btn"
                      onClick={onRefreshMidi}
                      disabled={isRefreshingMidi}
                      title={t.refreshDevicesTitle}
                    >
                      <RefreshCw size={13} className={isRefreshingMidi ? 'spin' : ''} />
                      <span>{t.refresh}</span>
                    </button>
                  </div>

                  <div className="routing-presets">
                    <span className="section-hint">{t.quickPresets}</span>
                    <button
                      className="btn btn-sm"
                      onClick={() => onApplyRoutingPreset('mac_only')}
                    >
                      {t.presetMacOnly}
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => onApplyRoutingPreset('piano_speakers')}
                      disabled={midiOutputs.length === 0}
                    >
                      {t.presetPianoSpeakers(midiOutputs[0]?.name)}
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => onApplyRoutingPreset('hybrid')}
                      disabled={midiOutputs.length === 0}
                    >
                      {t.presetHybrid}
                    </button>
                  </div>

                  <div className="output-matrix">
                    <div
                      className={`output-device-row ${internalOutputRole !== 'off' ? 'active' : ''}`}
                    >
                      <div className="output-device-info">
                        <div className="output-device-title">
                          <span
                            className={`midi-dot ${internalOutputRole !== 'off' ? 'connected' : ''}`}
                          />
                          <strong>{t.internalPianoName}</strong>
                          <span className="pill-badge">{t.sounds[soundId].name}</span>
                        </div>
                        <div className="output-device-sub">{t.internalPianoSub}</div>
                      </div>

                      <div className="output-device-controls">
                        <div className="segmented">
                          {roleOptions.map((opt) => (
                            <button
                              key={opt.value}
                              className={internalOutputRole === opt.value ? 'active' : ''}
                              onClick={() => onSetInternalOutputRole(opt.value)}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <button
                          className="btn btn-sm"
                          onClick={onTestInternalAudio}
                          title={t.testInternalTitle}
                        >
                          {t.testBtn}
                        </button>
                      </div>
                    </div>

                    {midiOutputs.map((out) => {
                      const role = midiOutputRoles[out.name] ?? 'off'
                      return (
                        <div
                          key={out.id}
                          className={`output-device-row ${role !== 'off' ? 'active' : ''}`}
                        >
                          <div className="output-device-info">
                            <div className="output-device-title">
                              <span className={`midi-dot ${role !== 'off' ? 'connected' : ''}`} />
                              <strong>{out.name}</strong>
                              <span className="pill-badge midi">MIDI Out</span>
                            </div>
                            <div className="output-device-sub">
                              {out.manufacturer
                                ? `${out.manufacturer} · MIDI Out`
                                : t.externalMidiSub}
                            </div>
                          </div>

                          <div className="output-device-controls">
                            <div className="segmented">
                              {roleOptions.map((opt) => (
                                <button
                                  key={opt.value}
                                  className={role === opt.value ? 'active' : ''}
                                  onClick={() => onSetMidiOutputRole(out.name, opt.value)}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                            <button
                              className="btn btn-sm"
                              onClick={() => onTestMidiOutput(out.id)}
                              title={t.testMidiTitle(out.name)}
                            >
                              {t.testBtn}
                            </button>
                          </div>
                        </div>
                      )
                    })}

                    {midiOutputs.length === 0 && (
                      <div className="midi-device-row empty">
                        <span className="midi-dot" />
                        <span>{t.noMidiOutputsHint}</span>
                      </div>
                    )}
                  </div>

                  <label className="toggle-row" style={{ marginTop: 4 }}>
                    <input
                      type="checkbox"
                      checked={splitMidiChannelsByHand}
                      onChange={onToggleSplitMidiChannels}
                    />
                    <div>
                      <div className="toggle-title">{t.splitChannelsTitle}</div>
                      <div className="section-hint">{t.splitChannelsHint}</div>
                    </div>
                  </label>
                </div>

                <div className="settings-box">
                  <div className="settings-box-header">
                    <div>
                      <h3>{t.grandSoundsTitle}</h3>
                      <p className="section-hint">{t.grandSoundsHint}</p>
                    </div>
                    <div className="inline-actions">
                      {soundLoadStatus.soundId === soundId &&
                        soundLoadStatus.state === 'loading' && (
                          <span className="load-pill">
                            <Loader2 size={13} className="spin" />
                            {t.loadingPct(soundLoadStatus.progress)}
                          </span>
                        )}
                      {soundLoadStatus.soundId === soundId &&
                        soundLoadStatus.state === 'fallback' && (
                          <span className="load-pill warn">{t.offlineMode}</span>
                        )}
                      <button className="btn btn-primary btn-sm" onClick={onTestInternalAudio}>
                        <Volume2 size={13} />
                        <span>{t.listenChord}</span>
                      </button>
                    </div>
                  </div>

                  <div className="preset-grid">
                    {PIANO_SOUND_LIST.map((sound) => {
                      const selected = sound.id === soundId
                      const localized = t.sounds[sound.id]
                      return (
                        <button
                          key={sound.id}
                          className={`preset-card ${selected ? 'selected' : ''}`}
                          onClick={() => onSelectSound(sound.id)}
                        >
                          <div className="theme-card-name">
                            <span>{localized.name}</span>
                            {selected ? (
                              <Check size={14} className="accent-icon" />
                            ) : (
                              <span className="pill-badge">{localized.badge}</span>
                            )}
                          </div>
                          <div className="theme-card-desc">{localized.description}</div>
                        </button>
                      )
                    })}
                  </div>

                  <div className="audio-extras-row">
                    <div className="audio-extra-item">
                      <span>{t.hallReverb}</span>
                      <input
                        type="range"
                        className="range-slider"
                        min={0}
                        max={80}
                        value={Math.round(reverbMix * 100)}
                        onChange={(e) => onChangeReverbMix(Number(e.target.value) / 100)}
                        style={{ width: 110 }}
                      />
                      <span className="speed-badge">{Math.round(reverbMix * 100)}%</span>
                    </div>

                    {audioOutputs.length > 0 && (
                      <div className="audio-extra-item">
                        <span>{t.audioOutputLabel}</span>
                        <select
                          className="select-song"
                          value={selectedAudioOutputId}
                          onChange={(e) => onSelectAudioOutput(e.target.value)}
                          style={{ maxWidth: 220 }}
                        >
                          {audioOutputs.map((dev, i) => (
                            <option key={dev.deviceId} value={dev.deviceId}>
                              {dev.label || (i === 0 ? t.defaultAudioOutput : dev.deviceId)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'styles' && (
              <div className="menu-section">
                <h3 className="subsection-title">{t.visualStyleTitle}</h3>
                <div className="theme-grid">
                  {PIANO_THEME_LIST.map((theme) => {
                    const selected = theme.id === themeId
                    const localized = t.themes[theme.id]
                    return (
                      <button
                        key={theme.id}
                        className={`theme-card ${selected ? 'selected' : ''}`}
                        onClick={() => onSelectTheme(theme.id)}
                      >
                        <div
                          className="theme-preview"
                          style={{
                            background: `linear-gradient(180deg, ${theme.bgTop}, ${theme.bgBottom})`
                          }}
                        >
                          <div className="theme-preview-bars">
                            <span
                              style={{ background: theme.leftWhite, height: 26, left: '16%' }}
                            />
                            <span
                              style={{ background: theme.leftBlack, height: 18, left: '34%' }}
                            />
                            <span
                              style={{ background: theme.rightWhite, height: 32, left: '56%' }}
                            />
                            <span
                              style={{ background: theme.rightBlack, height: 22, left: '74%' }}
                            />
                          </div>
                          <div
                            className="theme-preview-keys"
                            style={{
                              borderTop: `2px solid ${theme.feltColor}`,
                              background: theme.whiteKeyTop
                            }}
                          >
                            <span style={{ background: theme.blackKeyTop, left: '14%' }} />
                            <span style={{ background: theme.blackKeyTop, left: '30%' }} />
                            <span style={{ background: theme.blackKeyTop, left: '58%' }} />
                            <span style={{ background: theme.blackKeyTop, left: '74%' }} />
                          </div>
                        </div>

                        <div className="theme-card-info">
                          <div className="theme-card-name">
                            <span>{localized.name}</span>
                            {selected && <Check size={14} className="accent-icon" />}
                          </div>
                          <div className="theme-card-desc">{localized.description}</div>
                        </div>
                      </button>
                    )
                  })}
                </div>

                <div className="settings-box" style={{ marginTop: 10 }}>
                  <div className="settings-box-header">
                    <div>
                      <h3>{t.uiVisibilityTitle}</h3>
                      <p className="section-hint">{t.uiVisibilityHint}</p>
                    </div>
                    <div className="inline-actions">
                      <button className="btn btn-sm" onClick={() => onApplyUiPreset('clean')}>
                        {t.uiPresetClean}
                      </button>
                      <button className="btn btn-sm" onClick={() => onApplyUiPreset('full')}>
                        {t.uiPresetFull}
                      </button>
                    </div>
                  </div>

                  <div className="ui-toggles-grid">
                    <label className="toggle-row" style={{ alignItems: 'center' }}>
                      <input type="checkbox" checked={showLabels} onChange={onToggleLabels} />
                      <span className="toggle-title">{t.noteLabelsTitle}</span>
                    </label>
                    <label className="toggle-row" style={{ alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={uiConfig.showPracticeControls}
                        onChange={() => onToggleUiElement('showPracticeControls')}
                      />
                      <span className="toggle-title">{t.togglePracticeControls}</span>
                    </label>
                    <label className="toggle-row" style={{ alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={uiConfig.showMetronome}
                        onChange={() => onToggleUiElement('showMetronome')}
                      />
                      <span className="toggle-title">{t.toggleMetronomeBar}</span>
                    </label>
                    <label className="toggle-row" style={{ alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={uiConfig.showSoundButton}
                        onChange={() => onToggleUiElement('showSoundButton')}
                      />
                      <span className="toggle-title">{t.toggleSoundBar}</span>
                    </label>
                    <label className="toggle-row" style={{ alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={uiConfig.showLoopControls}
                        onChange={() => onToggleUiElement('showLoopControls')}
                      />
                      <span className="toggle-title">{t.toggleLoopControls}</span>
                    </label>
                    <label className="toggle-row" style={{ alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={uiConfig.showSpeedControl}
                        onChange={() => onToggleUiElement('showSpeedControl')}
                      />
                      <span className="toggle-title">{t.toggleSpeedControl}</span>
                    </label>
                    <label className="toggle-row" style={{ alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={uiConfig.showNowPlaying}
                        onChange={() => onToggleUiElement('showNowPlaying')}
                      />
                      <span className="toggle-title">{t.toggleNowPlaying}</span>
                    </label>
                    <label className="toggle-row" style={{ alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={uiConfig.showStatusFooter}
                        onChange={() => onToggleUiElement('showStatusFooter')}
                      />
                      <span className="toggle-title">{t.toggleStatusFooter}</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'midi' && (
              <div className="menu-section">
                <div className="settings-box">
                  <div className="settings-box-header">
                    <div>
                      <h3>{t.midiInputTitle}</h3>
                      <p className="section-hint">{t.midiInputHint}</p>
                    </div>
                    <button
                      className="btn btn-primary"
                      onClick={onRefreshMidi}
                      disabled={isRefreshingMidi}
                    >
                      <RefreshCw size={14} className={isRefreshingMidi ? 'spin' : ''} />
                      <span>{t.refreshMidiBtn}</span>
                    </button>
                  </div>

                  <div className="midi-device-list">
                    {midiInputs.length > 0 ? (
                      midiInputs.map((d) => (
                        <div key={d.id} className="midi-device-row">
                          <span className="midi-dot connected" />
                          <strong>{d.name}</strong>
                          {d.manufacturer && (
                            <span className="muted-tag">{d.manufacturer}</span>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="midi-device-row empty">
                        <span className="midi-dot" />
                        <span>{t.noMidiInputs}</span>
                      </div>
                    )}
                  </div>

                  {midiRefreshNotice && (
                    <div className="midi-refresh-notice">{midiRefreshNotice}</div>
                  )}

                  {lastMidiActivity && (
                    <div className="midi-refresh-notice" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="pill-badge midi">
                        MIDI IN: {lastMidiActivity.noteName} (MIDI {lastMidiActivity.midi} · vel {lastMidiActivity.velocity})
                      </span>
                      <span className="section-hint">{lastMidiActivity.deviceName}</span>
                    </div>
                  )}
                </div>

                <div className="settings-box">
                  <div className="settings-box-header">
                    <div>
                      <h3>{t.calibrationSectionTitle}</h3>
                      <p className="section-hint">
                        {isCalibrated
                          ? t.calibrationDoneDesc(
                              getKeyCount(keyRange),
                              midiToNoteName(keyRange.minMidi),
                              midiToNoteName(keyRange.maxMidi)
                            )
                          : t.calibrationPendingDesc}
                      </p>
                    </div>
                    <div className="inline-actions">
                      <button className="btn btn-primary" onClick={onStartCalibration}>
                        <Piano size={14} />
                        <span>{isCalibrated ? t.recalibrateBtn : t.calibrateBtn}</span>
                      </button>
                      {isCalibrated && (
                        <button className="btn" onClick={onResetCalibration}>
                          {t.resetBtn}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'controls' && (
              <div className="menu-section">
                <div className="settings-box">
                  <div className="settings-box-header">
                    <div>
                      <h3>{t.updatesTitle}</h3>
                      <p className="section-hint">
                        {t.currentVersionLabel(updateState.currentVersion)}
                      </p>
                    </div>
                    <div className="inline-actions">
                      <button
                        className="btn btn-primary"
                        onClick={onCheckForUpdates}
                        disabled={
                          updateState.status === 'checking' ||
                          updateState.status === 'downloading'
                        }
                      >
                        <RefreshCw
                          size={14}
                          className={updateState.status === 'checking' ? 'spin' : ''}
                        />
                        <span>{t.checkUpdatesBtn}</span>
                      </button>
                      <button className="btn" onClick={onOpenGithubRepo}>
                        <ExternalLink size={13} />
                        <span>{t.openGithubRepo}</span>
                      </button>
                    </div>
                  </div>

                  {updateState.status === 'checking' && (
                    <div className="midi-refresh-notice">{t.checkingUpdates}</div>
                  )}
                  {updateState.status === 'not-available' && (
                    <div className="cal-success" style={{ padding: '8px 11px' }}>
                      <Check size={15} />
                      <span>{t.updateUpToDate}</span>
                    </div>
                  )}
                  {updateState.status === 'available' && updateState.latestVersion && (
                    <div className="cal-success" style={{ justifyContent: 'space-between' }}>
                      <span>{t.updateAvailable(updateState.latestVersion)}</span>
                      <button className="btn btn-primary btn-sm" onClick={onDownloadUpdate}>
                        <Download size={13} />
                        <span>{t.updateDownloadBtn}</span>
                      </button>
                    </div>
                  )}
                  {updateState.status === 'downloading' && (
                    <div className="midi-refresh-notice">
                      {t.updateDownloading(updateState.downloadProgress ?? 0)}
                    </div>
                  )}
                  {updateState.status === 'downloaded' && updateState.latestVersion && (
                    <div className="cal-success" style={{ justifyContent: 'space-between' }}>
                      <span>{t.updateDownloaded(updateState.latestVersion)}</span>
                      <button className="btn btn-primary btn-sm" onClick={onInstallUpdate}>
                        <span>{t.updateRestartInstallBtn}</span>
                      </button>
                    </div>
                  )}
                  {updateState.status === 'error' && updateState.errorMessage && (
                    <div className="cal-error">{t.updateError(updateState.errorMessage)}</div>
                  )}
                </div>

                <div className="settings-box">
                  <h3>{t.languageLabel}</h3>
                  <div className="cal-preset-buttons">
                    {SUPPORTED_LOCALES.map((loc) => (
                      <button
                        key={loc.code}
                        className={`btn ${locale === loc.code ? 'btn-primary' : ''}`}
                        onClick={() => onChangeLocale(loc.code)}
                      >
                        <Globe size={14} />
                        <span>{loc.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-box">
                  <h3>{t.shortcutsTitle}</h3>
                  <div className="shortcut-list">
                    <div><kbd>Space</kbd> — {t.shortcutSpace}</div>
                    <div><kbd>←</kbd> / <kbd>→</kbd> — {t.shortcutArrows}</div>
                    <div><kbd>Backspace</kbd> — {t.shortcutBackspace}</div>
                    <div><kbd>Esc</kbd> — {t.shortcutEsc}</div>
                    <div><kbd>F</kbd> — {t.shortcutFocus}</div>
                    <div><kbd>Z–M</kbd> / <kbd>Q–P</kbd> — {t.shortcutMacKeys}</div>
                    <div><kbd>[</kbd> / <kbd>]</kbd> — {t.shortcutOctave}</div>
                  </div>
                </div>

                <div className="settings-box">
                  <h3>{t.rolandGuideTitle}</h3>
                  <p className="section-hint" style={{ lineHeight: 1.6 }}>
                    {t.rolandGuideUsb}
                    <br />
                    {t.rolandGuideBle}
                    <br />
                    {t.rolandGuideDaw}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
