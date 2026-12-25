import { Award, CheckCircle2, Flame, Music, RotateCcw, Star, X, XCircle } from 'lucide-react'
import type { TranslationStrings } from '../core/i18n'
import type { PerformanceGrade, PracticeResult } from '../core/types'

interface ResultsModalProps {
  result: PracticeResult | null
  t: TranslationStrings
  onPlayAgain: () => void
  onChooseSong: () => void
  onClose: () => void
}

function getGradeSubtitle(grade: PerformanceGrade, t: TranslationStrings): string {
  switch (grade) {
    case 'S':
      return t.resultsSubtitleS
    case 'A':
      return t.resultsSubtitleA
    case 'B':
      return t.resultsSubtitleB
    case 'C':
      return t.resultsSubtitleC
    default:
      return t.resultsSubtitleD
  }
}

export function ResultsModal({
  result,
  t,
  onPlayAgain,
  onChooseSong,
  onClose
}: ResultsModalProps) {
  if (!result) return null

  const modeLabel =
    result.practiceMode === 'right'
      ? t.rightHand
      : result.practiceMode === 'left'
        ? t.leftHand
        : t.bothHands

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card results-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Award size={20} className="accent-icon" />
            <div>
              <h2>{t.resultsTitle}</h2>
              <p className="modal-subtitle">
                {result.songTitle}
                {result.songComposer ? ` · ${result.songComposer}` : ''} · {modeLabel} ·{' '}
                {Math.round(result.speed * 100)}%
              </p>
            </div>
          </div>
          <button className="btn btn-icon" onClick={onClose} title={t.resultsClose}>
            <X size={16} />
          </button>
        </div>

        <div className="results-hero">
          <div className={`grade-badge grade-${result.grade.toLowerCase()}`}>
            {result.grade}
          </div>
          <div className="results-hero-meta">
            <div className="results-stars" aria-label={`${result.stars} / 3`}>
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  size={24}
                  className={n <= result.stars ? 'star-filled' : 'star-empty'}
                  fill={n <= result.stars ? 'currentColor' : 'none'}
                />
              ))}
            </div>
            <div className="results-accuracy-big">
              {result.accuracy}% <span>{t.resultsAccuracy}</span>
            </div>
            <p className="results-message">{getGradeSubtitle(result.grade, t)}</p>
          </div>
        </div>

        <div className="results-progress-bar">
          <div
            className="results-progress-fill"
            style={{ width: `${Math.max(4, result.accuracy)}%` }}
          />
        </div>

        <div className="results-stats-grid">
          <div className="stat-box good">
            <div className="stat-box-head">
              <CheckCircle2 size={15} />
              <span>{t.resultsHits}</span>
            </div>
            <div className="stat-box-value">
              {result.hitNotes} <small>/ {result.totalPracticeNotes}</small>
            </div>
          </div>

          <div className="stat-box bad">
            <div className="stat-box-head">
              <XCircle size={15} />
              <span>{t.resultsMistakes}</span>
            </div>
            <div className="stat-box-value">{result.mistakeNotes}</div>
          </div>

          <div className="stat-box neutral">
            <div className="stat-box-head">
              <Flame size={15} />
              <span>{t.resultsBestStreak}</span>
            </div>
            <div className="stat-box-value">{result.bestStreak}</div>
          </div>

          {result.missedNotes > 0 && (
            <div className="stat-box warn">
              <div className="stat-box-head">
                <XCircle size={15} />
                <span>{t.resultsMissed}</span>
              </div>
              <div className="stat-box-value">{result.missedNotes}</div>
            </div>
          )}
        </div>

        <div className="modal-footer-row">
          <button className="btn" onClick={onChooseSong}>
            <Music size={14} />
            <span>{t.resultsChooseSong}</span>
          </button>
          <div className="inline-actions">
            <button className="btn" onClick={onClose}>
              {t.resultsClose}
            </button>
            <button className="btn btn-primary" onClick={onPlayAgain}>
              <RotateCcw size={14} />
              <span>{t.resultsPlayAgain}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
