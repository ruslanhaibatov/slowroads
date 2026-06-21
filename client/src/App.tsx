import React from 'react'
import { useGameStore } from '@/stores/gameStore'
import Menu from '@/components/menu/Menu'
import GameScreen from '@/components/menu/GameScreen'
import { GameSettings } from '@shared/types'

export default function App() {
  const { screen, setScreen, setSettings } = useGameStore()

  const handleStart = (s: GameSettings) => {
    setSettings(s)
    setScreen('game')
  }

  const handleBack = () => {
    setScreen('menu')
  }

  if (screen === 'game') {
    const settings = useGameStore.getState().settings
    return <GameScreen settings={settings} onBack={handleBack} />
  }

  return <Menu onStart={handleStart} />
}
