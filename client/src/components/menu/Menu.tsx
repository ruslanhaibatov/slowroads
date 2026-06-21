import React, { useState, useEffect, useRef } from 'react'
import { GameSettings, BiomeType, CarType, TimeOfDay, WeatherType, CameraMode, QualityLevel } from '@shared/types'
import { BIOME_CONFIGS, CAR_CONFIGS, DEFAULT_SETTINGS } from '@/config/gameConfig'
import styles from './Menu.module.css'

interface Props {
  onStart: (s: GameSettings) => void
}

type Tab = 'world' | 'vehicle' | 'settings'

export default function Menu({ onStart }: Props) {
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS)
  const [tab, setTab] = useState<Tab>('world')
  const [spotifyStatus, setSpotifyStatus] = useState<'idle' | 'connecting' | 'connected'>('idle')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)

  const set = <K extends keyof GameSettings>(k: K, v: GameSettings[K]) =>
    setSettings(s => ({ ...s, [k]: v }))

  // ── Animated background ───────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    let t = 0

    const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight }
    resize()
    window.addEventListener('resize', resize)

    const GRAD: Record<BiomeType, string[]> = {
      forest:    ['#020d02', '#0d2e0d', '#1a5228'],
      mountains: ['#080e1a', '#12274a', '#1e4a7a'],
      desert:    ['#150800', '#4a2010', '#c4622a'],
      city:      ['#04040e', '#0c0c24', '#181840'],
    }

    const draw = () => {
      t += 0.0018
      const w = canvas.width, h = canvas.height
      const [c1, c2, c3] = GRAD[settings.biome]
      const gr = ctx.createLinearGradient(0, 0, 0, h)
      gr.addColorStop(0, c1); gr.addColorStop(0.5, c2); gr.addColorStop(1, c3)
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h)

      // Road lines
      for (let i = 0; i < 2; i++) {
        const phase = (t * 0.6 + i * 0.5) % 1
        ctx.strokeStyle = `rgba(255,255,255,${0.06 - i * 0.02})`
        ctx.lineWidth = 1.2
        ctx.beginPath()
        const cx = w * 0.5 + Math.sin(t * 0.4 + i) * 40
        ctx.moveTo(cx + (Math.random() - 0.5) * 20, h)
        ctx.bezierCurveTo(
          cx - 60, h * 0.65,
          cx + 50, h * 0.32,
          cx + Math.sin(t * 0.7 + i) * 70, 0,
        )
        ctx.stroke()
      }

      // Floating particles
      for (let i = 0; i < 55; i++) {
        const x = (Math.sin(t * 0.25 + i * 2.44) * 0.5 + 0.5) * w
        const y = ((t * 0.035 + i * 0.0182) % 1) * h
        const a = 0.07 + Math.sin(t * 1.2 + i) * 0.035
        ctx.fillStyle = `rgba(180,210,255,${a})`
        ctx.beginPath()
        ctx.arc(x, y, 1.1, 0, Math.PI * 2)
        ctx.fill()
      }

      rafRef.current = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(rafRef.current); window.removeEventListener('resize', resize) }
  }, [settings.biome])

  const handleSpotify = () => {
    setSpotifyStatus('connecting')
    setTimeout(() => setSpotifyStatus('connected'), 1600)
  }

  const biomes = Object.keys(BIOME_CONFIGS) as BiomeType[]
  const cars   = Object.keys(CAR_CONFIGS)   as CarType[]

  return (
    <div className={styles.root}>
      <canvas ref={canvasRef} className={styles.bg} />

      <div className={styles.content}>
        {/* Header */}
        <header className={styles.header}>
          <span className={styles.eyebrow}>endless drive</span>
          <h1 className={styles.title}>SlowRoads</h1>
          <p className={styles.subtitle}>
            Procedurally generated roads. Drive forever. Just breathe.
          </p>
        </header>

        {/* Panel */}
        <div className={`${styles.panel} glass`}>
          {/* Tabs */}
          <div className={styles.tabs}>
            {(['world', 'vehicle', 'settings'] as Tab[]).map(t => (
              <button
                key={t}
                className={`${styles.tab} ${tab === t ? styles.tabActive : ''}`}
                onClick={() => setTab(t)}
              >
                {t === 'world' ? '🗺 World' : t === 'vehicle' ? '🚗 Vehicle' : '⚙️ Settings'}
              </button>
            ))}
          </div>

          <div className={styles.tabBody}>
            {/* WORLD */}
            {tab === 'world' && (
              <div className={styles.grid2}>
                {biomes.map(b => {
                  const bc = BIOME_CONFIGS[b]
                  return (
                    <button
                      key={b}
                      className={`${styles.card} ${settings.biome === b ? styles.cardActive : ''}`}
                      onClick={() => set('biome', b)}
                      style={{ '--card-color': bc.color } as React.CSSProperties}
                    >
                      <span className={styles.cardIcon}>{bc.emoji}</span>
                      <span className={styles.cardTitle}>{bc.label}</span>
                      <span className={styles.cardDesc}>{bc.description}</span>
                    </button>
                  )
                })}
              </div>
            )}

            {/* VEHICLE */}
            {tab === 'vehicle' && (
              <div className={styles.grid2}>
                {cars.map(c => {
                  const cc = CAR_CONFIGS[c]
                  const speedPips = Math.round(cc.maxSpeed / 11)
                  return (
                    <button
                      key={c}
                      className={`${styles.card} ${settings.car === c ? styles.cardActive : ''}`}
                      onClick={() => set('car', c)}
                    >
                      <span className={styles.cardIcon}>{cc.emoji}</span>
                      <span className={styles.cardTitle}>{cc.label}</span>
                      <span className={styles.cardDesc}>{cc.description}</span>
                      <div className={styles.speedBar}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <div key={i} className={`${styles.pip} ${i < speedPips ? styles.pipOn : ''}`} />
                        ))}
                        <span className={styles.speedLabel}>Top speed</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {/* SETTINGS */}
            {tab === 'settings' && (
              <div className={styles.settingsGrid}>
                <SettingRow label="Time of Day">
                  {(['dawn','day','dusk','night'] as TimeOfDay[]).map(v => (
                    <Chip key={v} active={settings.timeOfDay === v} onClick={() => set('timeOfDay', v)}>
                      {v === 'dawn' ? '🌅' : v === 'day' ? '☀️' : v === 'dusk' ? '🌇' : '🌙'} {v}
                    </Chip>
                  ))}
                </SettingRow>

                <SettingRow label="Weather">
                  {(['clear','cloudy','foggy','rain','snow'] as WeatherType[]).map(v => (
                    <Chip key={v} active={settings.weather === v} onClick={() => set('weather', v)}>
                      {{ clear:'🌤', cloudy:'☁️', foggy:'🌫', rain:'🌧', snow:'❄️' }[v]} {v}
                    </Chip>
                  ))}
                </SettingRow>

                <SettingRow label="Camera">
                  {(['follow','hood','orbit','cinematic','top'] as CameraMode[]).map(v => (
                    <Chip key={v} active={settings.camera === v} onClick={() => set('camera', v)}>
                      {v}
                    </Chip>
                  ))}
                </SettingRow>

                <SettingRow label="Graphics Quality">
                  {(['low','medium','high','ultra'] as QualityLevel[]).map(v => (
                    <Chip key={v} active={settings.quality === v} onClick={() => set('quality', v)}>
                      {v}
                    </Chip>
                  ))}
                </SettingRow>

                <SettingRow label="Field of View">
                  <div className={styles.sliderRow}>
                    <input
                      type="range" min={50} max={100} value={settings.fov}
                      onChange={e => set('fov', Number(e.target.value))}
                      className={styles.slider}
                    />
                    <span className={styles.sliderVal}>{settings.fov}°</span>
                  </div>
                </SettingRow>

                <SettingRow label="Music">
                  <button
                    className={`${styles.spotifyBtn} ${spotifyStatus === 'connected' ? styles.spotifyConnected : ''}`}
                    onClick={handleSpotify}
                  >
                    <SpotifyIcon />
                    {spotifyStatus === 'idle'       ? 'Connect Spotify'    :
                     spotifyStatus === 'connecting' ? 'Connecting…'        :
                                                      '✓ Spotify Connected'}
                  </button>
                </SettingRow>
              </div>
            )}
          </div>
        </div>

        {/* Start */}
        <button className={styles.startBtn} onClick={() => onStart(settings)}>
          Start Driving
        </button>

        <p className={styles.hint}>
          Arrow keys / WASD to drive &nbsp;·&nbsp; Space to brake &nbsp;·&nbsp; C to switch camera &nbsp;·&nbsp; Esc to pause
        </p>
      </div>
    </div>
  )
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="setting-row" style={{ marginBottom: 18 }}>
      <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 9 }}>
        {label}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {children}
      </div>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '7px 15px',
        background: active ? 'rgba(126,184,247,0.16)' : 'rgba(255,255,255,0.05)',
        border: `1px solid ${active ? 'rgba(126,184,247,0.65)' : 'rgba(255,255,255,0.09)'}`,
        borderRadius: 8, color: active ? '#fff' : 'rgba(255,255,255,0.45)',
        fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-body)',
        transition: 'all 0.15s', textTransform: 'capitalize',
      }}
    >
      {children}
    </button>
  )
}

function SpotifyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
    </svg>
  )
}
