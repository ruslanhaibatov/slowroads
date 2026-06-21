import * as THREE from 'three'
import { BiomeType, TimeOfDay } from '@shared/types'
import { RoadPoint } from '@/game/road/RoadGenerator'
import { seededRandom } from '@/utils/mathUtils'
import { getTerrainHeight } from '@/utils/mathUtils'

interface SpawnedObject {
  mesh: THREE.Object3D
  position: THREE.Vector3
  spawnedAt: number
}

export class EnvironmentSpawner {
  private scene: THREE.Scene
  private biome: BiomeType
  private timeOfDay: TimeOfDay
  private objects: SpawnedObject[] = []
  private rng: () => number
  private hilliness: number
  private biomeOffset: number

  // Shared geometries/materials (instanced for performance)
  private mats: Map<string, THREE.Material> = new Map()
  private geos: Map<string, THREE.BufferGeometry> = new Map()

  constructor(scene: THREE.Scene, biome: BiomeType, timeOfDay: TimeOfDay, seed = 0) {
    this.scene = scene
    this.biome = biome
    this.timeOfDay = timeOfDay
    this.rng = seededRandom(seed + 7)
    this.hilliness = { mountains: 0.85, desert: 0.12, forest: 0.38, city: 0.04 }[biome]
    this.biomeOffset = seed * 0.001
    this.initMaterials()
  }

  private r() { return this.rng() }
  private rr(a: number, b: number) { return a + this.r() * (b - a) }
  private sign() { return this.r() > 0.5 ? 1 : -1 }

  private getMat(key: string): THREE.Material {
    return this.mats.get(key)!
  }

  private initMaterials() {
    const tod = this.timeOfDay
    const night = tod === 'night'
    const dusk = tod === 'dusk' || tod === 'dawn'

    const add = (k: string, m: THREE.Material) => this.mats.set(k, m)
    const std = (col: number, rough = 0.9, metal = 0.0, emissive = 0, emissInt = 0) =>
      new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal, emissive, emissiveIntensity: emissInt })

    // Trees
    add('bark',      std(night ? 0x2a1a0a : 0x5c3d1e, 0.95))
    add('leaf',      std(night ? 0x0d2e0d : dusk ? 0x4a7040 : 0x2d7a3a, 0.9))
    add('pine',      std(night ? 0x0a1e0a : dusk ? 0x2a5030 : 0x1a5c2a, 0.9))
    add('dead',      std(night ? 0x151510 : 0x5c5040, 0.98)) // desert dead wood

    // Rocks
    add('rockGray',  std(night ? 0x2a2a33 : 0x6a6a7a, 0.92))
    add('rockBrown', std(night ? 0x201810 : 0x8a7a60, 0.94))
    add('rockRed',   std(night ? 0x220808 : 0x9a5535, 0.92)) // desert rock

    // Desert
    add('cactus',    std(night ? 0x0d2a0d : 0x3a6e3a, 0.88))
    add('sand',      std(night ? 0x1a1205 : 0xd4b870, 1.0))
    add('dune',      std(night ? 0x1a1205 : 0xcc9a40, 1.0))

    // City
    add('concrete',  std(0x666677, 0.85))
    add('bldgA',     std(night ? 0x0e0e1e : 0x778899, 0.5, 0.1))
    add('bldgB',     std(night ? 0x0a0a1a : 0x667788, 0.4, 0.2))
    add('bldgC',     std(night ? 0x12121e : 0x8899aa, 0.3, 0.3))
    add('glass',     std(night ? 0x1a2a3a : 0x4488aa, 0.1, 0.7, night ? 0x112244 : 0x000000, night ? 0.3 : 0))
    add('window',    std(0xffee88, 0.3, 0.0, 0xffcc44, 0.8))
    add('pole',      std(0x888888, 0.4, 0.5))
    add('lamp',      std(0xffffff, 0.3, 0.0, night ? 0xffeeaa : 0x333333, night ? 1.0 : 0))

    // Misc
    add('fence',     std(0x885533, 0.97))
    add('signBoard', std(0xeeeeee, 0.5))
    add('powerline', std(0x333333, 0.9, 0.2))
    add('bush',      std(night ? 0x112211 : dusk ? 0x3a5030 : 0x2d6e2d, 0.9))
    add('grass',     std(night ? 0x0a180a : 0x3a7a2a, 0.95))
    add('flower',    std(0xff88aa, 0.7))
    add('snow',      std(0xeeeeff, 0.6, 0.1))
    add('chrome',    std(0xcccccc, 0.1, 0.95))
  }

  spawnAlongRoad(points: RoadPoint[], distanceSoFar: number) {
    const step = this.biome === 'city' ? 3 : 2
    for (let i = 0; i < points.length; i += step) {
      if (this.r() < 0.75) {
        this.spawnBothSides(points[i], distanceSoFar + i)
      }
    }
  }

  private spawnBothSides(p: RoadPoint, seed: number) {
    this.spawnOne(p, 1, seed)
    this.spawnOne(p, -1, seed + 99999)
  }

  private spawnOne(p: RoadPoint, side: 1 | -1, seed: number) {
    const rng = seededRandom(seed * 7919 + side * 123)
    const r = () => rng()
    const rr = (a: number, b: number) => a + r() * (b - a)

    const minDist = p.width / 2 + 2.0
    const maxDist = p.width / 2 + 55

    const dist = rr(minDist, maxDist)
    const worldX = p.position.x + p.normal.x * side * dist
    const worldZ = p.position.z + p.normal.z * side * dist
    const terrainY = getTerrainHeight(worldX, worldZ, this.hilliness, this.biomeOffset)
    const y = p.position.y + (terrainY - p.position.y) * Math.min(1, (dist - minDist) / 15)

    const pos = new THREE.Vector3(worldX, y, worldZ)

    let obj: THREE.Object3D | null = null

    switch (this.biome) {
      case 'forest':   obj = this.spawnForest(pos, r, rr, dist); break
      case 'mountains':obj = this.spawnMountains(pos, r, rr, dist); break
      case 'desert':   obj = this.spawnDesert(pos, r, rr, dist); break
      case 'city':     obj = this.spawnCity(pos, p, r, rr, dist, side); break
    }

    if (obj) {
      this.scene.add(obj)
      this.objects.push({ mesh: obj, position: pos, spawnedAt: Date.now() })
    }
  }

  private spawnForest(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number, dist: number): THREE.Object3D | null {
    const roll = r()
    if (roll < 0.62)       return this.makeTree(pos, r, rr)
    else if (roll < 0.78)  return this.makePineTree(pos, r, rr)
    else if (roll < 0.88)  return this.makeBush(pos, r, rr)
    else if (roll < 0.94)  return this.makeRock(pos, r, rr, 'rockGray')
    else                   return this.makeFlower(pos, r)
  }

  private spawnMountains(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number, dist: number): THREE.Object3D | null {
    const roll = r()
    if (roll < 0.35)       return this.makePineTree(pos, r, rr)
    else if (roll < 0.55)  return this.makeRock(pos, r, rr, 'rockGray')
    else if (roll < 0.68)  return this.makeBoulderCluster(pos, r, rr)
    else if (roll < 0.78)  return this.makeSnowTree(pos, r, rr)
    else if (roll < 0.86)  return this.makeBush(pos, r, rr)
    return null
  }

  private spawnDesert(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number, dist: number): THREE.Object3D | null {
    const roll = r()
    if (roll < 0.22)       return this.makeCactus(pos, r, rr)
    else if (roll < 0.36)  return this.makeRock(pos, r, rr, r() < 0.5 ? 'rockRed' : 'rockBrown')
    else if (roll < 0.46)  return this.makeDeadTree(pos, r, rr)
    else if (roll < 0.56)  return this.makeSandDune(pos, r, rr)
    else if (roll < 0.62)  return this.makeTumbleWeed(pos, r, rr)
    return null
  }

  private spawnCity(pos: THREE.Vector3, p: RoadPoint, r: () => number, rr: (a: number, b: number) => number, dist: number, side: 1 | -1): THREE.Object3D | null {
    if (dist < p.width / 2 + 8) return this.makeStreetLight(pos, r)
    const roll = r()
    if (roll < 0.55)       return this.makeBuilding(pos, r, rr)
    else if (roll < 0.68)  return this.makeStreetLight(pos, r)
    else if (roll < 0.76)  return this.makeTrafficLight(pos)
    else if (roll < 0.84)  return this.makeFence(pos, p, r, rr, side)
    return null
  }

  // ── Tree types ─────────────────────────────────────────────────────────────

  private makeTree(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Group {
    const g = new THREE.Group()
    const h = rr(3.5, 8.0)
    const trunkH = h * 0.38
    const leafR = h * 0.34

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, trunkH, 7), this.getMat('bark'))
    trunk.position.y = trunkH / 2
    trunk.castShadow = true; g.add(trunk)

    // Multi-layer leaves for volume
    for (let layer = 0; layer < 3; layer++) {
      const lh = h * (0.5 + layer * 0.14)
      const lr = leafR * (1.1 - layer * 0.2)
      const leaves = new THREE.Mesh(new THREE.SphereGeometry(lr, 8, 6), this.getMat('leaf'))
      leaves.position.y = lh
      leaves.scale.y = 0.75
      leaves.castShadow = true; g.add(leaves)
    }

    g.position.copy(pos)
    g.rotation.y = r() * Math.PI * 2
    g.scale.setScalar(0.85 + r() * 0.3)
    return g
  }

  private makePineTree(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Group {
    const g = new THREE.Group()
    const h = rr(5, 14)

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.18, h * 0.55, 7), this.getMat('bark'))
    trunk.position.y = h * 0.27; trunk.castShadow = true; g.add(trunk)

    const layers = 4 + Math.floor(r() * 2)
    for (let i = 0; i < layers; i++) {
      const t = i / (layers - 1)
      const coneR = h * (0.28 - t * 0.16)
      const coneH = h * (0.38 - t * 0.08)
      const cone = new THREE.Mesh(new THREE.ConeGeometry(coneR, coneH, 8), this.getMat('pine'))
      cone.position.y = h * (0.35 + t * 0.5)
      cone.castShadow = true; g.add(cone)
    }

    g.position.copy(pos)
    g.rotation.y = r() * Math.PI * 2
    g.scale.setScalar(0.8 + r() * 0.35)
    return g
  }

  private makeSnowTree(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Group {
    const g = this.makePineTree(pos, r, rr)
    // Add snow blobs on top
    const snowBlob = new THREE.Mesh(new THREE.SphereGeometry(rr(0.4, 1.0), 6, 4), this.getMat('snow'))
    snowBlob.position.y = rr(5, 10)
    snowBlob.scale.y = 0.4; g.add(snowBlob)
    return g
  }

  private makeBush(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Group {
    const g = new THREE.Group()
    const count = 2 + Math.floor(r() * 3)
    for (let i = 0; i < count; i++) {
      const br = rr(0.5, 1.6)
      const b = new THREE.Mesh(new THREE.SphereGeometry(br, 7, 5), this.getMat('bush'))
      b.position.set((r() - 0.5) * 1.5, br * 0.5, (r() - 0.5) * 1.5)
      b.scale.y = 0.65; b.castShadow = true; g.add(b)
    }
    g.position.copy(pos)
    g.rotation.y = r() * Math.PI * 2
    return g
  }

  private makeFlower(pos: THREE.Vector3, r: () => number): THREE.Group {
    const g = new THREE.Group()
    const count = 3 + Math.floor(r() * 5)
    for (let i = 0; i < count; i++) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 4), this.getMat('bush'))
      stem.position.set((r() - 0.5) * 1.2, 0.18, (r() - 0.5) * 1.2)
      g.add(stem)
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), this.getMat('flower'))
      head.position.copy(stem.position); head.position.y = 0.38; g.add(head)
    }
    g.position.copy(pos)
    return g
  }

  // ── Rock types ─────────────────────────────────────────────────────────────

  private makeRock(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number, matKey: string): THREE.Mesh {
    const s = rr(0.5, 2.8)
    const geo = new THREE.DodecahedronGeometry(s, 0)
    // Deform vertices slightly for organic look
    const posAttr = geo.attributes.position
    for (let i = 0; i < posAttr.count; i++) {
      posAttr.setXYZ(i,
        posAttr.getX(i) * (0.85 + r() * 0.3),
        posAttr.getY(i) * (0.7 + r() * 0.25),
        posAttr.getZ(i) * (0.85 + r() * 0.3),
      )
    }
    geo.computeVertexNormals()
    const mesh = new THREE.Mesh(geo, this.getMat(matKey))
    mesh.position.copy(pos)
    mesh.position.y += s * 0.3
    mesh.rotation.set(r() * 2, r() * 6.28, r() * 2)
    mesh.castShadow = true; mesh.receiveShadow = true
    return mesh
  }

  private makeBoulderCluster(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Group {
    const g = new THREE.Group()
    const count = 2 + Math.floor(r() * 4)
    for (let i = 0; i < count; i++) {
      const s = rr(0.6, 3.0)
      const geo = new THREE.DodecahedronGeometry(s, 0)
      const pA = geo.attributes.position
      for (let j = 0; j < pA.count; j++) {
        pA.setXYZ(j, pA.getX(j)*(0.8+r()*0.4), pA.getY(j)*(0.6+r()*0.3), pA.getZ(j)*(0.8+r()*0.4))
      }
      geo.computeVertexNormals()
      const m = new THREE.Mesh(geo, this.getMat(r() < 0.5 ? 'rockGray' : 'rockBrown'))
      m.position.set((r()-0.5)*4, s*0.3, (r()-0.5)*4)
      m.rotation.set(r()*2, r()*6.28, r()*2)
      m.castShadow = true; g.add(m)
    }
    g.position.copy(pos)
    return g
  }

  // ── Desert types ───────────────────────────────────────────────────────────

  private makeCactus(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Group {
    const g = new THREE.Group()
    const h = rr(1.8, 5.0)
    const mat = this.getMat('cactus')

    // Main trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, h, 8), mat)
    trunk.position.y = h / 2; trunk.castShadow = true; g.add(trunk)

    // Top rounded
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat)
    top.position.y = h; g.add(top)

    // Arms (50% chance each)
    if (r() < 0.7) {
      for (const side of [-1, 1]) {
        if (r() < 0.6) {
          const armH = h * rr(0.35, 0.55)
          const armLen = rr(0.6, 1.4)

          // Horizontal part
          const horiz = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, armLen, 7), mat)
          horiz.rotation.z = Math.PI / 2
          horiz.position.set(side * (armLen / 2 + 0.18), armH, 0)
          horiz.castShadow = true; g.add(horiz)

          // Vertical part going up
          const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, armLen * 0.7, 7), mat)
          vert.position.set(side * (armLen + 0.18), armH + armLen * 0.35, 0)
          vert.castShadow = true; g.add(vert)
        }
      }
    }

    g.position.copy(pos)
    g.rotation.y = r() * Math.PI * 2
    g.scale.setScalar(0.8 + r() * 0.4)
    return g
  }

  private makeDeadTree(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Group {
    const g = new THREE.Group()
    const h = rr(2.5, 6.0)
    const mat = this.getMat('dead')

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, h, 6), mat)
    trunk.position.y = h / 2; trunk.castShadow = true; g.add(trunk)

    // Bare branches
    const branchCount = 2 + Math.floor(r() * 3)
    for (let i = 0; i < branchCount; i++) {
      const bLen = rr(0.6, 2.0)
      const bH = h * rr(0.5, 0.9)
      const bAngle = r() * Math.PI * 2
      const bTilt = rr(0.3, 0.9)

      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, bLen, 5), mat)
      branch.position.set(
        Math.cos(bAngle) * bLen * 0.4,
        bH,
        Math.sin(bAngle) * bLen * 0.4
      )
      branch.rotation.set(bTilt * Math.sin(bAngle + Math.PI/2), 0, bTilt * Math.cos(bAngle + Math.PI/2))
      branch.castShadow = true; g.add(branch)
    }

    g.position.copy(pos)
    g.rotation.y = r() * Math.PI * 2
    return g
  }

  private makeSandDune(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Mesh {
    const w = rr(4, 14), h = rr(0.5, 2.5), d = rr(3, 10)
    const geo = new THREE.SphereGeometry(1, 8, 5)
    geo.scale(w, h, d)
    const mesh = new THREE.Mesh(geo, this.getMat('dune'))
    mesh.position.copy(pos)
    mesh.position.y -= h * 0.4
    mesh.rotation.y = r() * Math.PI * 2
    mesh.receiveShadow = true
    return mesh
  }

  private makeTumbleWeed(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Group {
    const g = new THREE.Group()
    const s = rr(0.3, 0.9)
    for (let i = 0; i < 6; i++) {
      const branch = new THREE.Mesh(new THREE.TorusGeometry(s * 0.6, s * 0.07, 4, 8), this.getMat('dead'))
      branch.rotation.set(r() * Math.PI, r() * Math.PI, r() * Math.PI)
      g.add(branch)
    }
    g.position.copy(pos)
    g.position.y += s * 0.5
    return g
  }

  // ── City types ─────────────────────────────────────────────────────────────

  private makeBuilding(pos: THREE.Vector3, r: () => number, rr: (a: number, b: number) => number): THREE.Group {
    const g = new THREE.Group()
    const w = rr(6, 22), d = rr(6, 22)
    const floors = 2 + Math.floor(r() * 18)
    const floorH = rr(3.2, 4.5)
    const totalH = floors * floorH
    const matKeys = ['bldgA', 'bldgB', 'bldgC']
    const matKey = matKeys[Math.floor(r() * 3)]

    // Main structure
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), this.getMat(matKey))
    body.position.y = totalH / 2
    body.castShadow = true; body.receiveShadow = true; g.add(body)

    // Glass facade overlay
    if (r() < 0.4) {
      const glassFacade = new THREE.Mesh(new THREE.BoxGeometry(w * 0.95, totalH * 0.92, d * 0.95), this.getMat('glass'))
      glassFacade.position.y = totalH / 2
      g.add(glassFacade)
    }

    // Windows (night only for performance)
    if (this.timeOfDay === 'night' && floors < 10) {
      const wMat = this.getMat('window')
      const wW = 0.9, wH = 1.2
      for (let floor = 1; floor < floors - 1; floor++) {
        const fy = floor * floorH + floorH / 2
        const wCols = Math.floor(w / 2.5)
        for (let col = 0; col < wCols; col++) {
          if (r() < 0.65) {
            const wx = -w / 2 + (col + 0.5) * (w / wCols)
            const win = new THREE.Mesh(new THREE.BoxGeometry(wW, wH, 0.1), wMat)
            win.position.set(wx, fy, d / 2 + 0.05); g.add(win)
          }
        }
      }
    }

    // Rooftop details
    if (r() < 0.5) {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.5, d * 0.85), this.getMat('concrete'))
      roof.position.y = totalH + 0.25; g.add(roof)
    }
    // AC units on roof
    for (let i = 0; i < Math.floor(r() * 4); i++) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), this.getMat('concrete'))
      ac.position.set((r()-0.5)*w*0.6, totalH + 0.6, (r()-0.5)*d*0.6); g.add(ac)
    }
    // Antenna
    if (r() < 0.3) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, rr(3, 8), 5), this.getMat('pole'))
      ant.position.y = totalH + ant.geometry.parameters.height / 2; g.add(ant)
    }

    g.position.copy(pos)
    g.rotation.y = r() * Math.PI * 0.5 // snap to 90° for city grid feel
    return g
  }

  private makeStreetLight(pos: THREE.Vector3, r: () => number): THREE.Group {
    const g = new THREE.Group()
    const h = 5.5 + r() * 1.5
    const mat = this.getMat('pole')
    const lampMat = this.getMat('lamp')

    // Pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, h, 6), mat)
    pole.position.y = h / 2; pole.castShadow = true; g.add(pole)

    // Arm extending sideways
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.4, 5), mat)
    arm.rotation.z = Math.PI / 2
    arm.position.set(0.7, h - 0.2, 0); g.add(arm)

    // Lamp head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.35), mat)
    head.position.set(1.4, h - 0.2, 0); g.add(head)

    // Light source
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.28), lampMat)
    lamp.position.set(1.4, h - 0.32, 0); g.add(lamp)

    // Actual point light (only at night, only for closer objects)
    if (this.timeOfDay === 'night') {
      const light = new THREE.PointLight(0xffeeaa, 0.8, 25, 2)
      light.position.set(1.4, h - 0.3, 0); g.add(light)
    }

    g.position.copy(pos)
    g.rotation.y = r() * Math.PI * 2
    return g
  }

  private makeTrafficLight(pos: THREE.Vector3): THREE.Group {
    const g = new THREE.Group()
    const mat = this.getMat('pole')

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.5, 6), mat)
    pole.position.y = 2.25; g.add(pole)

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.95, 0.3), mat)
    box.position.y = 4.7; g.add(box)

    const colors = [0xff2200, 0xffaa00, 0x22cc22]
    for (let i = 0; i < 3; i++) {
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6),
        new THREE.MeshStandardMaterial({ color: colors[i], emissive: colors[i], emissiveIntensity: i === 2 ? 0.8 : 0.1 }))
      light.position.set(0, 4.28 + (2 - i) * 0.32, 0.16); g.add(light)
    }

    g.position.copy(pos)
    return g
  }

  private makeFence(pos: THREE.Vector3, p: RoadPoint, r: () => number, rr: (a: number, b: number) => number, side: 1 | -1): THREE.Group {
    const g = new THREE.Group()
    const mat = this.getMat('fence')
    const len = rr(6, 20)
    const posts = Math.floor(len / 2.5)

    for (let i = 0; i <= posts; i++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), mat)
      const t = i / posts
      post.position.set(
        p.tangent.x * (t - 0.5) * len,
        0.55,
        p.tangent.z * (t - 0.5) * len
      )
      g.add(post)
    }

    // Rails
    for (const ry of [0.4, 0.85]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, len), mat)
      rail.position.set(0, ry, 0)
      rail.rotation.y = Math.atan2(p.tangent.x, p.tangent.z)
      g.add(rail)
    }

    g.position.copy(pos)
    return g
  }

  // ── Culling ────────────────────────────────────────────────────────────────

  cullDistant(carPos: THREE.Vector3, maxDist = 450) {
    this.objects = this.objects.filter(obj => {
      if (obj.position.distanceTo(carPos) > maxDist) {
        this.scene.remove(obj.mesh)
        // Dispose geometries to free GPU memory
        obj.mesh.traverse(child => {
          if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose()
        })
        return false
      }
      return true
    })
  }

  dispose() {
    this.objects.forEach(o => this.scene.remove(o.mesh))
    this.objects = []
    this.mats.forEach(m => m.dispose())
    this.geos.forEach(g => g.dispose())
  }
}
