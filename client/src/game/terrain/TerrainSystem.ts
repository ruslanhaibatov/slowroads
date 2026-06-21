import * as THREE from 'three'
import { RoadPoint } from '@/game/road/RoadGenerator'
import { BiomeType, TimeOfDay } from '@shared/types'
import { BIOME_CONFIGS } from '@/config/gameConfig'
import { getTerrainHeight, fbm } from '@/utils/mathUtils'

export class TerrainSystem {
  private scene: THREE.Scene
  private biome: BiomeType
  private timeOfDay: TimeOfDay
  private chunks: Map<string, THREE.Mesh> = new Map()
  private mat: THREE.MeshStandardMaterial
  private rockMat: THREE.MeshStandardMaterial
  private sandMat: THREE.MeshStandardMaterial
  private hilliness: number
  private biomeOffset: number

  constructor(scene: THREE.Scene, biome: BiomeType, timeOfDay: TimeOfDay, seed = 0) {
    this.scene = scene
    this.biome = biome
    this.timeOfDay = timeOfDay
    this.hilliness = BIOME_CONFIGS[biome].hilliness
    this.biomeOffset = seed * 0.001
    this.mat = this.buildMat()
    this.rockMat = new THREE.MeshStandardMaterial({ color: 0x7a7a8a, roughness: 0.9 })
    this.sandMat = new THREE.MeshStandardMaterial({ color: 0xc8a86e, roughness: 1.0 })
  }

  private buildMat(): THREE.MeshStandardMaterial {
    const bc = BIOME_CONFIGS[this.biome]
    const col = bc.terrainColor[this.timeOfDay]
    return new THREE.MeshStandardMaterial({
      color: col,
      roughness: 1.0,
      metalness: 0.0,
    })
  }

  /** Build terrain strips along road points */
  buildAlongRoad(points: RoadPoint[]) {
    if (points.length < 2) return

    const SPREAD = 90     // terrain extends this far each side of road
    const STEPS = 12      // lateral subdivisions per side

    const positions: number[] = []
    const normals: number[] = []
    const uvs: number[] = []
    const indices: number[] = []
    const colors: number[] = []

    const bc = BIOME_CONFIGS[this.biome]
    const baseCol = new THREE.Color(bc.terrainColor[this.timeOfDay])
    const darkCol = baseCol.clone().multiplyScalar(0.55)
    const lightCol = baseCol.clone().multiplyScalar(1.25)

    let vi = 0

    for (let i = 0; i < points.length; i++) {
      const p = points[i]

      for (let side = -1; side <= 1; side += 2) {
        for (let s = 0; s <= STEPS; s++) {
          const t = s / STEPS
          const dist = (p.width / 2 + 0.5) + t * SPREAD

          const worldX = p.position.x + p.normal.x * side * dist
          const worldZ = p.position.z + p.normal.z * side * dist

          // Terrain height from noise — blends with road height near road
          const noiseH = getTerrainHeight(worldX, worldZ, this.hilliness, this.biomeOffset)
          const roadBlend = Math.min(1, t * 2.5) // smooth blend away from road edge
          const roadH = p.position.y - 0.3
          const finalH = roadH + (noiseH - roadH) * roadBlend

          // Vertex color for variety
          const heightFactor = (finalH + 30) / 90
          const col = new THREE.Color().lerpColors(darkCol, lightCol, Math.max(0, Math.min(1, heightFactor)))

          positions.push(worldX, finalH, worldZ)
          normals.push(0, 1, 0)
          uvs.push(t, i / points.length)
          colors.push(col.r, col.g, col.b)
        }
      }

      // Build quad strip indices
      if (i < points.length - 1) {
        const row = (STEPS + 1) * 2
        for (let s = 0; s < STEPS * 2 + 1; s++) {
          if (s === STEPS) continue // skip seam between left/right
          const a = vi + s
          const b = vi + s + 1
          const c = vi + s + row
          const d = vi + s + row + 1
          indices.push(a, c, b, b, c, d)
        }
      }
      vi += (STEPS + 1) * 2
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()

    const mat = this.mat.clone()
    mat.vertexColors = true

    const mesh = new THREE.Mesh(geo, mat)
    mesh.receiveShadow = true
    this.scene.add(mesh)

    const key = `chunk_${points[0].distanceFromStart.toFixed(0)}`
    this.chunks.set(key, mesh)
  }

  /** Build a ground plane far from road (fills the horizon) */
  buildGroundPlane(centerX: number, centerZ: number) {
    const SIZE = 3000
    const SEGS = 30
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEGS, SEGS)
    geo.rotateX(-Math.PI / 2)

    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + centerX
      const z = pos.getZ(i) + centerZ
      const h = getTerrainHeight(x, z, this.hilliness * 0.5, this.biomeOffset)
      pos.setY(i, h - 5)
    }
    geo.computeVertexNormals()

    const mesh = new THREE.Mesh(geo, this.mat)
    mesh.position.set(centerX, 0, centerZ)
    mesh.receiveShadow = true
    this.scene.add(mesh)
    return mesh
  }

  cullDistant(carPos: THREE.Vector3, maxDist = 1500) {
    for (const [key, mesh] of this.chunks) {
      if (mesh.position.distanceTo(carPos) > maxDist) {
        this.scene.remove(mesh)
        mesh.geometry.dispose()
        this.chunks.delete(key)
      }
    }
  }

  dispose() {
    this.chunks.forEach(m => { this.scene.remove(m); m.geometry.dispose() })
    this.chunks.clear()
    this.mat.dispose()
  }
}
