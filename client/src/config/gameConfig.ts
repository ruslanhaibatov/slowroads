import { BiomeConfig, CarConfig, TimeOfDay } from '@shared/types'

export const CAR_CONFIGS: Record<string, CarConfig> = {
  sedan: {
    label: 'Sedan', emoji: '🚗', description: 'Balanced everyday car',
    maxSpeed: 33, acceleration: 12, braking: 20, handling: 0.7, mass: 1400,
    height: 0.32, wheelBase: 2.7, trackWidth: 1.6,
    colors: [0x2255cc, 0xcc3322, 0x228844, 0x222222, 0xdddddd],
  },
  suv: {
    label: 'SUV', emoji: '🚙', description: 'High-riding comfort',
    maxSpeed: 28, acceleration: 9, braking: 16, handling: 0.55, mass: 2000,
    height: 0.44, wheelBase: 2.9, trackWidth: 1.75,
    colors: [0xcc4422, 0x224488, 0x445533, 0x333333],
  },
  sports: {
    label: 'Sports', emoji: '🏎️', description: 'Low and fast',
    maxSpeed: 55, acceleration: 22, braking: 32, handling: 0.9, mass: 1100,
    height: 0.2, wheelBase: 2.5, trackWidth: 1.7,
    colors: [0xddcc00, 0xff2200, 0x0033cc, 0x111111],
  },
  truck: {
    label: 'Pickup', emoji: '🛻', description: 'Big and powerful',
    maxSpeed: 26, acceleration: 8, braking: 14, handling: 0.45, mass: 2400,
    height: 0.5, wheelBase: 3.2, trackWidth: 1.85,
    colors: [0x447744, 0x884422, 0x334466, 0x555555],
  },
  van: {
    label: 'Van', emoji: '🚐', description: 'Rolling home vibes',
    maxSpeed: 24, acceleration: 7, braking: 13, handling: 0.4, mass: 2600,
    height: 0.38, wheelBase: 3.0, trackWidth: 1.8,
    colors: [0xeeeedd, 0x8899aa, 0xcc8833],
  },
}

export const BIOME_CONFIGS: Record<string, BiomeConfig> = {
  forest: {
    label: 'Forest', emoji: '🌲', description: 'Ancient woodland paths',
    color: '#4c9b5e', roadWidth: 7.5, curviness: 0.55, hilliness: 0.38,
    treeDensity: 0.9, fogDistance: 600,
    terrainColor: { dawn: 0x3a5c3a, day: 0x2d5c2d, dusk: 0x3a4c3a, night: 0x0d1a0d },
    roadColor: 0x222222, grassColor: 0x2d6030,
  },
  mountains: {
    label: 'Mountains', emoji: '⛰️', description: 'Alpine roads through peaks',
    color: '#6b9bdf', roadWidth: 7.0, curviness: 0.65, hilliness: 0.85,
    treeDensity: 0.4, fogDistance: 800,
    terrainColor: { dawn: 0x6b7a8d, day: 0x7a9e8a, dusk: 0x7a6a5a, night: 0x1a2535 },
    roadColor: 0x2a2a2a, grassColor: 0x5a8858,
  },
  desert: {
    label: 'Desert', emoji: '🏜️', description: 'Sun-scorched endless dunes',
    color: '#d4a554', roadWidth: 9.0, curviness: 0.18, hilliness: 0.12,
    treeDensity: 0.08, fogDistance: 1200,
    terrainColor: { dawn: 0xc4824a, day: 0xd4a554, dusk: 0xcc6633, night: 0x2d2518 },
    roadColor: 0x3a3228, grassColor: 0xb8952a,
  },
  city: {
    label: 'City', emoji: '🌆', description: 'Glowing urban canyons',
    color: '#8b9cc4', roadWidth: 12.0, curviness: 0.35, hilliness: 0.04,
    treeDensity: 0.1, fogDistance: 400,
    terrainColor: { dawn: 0x2a2a35, day: 0x2a2a35, dusk: 0x1a1a28, night: 0x111118 },
    roadColor: 0x1e1e1e, grassColor: 0x333344,
  },
}

export const DEFAULT_SETTINGS = {
  biome: 'forest' as const,
  car: 'sedan' as const,
  timeOfDay: 'day' as const,
  weather: 'clear' as const,
  camera: 'follow' as const,
  quality: 'high' as const,
  fov: 70,
  showStats: true,
  musicVolume: 0.5,
}
