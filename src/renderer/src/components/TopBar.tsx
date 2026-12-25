import {
  ChevronDown,
  EyeOff,
  FolderOpen,
  HandMetal,
  Loader2,
  Lock,
  Menu,
  PauseCircle,
  Sparkles,
  Timer,
  Volume2
} from 'lucide-react'
import type { TranslationStrings } from '../core/i18n'
import type {
  PianoSoundId,
  PracticeMode,
  Song,
  SoundLoadStatus,
  UiVisibilityConfig
} from '../core/types'
import type { MenuTab } from './MenuModal'

interface TopBarProps {
  isMac: boolean
  songs: Song[]
  currentSongId: string
  practiceMode: PracticeMode
  waitMode: boolean
  metronomeEnabled: boolean
  metronomeActiveBeat: number
  metronomeBeatsPerMeasure: number
  isCalibrated: boolean
  soundId: PianoSoundId
  soundLoadStatus: SoundLoadStatus
  activeMidiOutCount: number
  uiConfig: UiVisibilityConfig
  t: TranslationStrings
  onOpenMenu: (tab?: MenuTab) => void
  onSelectSong: (songId: string) => void
  onOpenMidi: () => void
  onChangePracticeMode: (mode: PracticeMode) => void
  onToggleWaitMode: () => void
  onToggleMetronome: () => void
  onToggleMetronomePopover: () => void
  onEnterFocusMode: () => void
}

export function TopBar({
  isMac,
  songs,
  currentSongId,
  practiceMode,
  waitMode,
  metronomeEnabled,
  metronomeActiveBeat,
  metronomeBeatsPerMeasure,
  isCalibrated,
  soundId,
  soundLoadStatus,
  activeMidiOutCount,
  uiConfig,
  t,
  onOpenMenu,
  onSelectSong,
  onOpenMidi,
  onChangePracticeMode,
  onToggleWaitMode,
  onToggleMetronome,
  onToggleMetronomePopover,
  onEnterFocusMode
}: TopBarProps) {
  const isLoadingSound =
    soundLoadStatus.soundId === soundId && soundLoadStatus.state === 'loading'

  return (
    <header className={`top-bar ${isMac ? 'is-mac' : ''}`}>
      <div className="top-group">
        <button
          className="btn btn-menu"
          onClick={() => onOpenMenu('songs')}
          title={`${t.menu} (Esc)`}
        >
          <Menu size={15} />
          <span>{t.menu}</span>
        </button>

        <select
          className="select-song"
          value={currentSongId}
          onChange={(e) => onSelectSong(e.target.value)}
          title={t.selectSongTitle}
        >
          {songs.map((song) => (
            <option key={song.id} value={song.id}>
              {song.source === 'demo' ? '♪ ' : 'MIDI: '}
              {song.title}
            </option>
          ))}
        </select>

        <button className="btn btn-icon" onClick={onOpenMidi} title={t.openMidiTitle}>
          <FolderOpen size={15} />
        </button>
      </div>

      <div className="top-group">
        {uiConfig.showPracticeControls && (
          <>
            <div
              className="segmented"
              title={isCalibrated ? t.practiceTooltipReady : t.practiceTooltipLocked}
            >
              <button
                className={practiceMode === 'watch' ? 'active' : ''}
                onClick={() => onChangePracticeMode('watch')}
              >
                {t.watch}
              </button>
              <button
                className={practiceMode === 'right' ? 'active-right' : ''}
                onClick={() => onChangePracticeMode('right')}
              >
                {!isCalibrated && <Lock size={11} style={{ marginRight: 4, opacity: 0.75 }} />}
                {t.rightHand}
              </button>
              <button
                className={practiceMode === 'left' ? 'active-left' : ''}
                onClick={() => onChangePracticeMode('left')}
              >
                {!isCalibrated && <Lock size={11} style={{ marginRight: 4, opacity: 0.75 }} />}
                {t.leftHand}
              </button>
              <button
                className={practiceMode === 'both' ? 'active' : ''}
                onClick={() => onChangePracticeMode('both')}
              >
                {!isCalibrated ? (
                  <Lock size={11} style={{ marginRight: 4, opacity: 0.75 }} />
                ) : (
                  <HandMetal size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                )}
                {t.bothHands}
              </button>
              <button
                className={practiceMode === 'freeplay' ? 'active-free' : ''}
                onClick={() => onChangePracticeMode('freeplay')}
                title={t.freePlayTitle}
              >
                {!isCalibrated ? (
                  <Lock size={11} style={{ marginRight: 4, opacity: 0.75 }} />
                ) : (
                  <Sparkles size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                )}
                {t.freePlay}
              </button>
            </div>

            {practiceMode !== 'watch' && practiceMode !== 'freeplay' && (
              <button
                className={`btn ${waitMode ? 'btn-active-rose' : ''}`}
                onClick={onToggleWaitMode}
                title={t.waitNoteTitle}
              >
                <PauseCircle size={14} />
                <span>{t.waitNote}</span>
              </button>
            )}
          </>
        )}

        {uiConfig.showMetronome && (
          <div className={`metronome-split ${metronomeEnabled ? 'active' : ''}`}>
            <button
              className="metronome-main-btn"
              onClick={onToggleMetronome}
              title={t.metronomeTitle}
            >
              <Timer size={14} />
              <span>{t.metronome}</span>
              {metronomeEnabled && (
                <span className="mini-beats">
                  {Array.from({ length: Math.min(6, metronomeBeatsPerMeasure) }).map((_, i) => (
                    <span
                      key={i}
                      className={`mini-beat-dot ${i === 0 ? 'accent' : ''} ${
                        metronomeActiveBeat === i ? 'lit' : ''
                      }`}
                    />
                  ))}
                </span>
              )}
            </button>
            <button
              className="metronome-caret-btn"
              onClick={(e) => {
                e.stopPropagation()
                onToggleMetronomePopover()
              }}
              title={t.metronomeTitle}
            >
              <ChevronDown size={13} />
            </button>
          </div>
        )}

        {uiConfig.showSoundButton && (
          <button
            className={`btn ${activeMidiOutCount > 0 ? 'btn-active-green' : ''}`}
            onClick={() => onOpenMenu('output')}
            title={`${t.soundOutput}: ${t.sounds[soundId].name}`}
          >
            {isLoadingSound ? <Loader2 size={14} className="spin" /> : <Volume2 size={14} />}
            <span>
              {isLoadingSound
                ? t.pianoLoading(soundLoadStatus.progress)
                : activeMidiOutCount > 0
                  ? t.outputMidiCount(activeMidiOutCount)
                  : t.soundOutput}
            </span>
          </button>
        )}

        <button
          className="btn btn-icon"
          onClick={onEnterFocusMode}
          title={t.focusModeTitle}
        >
          <EyeOff size={15} />
        </button>
      </div>
    </header>
  )
}
