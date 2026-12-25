import type { PianoSoundId, PianoThemeId } from './types'

export interface PianoTheme {
  id: PianoThemeId
  name: string
  description: string
  bgTop: string
  bgBottom: string
  laneBlack: string
  octaveLine: string
  beatLine: string
  measureLine: string
  rightWhite: string
  rightWhiteBorder: string
  rightBlack: string
  rightBlackBorder: string
  leftWhite: string
  leftWhiteBorder: string
  leftBlack: string
  leftBlackBorder: string
  userActive: string
  userActiveDark: string
  waitGlow: string
  whiteKeyTop: string
  whiteKeyBottom: string
  whiteKeyBorder: string
  blackKeyTop: string
  blackKeyBottom: string
  feltColor: string
  keyboardRail: string
  hitLineColor: string
  labelOnNote: string
  isLight: boolean
  sakuraPetals?: boolean
}

export const PIANO_THEMES: Record<PianoThemeId, PianoTheme> = {
  april_lie: {
    id: 'april_lie',
    name: 'Твоя апрельская ложь',
    description: 'Весенняя сакура, апрельское небо и тёплый солнечный свет',
    bgTop: '#fff4f8',
    bgBottom: '#eaf3ff',
    laneBlack: 'rgba(131, 88, 128, 0.065)',
    octaveLine: 'rgba(147, 112, 160, 0.17)',
    beatLine: 'rgba(147, 112, 160, 0.08)',
    measureLine: 'rgba(147, 112, 160, 0.2)',
    rightWhite: '#f472b6',
    rightWhiteBorder: '#fbcfe8',
    rightBlack: '#db2777',
    rightBlackBorder: '#f9a8d4',
    leftWhite: '#38bdf8',
    leftWhiteBorder: '#bae6fd',
    leftBlack: '#0284c7',
    leftBlackBorder: '#7dd3fc',
    userActive: '#fbbf24',
    userActiveDark: '#d97706',
    waitGlow: '#e11d48',
    whiteKeyTop: '#ffffff',
    whiteKeyBottom: '#fdf4f7',
    whiteKeyBorder: '#d8c8d6',
    blackKeyTop: '#262335',
    blackKeyBottom: '#14121f',
    feltColor: '#ec4899',
    keyboardRail: '#e8d9e6',
    hitLineColor: 'rgba(244, 114, 182, 0.42)',
    labelOnNote: 'rgba(30, 20, 38, 0.92)',
    isLight: true,
    sakuraPetals: true
  },
  neon: {
    id: 'neon',
    name: 'Ночная студия',
    description: 'Глубокий тёмный фон с голубыми и изумрудными нотами',
    bgTop: '#080c14',
    bgBottom: '#0f1624',
    laneBlack: 'rgba(0, 0, 0, 0.24)',
    octaveLine: 'rgba(148, 163, 184, 0.14)',
    beatLine: 'rgba(148, 163, 184, 0.07)',
    measureLine: 'rgba(148, 163, 184, 0.18)',
    rightWhite: '#38bdf8',
    rightWhiteBorder: '#7dd3fc',
    rightBlack: '#0284c7',
    rightBlackBorder: '#38bdf8',
    leftWhite: '#34d399',
    leftWhiteBorder: '#6ee7b7',
    leftBlack: '#059669',
    leftBlackBorder: '#34d399',
    userActive: '#fbbf24',
    userActiveDark: '#d97706',
    waitGlow: '#f43f5e',
    whiteKeyTop: '#f8fafc',
    whiteKeyBottom: '#e2e8f0',
    whiteKeyBorder: '#94a3b8',
    blackKeyTop: '#1e293b',
    blackKeyBottom: '#020617',
    feltColor: '#7f1d1d',
    keyboardRail: '#070a10',
    hitLineColor: 'rgba(56, 189, 248, 0.35)',
    labelOnNote: 'rgba(8, 12, 20, 0.9)',
    isLight: false
  },
  synthesia: {
    id: 'synthesia',
    name: 'Synthesia Классика',
    description: 'Знакомый зелёный и синий контраст на графитовом фоне',
    bgTop: '#16181d',
    bgBottom: '#1f232b',
    laneBlack: 'rgba(0, 0, 0, 0.22)',
    octaveLine: 'rgba(255, 255, 255, 0.12)',
    beatLine: 'rgba(255, 255, 255, 0.06)',
    measureLine: 'rgba(255, 255, 255, 0.16)',
    rightWhite: '#84cc16',
    rightWhiteBorder: '#bef264',
    rightBlack: '#4d7c0f',
    rightBlackBorder: '#84cc16',
    leftWhite: '#3b82f6',
    leftWhiteBorder: '#93c5fd',
    leftBlack: '#1d4ed8',
    leftBlackBorder: '#60a5fa',
    userActive: '#f59e0b',
    userActiveDark: '#b45309',
    waitGlow: '#ef4444',
    whiteKeyTop: '#ffffff',
    whiteKeyBottom: '#e5e7eb',
    whiteKeyBorder: '#9ca3af',
    blackKeyTop: '#27272a',
    blackKeyBottom: '#09090b',
    feltColor: '#991b1b',
    keyboardRail: '#111318',
    hitLineColor: 'rgba(132, 204, 22, 0.35)',
    labelOnNote: 'rgba(15, 23, 42, 0.92)',
    isLight: false
  },
  grand: {
    id: 'grand',
    name: 'Концертный рояль',
    description: 'Тёплое красное дерево, золотые ноты и слоновая кость',
    bgTop: '#160f0c',
    bgBottom: '#241712',
    laneBlack: 'rgba(0, 0, 0, 0.28)',
    octaveLine: 'rgba(245, 198, 130, 0.14)',
    beatLine: 'rgba(245, 198, 130, 0.06)',
    measureLine: 'rgba(245, 198, 130, 0.18)',
    rightWhite: '#f59e0b',
    rightWhiteBorder: '#fde68a',
    rightBlack: '#b45309',
    rightBlackBorder: '#fbbf24',
    leftWhite: '#fb7185',
    leftWhiteBorder: '#fecdd3',
    leftBlack: '#be123c',
    leftBlackBorder: '#fda4af',
    userActive: '#38bdf8',
    userActiveDark: '#0369a1',
    waitGlow: '#facc15',
    whiteKeyTop: '#fffbeb',
    whiteKeyBottom: '#f3ead3',
    whiteKeyBorder: '#b8a98a',
    blackKeyTop: '#29201b',
    blackKeyBottom: '#0c0806',
    feltColor: '#7c1414',
    keyboardRail: '#140c09',
    hitLineColor: 'rgba(245, 158, 11, 0.42)',
    labelOnNote: 'rgba(28, 18, 12, 0.92)',
    isLight: false
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Неон Киберпанк',
    description: 'Яркая маджента и электрический циан в стиле Synthwave',
    bgTop: '#0b0518',
    bgBottom: '#180a2e',
    laneBlack: 'rgba(0, 0, 0, 0.3)',
    octaveLine: 'rgba(232, 121, 249, 0.18)',
    beatLine: 'rgba(192, 132, 252, 0.08)',
    measureLine: 'rgba(232, 121, 249, 0.22)',
    rightWhite: '#ec4899',
    rightWhiteBorder: '#f9a8d4',
    rightBlack: '#be185d',
    rightBlackBorder: '#f472b6',
    leftWhite: '#22d3ee',
    leftWhiteBorder: '#a5f3fc',
    leftBlack: '#0891b2',
    leftBlackBorder: '#67e8f9',
    userActive: '#facc15',
    userActiveDark: '#ca8a04',
    waitGlow: '#ffffff',
    whiteKeyTop: '#f5f3ff',
    whiteKeyBottom: '#ddd6fe',
    whiteKeyBorder: '#8b5cf6',
    blackKeyTop: '#2e1065',
    blackKeyBottom: '#0f0524',
    feltColor: '#db2777',
    keyboardRail: '#090314',
    hitLineColor: 'rgba(236, 72, 153, 0.5)',
    labelOnNote: 'rgba(15, 5, 30, 0.92)',
    isLight: false
  },
  light: {
    id: 'light',
    name: 'Светлая студия',
    description: 'Минималистичная светлая тема для дневных занятий',
    bgTop: '#f1f5f9',
    bgBottom: '#e2e8f0',
    laneBlack: 'rgba(15, 23, 42, 0.06)',
    octaveLine: 'rgba(15, 23, 42, 0.14)',
    beatLine: 'rgba(15, 23, 42, 0.06)',
    measureLine: 'rgba(15, 23, 42, 0.16)',
    rightWhite: '#0284c7',
    rightWhiteBorder: '#38bdf8',
    rightBlack: '#0369a1',
    rightBlackBorder: '#0ea5e9',
    leftWhite: '#059669',
    leftWhiteBorder: '#34d399',
    leftBlack: '#047857',
    leftBlackBorder: '#10b981',
    userActive: '#f59e0b',
    userActiveDark: '#d97706',
    waitGlow: '#e11d48',
    whiteKeyTop: '#ffffff',
    whiteKeyBottom: '#f1f5f9',
    whiteKeyBorder: '#cbd5e1',
    blackKeyTop: '#334155',
    blackKeyBottom: '#0f172a',
    feltColor: '#b91c1c',
    keyboardRail: '#cbd5e1',
    hitLineColor: 'rgba(2, 132, 199, 0.3)',
    labelOnNote: 'rgba(255, 255, 255, 0.95)',
    isLight: true
  }
}

export const PIANO_THEME_LIST: PianoTheme[] = Object.values(PIANO_THEMES)

export interface PianoSoundOption {
  id: PianoSoundId
  name: string
  badge: string
  description: string
  sampled: boolean
}

export const PIANO_SOUNDS: Record<PianoSoundId, PianoSoundOption> = {
  steinway_grand: {
    id: 'steinway_grand',
    name: 'Steinway Concert Grand',
    badge: 'Живые сэмплы',
    description: 'Многослойный концертный рояль с глубоким басом и богатыми обертонами',
    sampled: true
  },
  acoustic_grand: {
    id: 'acoustic_grand',
    name: 'Classic Acoustic Grand',
    badge: 'Живые сэмплы',
    description: 'Тёплый классический салонный рояль (MusyngKite) для романтики и этюдов',
    sampled: true
  },
  bright_grand: {
    id: 'bright_grand',
    name: 'Stage Bright Grand',
    badge: 'Живые сэмплы',
    description: 'Яркий концертный рояль с чёткой атакой для быстрых пассажей и современной музыки',
    sampled: true
  },
  yamaha_cp80: {
    id: 'yamaha_cp80',
    name: 'Yamaha CP-80 Electric Grand',
    badge: 'Живые сэмплы',
    description: 'Легендарный струнный электророяль с хрустальным верхним регистром',
    sampled: true
  },
  wurlitzer: {
    id: 'wurlitzer',
    name: 'Wurlitzer EP200',
    badge: 'Живые сэмплы',
    description: 'Мягкое винтажное электропиано для джаза, лоу-фая и спокойных занятий',
    sampled: true
  },
  warm_felt: {
    id: 'warm_felt',
    name: 'Камерный Felt Piano',
    badge: '100% офлайн',
    description: 'Мягкий приглушённый рояль с реверберацией зала — работает мгновенно без интернета',
    sampled: false
  }
}

export const PIANO_SOUND_LIST: PianoSoundOption[] = Object.values(PIANO_SOUNDS)
