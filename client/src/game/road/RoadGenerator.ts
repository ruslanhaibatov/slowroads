import * as THREE from 'three'
import { BiomeType } from '@shared/types'
import { catmullRom, catmullRomTangent, seededRandom } from '@/utils/mathUtils'
import { BIOME_CONFIGS } from '@/config/gameConfig'

export interface RoadPoint {
  position: THREE.Vector3
  tangent: THREE.Vector3
  normal: THREE.Vector3    // horizontal normal (left/right)
  binormal: THREE.Vector3  // up normal
  width: number
  distanceFromStart: number
}

export class RoadGenerator {
  private biome: BiomeType
  private cfg = BIOME_CONFIGS
  private ctrlPts: THREE.Vector3[] = []
  public points: RoadPoint[] = []
  private rng: () => number
  private totalDistance = 0
  private seedValue: number

  // Biome road params
  private curviness: number
  private hilliness: number
  private roadWidth: number
  private stepLen = 45

  constructor(biome: BiomeType, seed?: number) {
    this.biome = biome
    this.seedValue = seed ?? (Math.random() * 999999) | 0
    this.rng = seededRandom(this.seedValue)
    const bc = BIOME_CONFIGS[biome]
    this.curviness = bc.curviness
    this.hilliness = bc.hilliness
    this.roadWidth = bc.roadWidth
    this.bootstrap()
  }

  private bootstrap() {
    // Seed initial control points going forward (negative Z = forward in Three.js)
    this.ctrlPts.push(
      new THREE.Vector3(0, 0, 20),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -30),
    )
    for (let i = 0; i < 120; i++) this.addCtrl()
  }

  private addCtrl() {
    const n = this.ctrlPts.length
    const last = this.ctrlPts[n - 1]
    const prev = this.ctrlPts[n - 2] ?? last
    const dir = new THREE.Vector3().subVectors(last, prev).normalize()

    const turnAngle = (this.rng() - 0.5) * 2 * this.curviness * Math.PI * 0.35
    const cosA = Math.cos(turnAngle), sinA = Math.sin(turnAngle)
    const nx = dir.x * cosA - dir.z * sinA
    const nz = dir.x * sinA + dir.z * cosA

    const len = this.stepLen * (0.8 + this.rng() * 0.4)
    const hillY = (this.rng() - 0.5) * 2 * this.hilliness * 18

    this.ctrlPts.push(new THREE.Vector3(
      last.x + nx * len,
      Math.max(-30, Math.min(60, last.y + hillY)),
      last.z + nz * len,
    ))
  }

  /** Generate N road points starting from control index offset */
  generate(count = 400, ctrlOffset = 0): RoadPoint[] {
    const pts: RoadPoint[] = []
    const pointsPerCtrl = 20

    for (let i = 0; i < count; i++) {
      const globalT = ctrlOffset + i / pointsPerCtrl
      const ci = Math.floor(globalT)
      const lt = globalT - ci

      while (ci + 4 >= this.ctrlPts.length) this.addCtrl()

      const p0 = this.ctrlPts[Math.max(0, ci - 1)]
      const p1 = this.ctrlPts[ci]
      const p2 = this.ctrlPts[Math.min(this.ctrlPts.length - 1, ci + 1)]
      const p3 = this.ctrlPts[Math.min(this.ctrlPts.length - 1, ci + 2)]

      const position = catmullRom(p0, p1, p2, p3, lt)
      const tangent = catmullRomTangent(p0, p1, p2, p3, lt)

      // Frenet frame
      const worldUp = new THREE.Vector3(0, 1, 0)
      const normal = new THREE.Vector3().crossVectors(worldUp, tangent).normalize()
      const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize()

      const prev = pts[pts.length - 1]
      const segDist = prev ? position.distanceTo(prev.position) : 0
      this.totalDistance += segDist

      pts.push({ position, tangent, normal, binormal, width: this.roadWidth, distanceFromStart: this.totalDistance })
    }

    this.points.push(...pts)
    return pts
  }

  /** Extend road when car gets close to end */
  extendIfNeeded(carPos: THREE.Vector3): RoadPoint[] | null {
    const last = this.points[this.points.length - 1]
    if (!last) return null
    if (carPos.distanceTo(last.position) < 800) {
      const ctrlOffset = this.points.length / 20
      return this.generate(120, ctrlOffset)
    }
    return null
  }

  getTotalDistance() { return this.totalDistance }
  getSeed() { return this.seedValue }
}
