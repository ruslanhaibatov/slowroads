import * as THREE from 'three'
import { RoadPoint } from './RoadGenerator'
import { BiomeType, TimeOfDay } from '@shared/types'
import { BIOME_CONFIGS } from '@/config/gameConfig'

export class RoadMeshBuilder {
  private scene: THREE.Scene
  private biome: BiomeType
  private timeOfDay: TimeOfDay
  private meshes: THREE.Mesh[] = []

  // Shared materials (reused across segments)
  private roadMat: THREE.MeshStandardMaterial
  private shoulderMat: THREE.MeshStandardMaterial
  private lineMatWhite: THREE.MeshStandardMaterial
  private lineMatYellow: THREE.MeshStandardMaterial
  private guardrailMat: THREE.MeshStandardMaterial

  constructor(scene: THREE.Scene, biome: BiomeType, timeOfDay: TimeOfDay) {
    this.scene = scene
    this.biome = biome
    this.timeOfDay = timeOfDay
    this.initMaterials()
  }

  private initMaterials() {
    const bc = BIOME_CONFIGS[this.biome]
    const roadC = bc.roadColor

    this.roadMat = new THREE.MeshStandardMaterial({
      color: roadC,
      roughness: 0.92,
      metalness: 0.0,
    })

    this.shoulderMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(roadC).multiplyScalar(0.75).getHex(),
      roughness: 0.98,
    })

    this.lineMatWhite = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6,
      emissive: 0x111111,
    })

    this.lineMatYellow = new THREE.MeshStandardMaterial({
      color: 0xffee44,
      roughness: 0.6,
    })

    this.guardrailMat = new THREE.MeshStandardMaterial({
      color: 0x888899,
      roughness: 0.4,
      metalness: 0.6,
    })
  }

  build(points: RoadPoint[]): THREE.Group {
    const group = new THREE.Group()
    if (points.length < 2) return group

    group.add(this.buildAsphalt(points))
    group.add(this.buildShoulders(points))
    group.add(this.buildCenterLine(points))
    group.add(this.buildEdgeLines(points))
    if (this.biome === 'mountains') {
      group.add(this.buildGuardrails(points))
    }

    this.scene.add(group)
    return group
  }

  private buildAsphalt(pts: RoadPoint[]): THREE.Mesh {
    const positions: number[] = []
    const normals: number[] = []
    const uvs: number[] = []
    const indices: number[] = []

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      const hw = p.width / 2
      const L = p.position.clone().addScaledVector(p.normal, -hw)
      const R = p.position.clone().addScaledVector(p.normal, hw)
      // Road sits exactly on terrain - slight lift to avoid z-fighting
      L.y += 0.04; R.y += 0.04

      const up = p.binormal
      const u = i / (pts.length - 1)

      positions.push(L.x, L.y, L.z, R.x, R.y, R.z)
      normals.push(up.x, up.y, up.z, up.x, up.y, up.z)
      uvs.push(0, u * pts.length * 0.1, 1, u * pts.length * 0.1)

      if (i < pts.length - 1) {
        const b = i * 2
        indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3)
      }
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    geo.setIndex(indices)

    const mesh = new THREE.Mesh(geo, this.roadMat)
    mesh.receiveShadow = true
    return mesh
  }

  private buildShoulders(pts: RoadPoint[]): THREE.Group {
    const g = new THREE.Group()
    const shoulderW = 1.8

    for (const side of [-1, 1] as const) {
      const positions: number[] = []
      const normals: number[] = []
      const indices: number[] = []

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        const hw = p.width / 2
        const inner = p.position.clone().addScaledVector(p.normal, side * hw)
        const outer = p.position.clone().addScaledVector(p.normal, side * (hw + shoulderW))
        inner.y += 0.03; outer.y += 0.01

        positions.push(inner.x, inner.y, inner.z, outer.x, outer.y, outer.z)
        normals.push(0, 1, 0, 0, 1, 0)
        if (i < pts.length - 1) {
          const b = i * 2
          if (side === 1) indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3)
          else indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
        }
      }

      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
      geo.setIndex(indices)

      const mesh = new THREE.Mesh(geo, this.shoulderMat)
      mesh.receiveShadow = true
      g.add(mesh)
    }
    return g
  }

  private buildCenterLine(pts: RoadPoint[]): THREE.Group {
    const g = new THREE.Group()
    const lineW = 0.12
    const dashLen = 8   // points per dash
    const gapLen = 6    // points per gap
    const cycle = dashLen + gapLen

    // Center dashed yellow line
    const positions: number[] = []
    const indices: number[] = []
    let vi = 0

    for (let i = 0; i < pts.length - 1; i++) {
      if ((i % cycle) >= dashLen) continue
      const p = pts[i]
      const p2 = pts[i + 1]
      const L1 = p.position.clone().addScaledVector(p.normal, -lineW).setY(p.position.y + 0.08)
      const R1 = p.position.clone().addScaledVector(p.normal, lineW).setY(p.position.y + 0.08)
      const L2 = p2.position.clone().addScaledVector(p2.normal, -lineW).setY(p2.position.y + 0.08)
      const R2 = p2.position.clone().addScaledVector(p2.normal, lineW).setY(p2.position.y + 0.08)

      positions.push(L1.x, L1.y, L1.z, R1.x, R1.y, R1.z, L2.x, L2.y, L2.z, R2.x, R2.y, R2.z)
      indices.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2)
      vi += 4
    }

    if (positions.length > 0) {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geo.setIndex(indices)
      geo.computeVertexNormals()
      const mat = this.biome === 'city' ? this.lineMatYellow : this.lineMatWhite
      g.add(new THREE.Mesh(geo, mat))
    }

    return g
  }

  private buildEdgeLines(pts: RoadPoint[]): THREE.Group {
    const g = new THREE.Group()
    const lineW = 0.15

    for (const side of [-1, 1] as const) {
      const positions: number[] = []
      const indices: number[] = []

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        const hw = p.width / 2 - 0.05
        const inner = p.position.clone().addScaledVector(p.normal, side * (hw - lineW))
        const outer = p.position.clone().addScaledVector(p.normal, side * hw)
        inner.y += 0.07; outer.y += 0.07

        positions.push(inner.x, inner.y, inner.z, outer.x, outer.y, outer.z)
        if (i < pts.length - 1) {
          const b = i * 2
          if (side === 1) indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3)
          else indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
        }
      }

      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geo.setIndex(indices)
      geo.computeVertexNormals()
      g.add(new THREE.Mesh(geo, this.lineMatWhite))
    }
    return g
  }

  private buildGuardrails(pts: RoadPoint[]): THREE.Group {
    const g = new THREE.Group()
    const postGeo = new THREE.BoxGeometry(0.1, 0.6, 0.1)
    const railGeo = new THREE.BoxGeometry(0.06, 0.12, 1)

    for (const side of [-1, 1] as const) {
      for (let i = 0; i < pts.length; i += 4) {
        const p = pts[i]
        const hw = p.width / 2 + 1.8
        const pos = p.position.clone().addScaledVector(p.normal, side * hw)
        pos.y += 0.3

        const post = new THREE.Mesh(postGeo, this.guardrailMat)
        post.position.copy(pos)
        post.castShadow = true
        g.add(post)
      }

      // Rail beam along road
      const positions: number[] = []
      const indices: number[] = []
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        const hw = p.width / 2 + 1.8
        const pos = p.position.clone().addScaledVector(p.normal, side * hw)
        pos.y += 0.42
        const off = p.normal.clone().multiplyScalar(0.04)
        const A = pos.clone().sub(off)
        const B = pos.clone().add(off)
        positions.push(A.x, A.y - 0.05, A.z, B.x, B.y - 0.05, B.z,
                       A.x, A.y + 0.05, A.z, B.x, B.y + 0.05, B.z)
        if (i < pts.length - 1) {
          const b = i * 4
          indices.push(b, b+4, b+1, b+1, b+4, b+5,
                       b+2, b+3, b+6, b+3, b+7, b+6)
        }
      }
      if (positions.length > 0) {
        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
        geo.setIndex(indices)
        geo.computeVertexNormals()
        g.add(new THREE.Mesh(geo, this.guardrailMat))
      }
    }
    return g
  }

  dispose() {
    this.roadMat.dispose()
    this.shoulderMat.dispose()
    this.lineMatWhite.dispose()
    this.lineMatYellow.dispose()
    this.guardrailMat.dispose()
  }
}
