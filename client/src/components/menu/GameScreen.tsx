import React, { useEffect, useRef, useState, useCallback } from 'react'
import { GameSettings, GameStats } from '@shared/types'
import { GameEngine } from '@/game/engine/GameEngine'
import HUD from '@/components/hud/HUD'
import PauseMenu from '@/components/ui/PauseMenu'
import styles from './GameScreen.module.css'

interface Props {
  settings: GameSettings
  onBack: () => void
}

const defaultStats: GameStats = { speed: 0, distance: 0, time: 0, maxSpeed: 0 }

export default function GameScreen({ settings, onBack }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  const [stats, setStats] = useState<GameStats>(defaultStats)
  const [paused, setPaused] = useState(false)
  const [hudVisible, setHudVisible] = useState(true)
  const [loading, setLoading] = useState(true)

  // Init engine
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const engine = new GameEngine(canvas, settings)
    engineRef.current = engine

    engine.onStats = (s) => setStats(prev => ({
      ...s,
      maxSpeed: Math.max(prev.maxSpeed, s.speed),
    }))

    engine.init().then(() => {
      setLoading(false)
      engine.start()
    })

    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  const handlePause = useCallback(() => {
    const next = !paused
    setPaused(next)
    engineRef.current?.setPaused(next)
  }, [paused])

  const handleResume = useCallback(() => {
    setPaused(false)
    engineRef.current?.setPaused(false)
  }, [])

  const handleBack = useCallback(() => {
    engineRef.current?.dispose()
    onBack()
  }, [onBack])

  // Global key bindings
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') handlePause()
      if (e.code === 'KeyH') setHudVisible(v => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handlePause])

  return (
    <div className={styles.root}>
      {/* Three.js canvas */}
      <canvas ref={canvasRef} className={styles.canvas} />

      {/* Loading screen */}
      {loading && (
        <div className={styles.loading}>
          <div className={styles.loadingInner}>
            <div className={styles.loadingSpinner} />
            <span className={styles.loadingText}>Generating world…</span>
          </div>
        </div>
      )}

      {/* HUD */}
      {!loading && (
        <HUD
          stats={stats}
          settings={settings}
          visible={hudVisible && !paused}
          onPause={handlePause}
          onBack={handleBack}
        />
      )}

      {/* Pause menu */}
      {paused && (
        <PauseMenu
          stats={stats}
          settings={settings}
          onResume={handleResume}
          onBack={handleBack}
        />
      )}
    </div>
  )
}
