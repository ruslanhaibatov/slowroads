import * as THREE from 'three'
import { GameSettings, GameStats } from '@shared/types'
import { RoadGenerator } from '@/game/road/RoadGenerator'
import { RoadMeshBuilder } from '@/game/road/RoadMeshBuilder'
import { TerrainSystem } from '@/game/terrain/TerrainSystem'
import { VehiclePhysics } from '@/game/vehicle/VehiclePhysics'
import { VehicleMeshBuilder } from '@/game/vehicle/VehicleMeshBuilder'
import { EnvironmentSpawner } from '@/game/environment/EnvironmentSpawner'
import { SkySystem } from '@/game/sky/SkySystem'
import { CameraSystem } from './CameraSystem'
import { InputManager } from './InputManager'

export class GameEngine {
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private clock: THREE.Clock
  private animId = 0
  private running = false
  private paused = false

  // Systems
  private road!: RoadGenerator
  private roadBuilder!: RoadMeshBuilder
  private terrain!: TerrainSystem
  private vehicle!: VehiclePhysics
  private vehicleMesh!: THREE.Group
  private env!: EnvironmentSpawner
  private sky!: SkySystem
  private camSystem!: CameraSystem
  private input!: InputManager

  // Ground plane (far background)
  private groundPlane!: THREE.Mesh

  private settings: GameSettings
  private seed: number
  private spawnedUpTo = 0

  // Stats callback
  onStats?: (s: GameStats) => void

  constructor(canvas: HTMLCanvasElement, settings: GameSettings) {
    this.settings = settings
    this.seed = (Math.random() * 99999) | 0

    // ── Renderer ──────────────────────────────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: settings.quality !== 'low',
      powerPreference: 'high-performance',
    })
    const dpr = settings.quality === 'ultra' ? Math.min(window.devicePixelRatio, 2)
              : settings.quality === 'high'  ? Math.min(window.devicePixelRatio, 1.5)
              : 1
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.shadowMap.enabled = settings.quality !== 'low'
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    // ── Scene & Camera ────────────────────────────────────────────────────────
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(
      settings.fov ?? 70,
      window.innerWidth / window.innerHeight,
      0.3, 2500,
    )
    this.clock = new THREE.Clock()

    window.addEventListener('resize', this.onResize)
  }

  async init() {
    const { settings, scene, seed } = this

    // ── Sky & lights ──────────────────────────────────────────────────────────
    this.sky = new SkySystem(scene, settings.timeOfDay, settings.weather, settings.biome)
    this.renderer.toneMappingExposure = settings.timeOfDay === 'night' ? 0.55
                                      : settings.timeOfDay === 'dusk'  ? 0.82 : 1.0

    // ── Road ──────────────────────────────────────────────────────────────────
    this.road = new RoadGenerator(settings.biome, seed)
    const initialPts = this.road.generate(500, 0)
    this.roadBuilder = new RoadMeshBuilder(scene, settings.biome, settings.timeOfDay)
    this.roadBuilder.build(initialPts)

    // ── Terrain ───────────────────────────────────────────────────────────────
    this.terrain = new TerrainSystem(scene, settings.biome, settings.timeOfDay, seed)
    this.terrain.buildAlongRoad(initialPts)
    this.groundPlane = this.terrain.buildGroundPlane(0, 0)

    // ── Environment ───────────────────────────────────────────────────────────
    this.env = new EnvironmentSpawner(scene, settings.biome, settings.timeOfDay, seed)
    this.env.spawnAlongRoad(initialPts, 0)
    this.spawnedUpTo = initialPts.length

    // ── Vehicle ───────────────────────────────────────────────────────────────
    this.vehicle = new VehiclePhysics(settings.car)
    this.vehicle.setRoadPoints(this.road.points)
    this.vehicle.placeAtRoadPoint(initialPts[10], 10)

    const { body, wheels } = VehicleMeshBuilder.build(settings.car)
    this.vehicleMesh = body
    scene.add(this.vehicleMesh)

    // ── Camera ────────────────────────────────────────────────────────────────
    this.camSystem = new CameraSystem(this.camera, settings.camera)
    // Place camera immediately behind car so no jarring cut on start
    const startPt = initialPts[10]
    this.camera.position.set(
      startPt.position.x - startPt.tangent.x * 10,
      startPt.position.y + 4,
      startPt.position.z - startPt.tangent.z * 10,
    )
    this.camera.lookAt(startPt.position)

    // ── Input ─────────────────────────────────────────────────────────────────
    this.input = new InputManager()
    this.input.onPause = () => this.setPaused(!this.paused)
  }

  start() {
    this.running = true
    this.clock.start()
    this.loop()
  }

  private loop = () => {
    if (!this.running) return
    this.animId = requestAnimationFrame(this.loop)
    if (this.paused) return

    const dt = Math.min(this.clock.getDelta(), 0.05)

    // ── Update vehicle ────────────────────────────────────────────────────────
    const input = this.input.getState()
    this.vehicle.update(dt, input)

    // Sync mesh to physics
    this.vehicleMesh.position.copy(this.vehicle.position)
    this.vehicleMesh.quaternion.copy(this.vehicle.quaternion)
    // Apply visual tilt
    const tiltQ = new THREE.Quaternion()
    tiltQ.setFromEuler(new THREE.Euler(this.vehicle.pitchAngle, 0, this.vehicle.rollAngle))
    this.vehicleMesh.quaternion.multiply(tiltQ)

    // Sync wheel rotation (spin + steer front)
    const { wheels } = VehicleMeshBuilder.build(this.settings.car) // cached via static

    // ── Extend road when needed ───────────────────────────────────────────────
    const carPos = this.vehicle.position
    const newPts = this.road.extendIfNeeded(carPos)
    if (newPts && newPts.length > 0) {
      this.roadBuilder.build(newPts)
      this.terrain.buildAlongRoad(newPts)
      this.env.spawnAlongRoad(newPts, this.spawnedUpTo)
      this.spawnedUpTo += newPts.length
      // Update vehicle road reference
      this.vehicle.setRoadPoints(this.road.points)
    }

    // ── Move ground plane with car (horizon fill) ─────────────────────────────
    this.groundPlane.position.set(carPos.x, this.groundPlane.position.y, carPos.z)

    // ── Cull distant objects ──────────────────────────────────────────────────
    this.env.cullDistant(carPos, 500)
    this.terrain.cullDistant(carPos, 1200)

    // ── Camera ────────────────────────────────────────────────────────────────
    this.camSystem.update(dt, this.vehicle)

    // ── Sky ───────────────────────────────────────────────────────────────────
    this.sky.update(dt, carPos)

    // ── Render ────────────────────────────────────────────────────────────────
    this.renderer.render(this.scene, this.camera)

    // ── Stats callback ────────────────────────────────────────────────────────
    this.onStats?.({
      speed: this.vehicle.getSpeedKmh(),
      distance: this.vehicle.getDistanceM(),
      time: this.vehicle.time,
      maxSpeed: 0,
    })
  }

  setPaused(v: boolean) {
    this.paused = v
    if (!v) this.clock.getDelta() // flush dt so no jump on resume
  }

  updateSettings(s: Partial<GameSettings>) {
    if (s.camera) this.camSystem.setMode(s.camera)
    if (s.fov) { this.camera.fov = s.fov; this.camera.updateProjectionMatrix() }
  }

  getStats(): GameStats {
    return {
      speed: this.vehicle.getSpeedKmh(),
      distance: this.vehicle.getDistanceM(),
      time: this.vehicle.time,
      maxSpeed: 0,
    }
  }

  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(window.innerWidth, window.innerHeight)
  }

  dispose() {
    this.running = false
    cancelAnimationFrame(this.animId)
    window.removeEventListener('resize', this.onResize)
    this.input.dispose()
    this.env.dispose()
    this.terrain.dispose()
    this.roadBuilder.dispose()
    this.renderer.dispose()
    this.scene.clear()
  }
}
