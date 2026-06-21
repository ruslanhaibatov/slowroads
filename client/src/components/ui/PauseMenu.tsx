import React from 'react'
import { GameStats, GameSettings } from '@shared/types'
import styles from './PauseMenu.module.css'

interface Props {
  stats: GameStats
  settings: GameSettings
  onResume: () => void
  onBack: () => void
}

export default function PauseMenu({ stats, settings, onResume, onBack }: Props) {
  const dist = stats.distance < 1000
    ? `${Math.floor(stats.distance)} m`
    : `${(stats.distance / 1000).toFixed(2)} km`

  return (
    <div className={styles.overlay}>
      <div className={`${styles.box} glass`}>
        <h2 className={styles.title}>Paused</h2>

        <div className={styles.rows}>
          <Row label="World"    value={settings.biome} />
          <Row label="Vehicle"  value={settings.car} />
          <Row label="Camera"   value={settings.camera} />
          <Row label="Time"     value={settings.timeOfDay} />
          <Row label="Weather"  value={settings.weather} />
          <Row label="Distance" value={dist} />
          <Row label="Top Speed" value={`${Math.round(stats.maxSpeed)} km/h`} />
        </div>

        <div className={styles.buttons}>
          <button className={`${styles.btn} ${styles.primary}`} onClick={onResume}>
            ▶ Resume
          </button>
          <button className={`${styles.btn} ${styles.secondary}`} onClick={onBack}>
            Main Menu
          </button>
        </div>

        <p className={styles.tip}>Press Esc to resume</p>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.row}>
      <span className={styles.rowLabel}>{label}</span>
      <span className={styles.rowValue}>{value}</span>
    </div>
  )
}
