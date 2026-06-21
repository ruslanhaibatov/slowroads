import React from 'react'
import { GameStats, GameSettings } from '@shared/types'
import styles from './HUD.module.css'

interface Props {
  stats: GameStats
  settings: GameSettings
  visible: boolean
  onPause: () => void
  onBack: () => void
}

export default function HUD({ stats, settings, visible, onPause, onBack }: Props) {
  const speedKmh = Math.round(stats.speed)
  const dist = stats.distance < 1000
    ? `${Math.floor(stats.distance)} m`
    : `${(stats.distance / 1000).toFixed(2)} km`
  const elapsed = formatTime(stats.time)

  const biomeEmoji: Record<string, string> = {
    forest: '🌲', mountains: '⛰️', desert: '🏜️', city: '🌆',
  }
  const timeEmoji: Record<string, string> = {
    dawn: '🌅', day: '☀️', dusk: '🌇', night: '🌙',
  }
  const weatherEmoji: Record<string, string> = {
    clear: '🌤', cloudy: '☁️', foggy: '🌫', rain: '🌧', snow: '❄️',
  }

  return (
    <div className={`${styles.root} ${visible ? '' : styles.hidden}`}>
      {/* Top left — world badge */}
      <div className={styles.topLeft}>
        <div className={`${styles.badge} glass`}>
          {biomeEmoji[settings.biome]} {settings.biome.charAt(0).toUpperCase() + settings.biome.slice(1)}
          <span className={styles.sep}>·</span>
          {timeEmoji[settings.timeOfDay]}
          <span className={styles.sep}>·</span>
          {weatherEmoji[settings.weather]}
        </div>
      </div>

      {/* Top right — controls */}
      <div className={styles.topRight}>
        <IconButton title="Pause (Esc)" onClick={onPause}>⏸</IconButton>
        <IconButton title="Main Menu" onClick={onBack}>✕</IconButton>
      </div>

      {/* Bottom center — speedometer + stats */}
      <div className={styles.bottom}>
        <StatBox label="Distance" value={dist} />

        <div className={`${styles.speedBox} glass`}>
          <div className={styles.speedNumber}>{speedKmh}</div>
          <div className={styles.speedUnit}>km/h</div>
          {/* Speed bar */}
          <div className={styles.speedBarWrap}>
            <div
              className={styles.speedBarFill}
              style={{ width: `${Math.min(100, (speedKmh / 200) * 100)}%` }}
            />
          </div>
        </div>

        <StatBox label="Time" value={elapsed} />
      </div>

      {/* Bottom left — key hints */}
      <div className={styles.hints}>
        <span>↑↓←→ / WASD</span>
        <span>Space — brake</span>
        <span>C — camera</span>
        <span>H — hide HUD</span>
        <span>Esc — pause</span>
      </div>
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className={`${styles.statBox} glass`}>
      <div className={styles.statLabel}>{label}</div>
      <div className={styles.statValue}>{value}</div>
    </div>
  )
}

function IconButton({ title, onClick, children }: { title: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button className={`${styles.iconBtn} glass`} title={title} onClick={onClick}>
      {children}
    </button>
  )
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
