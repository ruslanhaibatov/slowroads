import { create } from 'zustand'
import { GameSettings, GameStats } from '@shared/types'
import { DEFAULT_SETTINGS } from '@/config/gameConfig'

type Screen = 'menu' | 'game'

interface GameStore {
  screen: Screen
  settings: GameSettings
  stats: GameStats
  paused: boolean
  hudVisible: boolean

  setScreen: (s: Screen) => void
  setSettings: (s: Partial<GameSettings>) => void
  setStats: (s: Partial<GameStats>) => void
  setPaused: (v: boolean) => void
  setHudVisible: (v: boolean) => void
  resetStats: () => void
}

const defaultStats: GameStats = {
  speed: 0,
  distance: 0,
  time: 0,
  maxSpeed: 0,
}

export const useGameStore = create<GameStore>((set) => ({
  screen: 'menu',
  settings: DEFAULT_SETTINGS,
  stats: defaultStats,
  paused: false,
  hudVisible: true,

  setScreen: (screen) => set({ screen }),
  setSettings: (s) => set((st) => ({ settings: { ...st.settings, ...s } })),
  setStats: (s) => set((st) => ({
    stats: {
      ...st.stats,
      ...s,
      maxSpeed: Math.max(st.stats.maxSpeed, s.speed ?? 0),
    },
  })),
  setPaused: (paused) => set({ paused }),
  setHudVisible: (hudVisible) => set({ hudVisible }),
  resetStats: () => set({ stats: defaultStats }),
}))
