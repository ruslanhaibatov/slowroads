export type BiomeType = 'mountains' | 'desert' | 'forest' | 'city'
export type CarType = 'sedan' | 'suv' | 'sports' | 'truck' | 'van'
export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night'
export type WeatherType = 'clear' | 'cloudy' | 'foggy' | 'rain' | 'snow'
export type CameraMode = 'follow' | 'hood' | 'orbit' | 'cinematic' | 'top'
export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra'

export interface GameSettings {
  biome: BiomeType
  car: CarType
  timeOfDay: TimeOfDay
  weather: WeatherType
  camera: CameraMode
  quality: QualityLevel
  fov: number
  showStats: boolean
  musicVolume: number
}

export interface CarConfig {
  label: string
  emoji: string
  description: string
  maxSpeed: number       // m/s
  acceleration: number   // m/s²
  braking: number        // m/s²
  handling: number       // 0..1
  mass: number           // kg
  height: number         // ride height
  wheelBase: number
  trackWidth: number
  colors: number[]
}

export interface BiomeConfig {
  label: string
  emoji: string
  description: string
  color: string
  roadWidth: number
  curviness: number      // 0..1
  hilliness: number      // 0..1
  treeDensity: number    // 0..1
  fogDistance: number
  terrainColor: Record<TimeOfDay, number>
  roadColor: number
  grassColor: number
}

export interface GameStats {
  speed: number          // km/h
  distance: number       // meters
  time: number           // seconds
  maxSpeed: number
}
