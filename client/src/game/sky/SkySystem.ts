import * as THREE from 'three'
import { TimeOfDay, WeatherType, BiomeType } from '@shared/types'

interface SkyConfig {
  topColor: THREE.Color
  horizonColor: THREE.Color
  bottomColor: THREE.Color
  fogColor: THREE.Color
  sunColor: THREE.Color
  sunPosition: THREE.Vector3
  ambientColor: THREE.Color
  ambientIntensity: number
  dirColor: THREE.Color
  dirIntensity: number
  exposure: number
}

export class SkySystem {
  private scene: THREE.Scene
  private timeOfDay: TimeOfDay
  private weather: WeatherType
  private biome: BiomeType

  private skyMesh!: THREE.Mesh
  private sunMesh!: THREE.Mesh | null
  private sunGlow!: THREE.Mesh | null
  private moonMesh!: THREE.Mesh | null
  private starField!: THREE.Points | null
  private cloudGroup: THREE.Group[] = []
  private rainSystem!: THREE.Points | null
  private snowSystem!: THREE.Points | null
  private fogVolume!: THREE.Mesh | null

  private skyMat!: THREE.ShaderMaterial
  private time = 0
  private cfg!: SkyConfig

  constructor(scene: THREE.Scene, timeOfDay: TimeOfDay, weather: WeatherType, biome: BiomeType) {
    this.scene = scene
    this.timeOfDay = timeOfDay
    this.weather = weather
    this.biome = biome
    this.cfg = this.buildConfig()
    this.build()
  }

  private buildConfig(): SkyConfig {
    const configs: Record<TimeOfDay, SkyConfig> = {
      dawn: {
        topColor:       new THREE.Color(0x1a1040),
        horizonColor:   new THREE.Color(0xff7744),
        bottomColor:    new THREE.Color(0xff4422),
        fogColor:       new THREE.Color(0xff9977),
        sunColor:       new THREE.Color(0xff6600),
        sunPosition:    new THREE.Vector3(-600, 80, -900),
        ambientColor:   new THREE.Color(0xff9966),
        ambientIntensity: 0.45,
        dirColor:       new THREE.Color(0xffaa44),
        dirIntensity:   1.3,
        exposure: 0.85,
      },
      day: {
        topColor:       new THREE.Color(0x1565c0),
        horizonColor:   new THREE.Color(0x90caf9),
        bottomColor:    new THREE.Color(0xb3e5fc),
        fogColor:       new THREE.Color(0x88bbee),
        sunColor:       new THREE.Color(0xfff5e0),
        sunPosition:    new THREE.Vector3(400, 800, -600),
        ambientColor:   new THREE.Color(0x8ec8ff),
        ambientIntensity: 0.65,
        dirColor:       new THREE.Color(0xfff5e0),
        dirIntensity:   2.2,
        exposure: 1.0,
      },
      dusk: {
        topColor:       new THREE.Color(0x1a0a30),
        horizonColor:   new THREE.Color(0xff5500),
        bottomColor:    new THREE.Color(0xff2200),
        fogColor:       new THREE.Color(0xff5533),
        sunColor:       new THREE.Color(0xff3300),
        sunPosition:    new THREE.Vector3(700, 60, -800),
        ambientColor:   new THREE.Color(0xff6644),
        ambientIntensity: 0.38,
        dirColor:       new THREE.Color(0xff5500),
        dirIntensity:   1.1,
        exposure: 0.82,
      },
      night: {
        topColor:       new THREE.Color(0x020210),
        horizonColor:   new THREE.Color(0x0a0520),
        bottomColor:    new THREE.Color(0x050515),
        fogColor:       new THREE.Color(0x050510),
        sunColor:       new THREE.Color(0xe8e8d0),
        sunPosition:    new THREE.Vector3(-200, 700, -900),
        ambientColor:   new THREE.Color(0x223355),
        ambientIntensity: 0.22,
        dirColor:       new THREE.Color(0x4466aa),
        dirIntensity:   0.35,
        exposure: 0.55,
      },
    }

    const cfg = { ...configs[this.timeOfDay] }

    // Weather modifiers
    const wMult: Record<WeatherType, number> = {
      clear: 1.0, cloudy: 0.55, foggy: 0.4, rain: 0.38, snow: 0.5,
    }
    const m = wMult[this.weather]
    cfg.topColor = cfg.topColor.clone().multiplyScalar(m + 0.2)
    cfg.horizonColor = cfg.horizonColor.clone().multiplyScalar(m + 0.15)
    cfg.dirIntensity *= m + 0.2
    cfg.ambientIntensity *= m + 0.25

    // City slight purple tint at night
    if (this.biome === 'city' && this.timeOfDay === 'night') {
      cfg.horizonColor = new THREE.Color(0x221133)
      cfg.fogColor = new THREE.Color(0x110a22)
    }

    return cfg
  }

  private build() {
    this.buildSkyDome()
    this.buildLights()
    this.buildSunOrMoon()
    if (this.timeOfDay === 'night' || this.timeOfDay === 'dawn') this.buildStars()
    if (this.weather !== 'clear') this.buildClouds()
    if (this.weather === 'rain') this.buildRain()
    if (this.weather === 'snow') this.buildSnow()
    if (this.weather === 'foggy') this.buildFogVolume()
    this.applySceneFog()
  }

  private buildSkyDome() {
    // Custom gradient sky using vertex shader
    const geo = new THREE.SphereGeometry(1400, 32, 20)
    geo.scale(-1, 1, -1)

    // Vertex-color gradient
    const posAttr = geo.attributes.position as THREE.BufferAttribute
    const colors: number[] = []

    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i)
      const norm = (y + 1400) / 2800  // 0 = bottom, 1 = top
      let col: THREE.Color
      if (norm < 0.45) {
        col = this.cfg.bottomColor.clone().lerp(this.cfg.horizonColor, norm / 0.45)
      } else {
        col = this.cfg.horizonColor.clone().lerp(this.cfg.topColor, (norm - 0.45) / 0.55)
      }
      colors.push(col.r, col.g, col.b)
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))

    this.skyMesh = new THREE.Mesh(geo,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })
    )
    this.scene.add(this.skyMesh)
  }

  private buildLights() {
    // Ambient
    const amb = new THREE.AmbientLight(this.cfg.ambientColor, this.cfg.ambientIntensity)
    this.scene.add(amb)

    // Hemisphere (sky/ground bounce)
    const hemiSky = this.cfg.horizonColor.clone().multiplyScalar(0.6)
    const hemiGnd = new THREE.Color(0x224422).multiplyScalar(
      this.biome === 'city' ? 0.1 : 0.5
    )
    this.scene.add(new THREE.HemisphereLight(hemiSky, hemiGnd, 0.5))

    // Directional sun/moon
    const dir = new THREE.DirectionalLight(this.cfg.dirColor, this.cfg.dirIntensity)
    dir.position.copy(this.cfg.sunPosition)
    dir.castShadow = true
    dir.shadow.mapSize.set(2048, 2048)
    dir.shadow.camera.near = 0.5
    dir.shadow.camera.far = 600
    dir.shadow.camera.left = -200
    dir.shadow.camera.right = 200
    dir.shadow.camera.top = 200
    dir.shadow.camera.bottom = -200
    dir.shadow.bias = -0.001
    dir.shadow.normalBias = 0.02
    this.scene.add(dir)

    // City night: warm glow from below (street light bounce)
    if (this.biome === 'city' && this.timeOfDay === 'night') {
      const cityGlow = new THREE.HemisphereLight(0x442266, 0xff6600, 0.4)
      this.scene.add(cityGlow)
    }
  }

  private buildSunOrMoon() {
    if (this.timeOfDay === 'night') {
      // Moon
      const moonGeo = new THREE.SphereGeometry(18, 16, 14)
      this.moonMesh = new THREE.Mesh(moonGeo,
        new THREE.MeshStandardMaterial({ color: 0xe8e8d0, roughness: 0.9, metalness: 0.0, emissive: 0xddddbb, emissiveIntensity: 0.15 })
      )
      this.moonMesh.position.copy(this.cfg.sunPosition)
      this.scene.add(this.moonMesh)
      this.sunMesh = null; this.sunGlow = null
    } else {
      // Sun disk
      const sunGeo = new THREE.SphereGeometry(28, 20, 16)
      this.sunMesh = new THREE.Mesh(sunGeo,
        new THREE.MeshBasicMaterial({ color: this.cfg.sunColor, fog: false })
      )
      this.sunMesh.position.copy(this.cfg.sunPosition)
      this.scene.add(this.sunMesh)

      // Glow halo
      const glowC = this.timeOfDay === 'dusk' ? 0xff3300
                  : this.timeOfDay === 'dawn' ? 0xff6600
                  : 0xffcc44
      this.sunGlow = new THREE.Mesh(
        new THREE.SphereGeometry(55, 14, 10),
        new THREE.MeshBasicMaterial({ color: glowC, transparent: true, opacity: 0.14, fog: false })
      )
      this.sunGlow.position.copy(this.cfg.sunPosition)
      this.scene.add(this.sunGlow)

      // Secondary wider glow for dusk/dawn
      if (this.timeOfDay === 'dusk' || this.timeOfDay === 'dawn') {
        const bigGlow = new THREE.Mesh(
          new THREE.SphereGeometry(130, 10, 8),
          new THREE.MeshBasicMaterial({ color: glowC, transparent: true, opacity: 0.06, fog: false })
        )
        bigGlow.position.copy(this.cfg.sunPosition)
        this.scene.add(bigGlow)
      }

      this.moonMesh = null
    }
  }

  private buildStars() {
    const count = this.timeOfDay === 'night' ? 3000 : 800
    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      // Distribute on upper hemisphere
      const theta = Math.random() * Math.PI * 2
      const phi = Math.random() * Math.PI * 0.5   // only upper half
      const r = 1300

      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.cos(phi) + 50
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
      sizes[i] = 0.5 + Math.random() * 2.5
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('size',     new THREE.BufferAttribute(sizes, 1))

    this.starField = new THREE.Points(geo,
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 1.8,
        transparent: true,
        opacity: this.timeOfDay === 'night' ? 0.92 : 0.35,
        sizeAttenuation: false,
        fog: false,
      })
    )
    this.scene.add(this.starField)
  }

  private buildClouds() {
    const cloudCount = {
      cloudy: 24, foggy: 35, rain: 18, snow: 20, clear: 0,
    }[this.weather] ?? 0

    const cloudColor = this.timeOfDay === 'night'  ? 0x223344
                     : this.timeOfDay === 'dawn'   ? 0xff9977
                     : this.timeOfDay === 'dusk'   ? 0xff7755
                     : this.weather === 'rain'     ? 0x445566
                     : 0xeeeeff

    const cloudMat = new THREE.MeshStandardMaterial({
      color: cloudColor,
      roughness: 1.0,
      transparent: true,
      opacity: this.weather === 'foggy' ? 0.72 : this.weather === 'rain' ? 0.85 : 0.65,
      depthWrite: false,
    })

    for (let i = 0; i < cloudCount; i++) {
      const g = new THREE.Group()
      const blobCount = 3 + Math.floor(Math.random() * 5)
      for (let b = 0; b < blobCount; b++) {
        const r = 14 + Math.random() * 30
        const blob = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 5), cloudMat)
        blob.position.set(
          (Math.random() - 0.5) * 60,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 30,
        )
        blob.scale.y = 0.45
        g.add(blob)
      }
      const altitude = this.weather === 'foggy' ? 60 + Math.random() * 60
                                                 : 120 + Math.random() * 200
      g.position.set(
        (Math.random() - 0.5) * 1400,
        altitude,
        (Math.random() - 0.5) * 1400,
      )
      g.scale.setScalar(0.8 + Math.random() * 0.7)
      this.scene.add(g)
      this.cloudGroup.push(g)
    }
  }

  private buildRain() {
    const count = 5000
    const positions = new Float32Array(count * 3)
    const spread = 120

    for (let i = 0; i < count; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * spread
      positions[i * 3 + 1] = Math.random() * 80 - 5
      positions[i * 3 + 2] = (Math.random() - 0.5) * spread
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    this.rainSystem = new THREE.Points(geo,
      new THREE.PointsMaterial({
        color: 0x99aacc,
        size: 0.12,
        transparent: true,
        opacity: 0.55,
      })
    )
    this.scene.add(this.rainSystem)
  }

  private buildSnow() {
    const count = 3500
    const positions = new Float32Array(count * 3)
    const spread = 100

    for (let i = 0; i < count; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * spread
      positions[i * 3 + 1] = Math.random() * 70 - 5
      positions[i * 3 + 2] = (Math.random() - 0.5) * spread
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    this.snowSystem = new THREE.Points(geo,
      new THREE.PointsMaterial({
        color: 0xeeeeff,
        size: 0.25,
        transparent: true,
        opacity: 0.8,
      })
    )
    this.scene.add(this.snowSystem)
  }

  private buildFogVolume() {
    // Low-lying fog plane mesh for extra atmosphere
    const geo = new THREE.PlaneGeometry(3000, 3000)
    geo.rotateX(-Math.PI / 2)
    this.fogVolume = new THREE.Mesh(geo,
      new THREE.MeshBasicMaterial({
        color: 0xaabbcc,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    )
    this.fogVolume.position.y = 4
    this.scene.add(this.fogVolume)
  }

  private applySceneFog() {
    const fc = this.cfg.fogColor
    if (this.weather === 'foggy') {
      this.scene.fog = new THREE.Fog(fc, 15, 130)
    } else if (this.weather === 'rain') {
      this.scene.fog = new THREE.Fog(fc, 30, 280)
    } else if (this.weather === 'snow') {
      this.scene.fog = new THREE.Fog(fc, 20, 200)
    } else if (this.weather === 'cloudy') {
      this.scene.fog = new THREE.FogExp2(fc, 0.0012)
    } else {
      this.scene.fog = new THREE.FogExp2(fc, 0.0006)
    }
    this.scene.background = this.cfg.topColor.clone()
  }

  getFogColor(): THREE.Color { return this.cfg.fogColor }

  update(dt: number, carPos: THREE.Vector3) {
    this.time += dt

    // Follow car horizontally
    this.skyMesh.position.set(carPos.x, 0, carPos.z)
    this.sunMesh?.position.set(this.cfg.sunPosition.x + carPos.x, this.cfg.sunPosition.y, this.cfg.sunPosition.z + carPos.z)
    this.sunGlow?.position.set(this.cfg.sunPosition.x + carPos.x, this.cfg.sunPosition.y, this.cfg.sunPosition.z + carPos.z)
    this.moonMesh?.position.set(this.cfg.sunPosition.x + carPos.x, this.cfg.sunPosition.y, this.cfg.sunPosition.z + carPos.z)
    this.starField?.position.set(carPos.x, 0, carPos.z)

    // Drift clouds
    for (const cloud of this.cloudGroup) {
      cloud.position.x += dt * 2.5
      if (cloud.position.x - carPos.x > 700) cloud.position.x = carPos.x - 700
    }

    // Fog volume follows car
    if (this.fogVolume) this.fogVolume.position.set(carPos.x, 4, carPos.z)

    // Rain falls and wraps
    if (this.rainSystem) {
      this.rainSystem.position.copy(carPos)
      const pos = this.rainSystem.geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - 35 * dt
        if (y < -5) y += 85
        pos.setY(i, y)
        // Slight horizontal drift in wind
        pos.setX(i, pos.getX(i) + dt * 2.5)
      }
      pos.needsUpdate = true
    }

    // Snow drifts gently
    if (this.snowSystem) {
      this.snowSystem.position.copy(carPos)
      const pos = this.snowSystem.geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - 4 * dt
        if (y < -5) y += 75
        pos.setY(i, y)
        pos.setX(i, pos.getX(i) + Math.sin(this.time * 0.5 + i) * dt * 0.5)
      }
      pos.needsUpdate = true
    }

    // Star twinkle
    if (this.starField && this.timeOfDay === 'night') {
      const mat = this.starField.material as THREE.PointsMaterial
      mat.opacity = 0.85 + Math.sin(this.time * 1.5) * 0.07
    }
  }
}
