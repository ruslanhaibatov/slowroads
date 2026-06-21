import * as THREE from 'three'
import { CameraMode } from '@shared/types'
import { VehiclePhysics } from '@/game/vehicle/VehiclePhysics'
import { lerp } from '@/utils/mathUtils'

export class CameraSystem {
  private camera: THREE.PerspectiveCamera
  private mode: CameraMode
  private time = 0

  // Smooth interpolation targets
  private targetPos = new THREE.Vector3()
  private targetLook = new THREE.Vector3()
  private currentPos = new THREE.Vector3()
  private currentLook = new THREE.Vector3()

  // Cinematic state
  private cinematicAngle = 0
  private cinematicSide = 1
  private cinematicTimer = 0
  private cinematicDuration = 12

  // Camera shake
  private shakeAmount = 0

  constructor(camera: THREE.PerspectiveCamera, mode: CameraMode) {
    this.camera = camera
    this.mode = mode
  }

  setMode(mode: CameraMode) {
    this.mode = mode
    // Reset smooth state on mode change
    this.currentPos.copy(this.camera.position)
  }

  update(dt: number, vehicle: VehiclePhysics) {
    this.time += dt

    const pos = vehicle.position
    const fwd = vehicle.getForwardDir()
    const right = vehicle.getRightDir()
    const speed = vehicle.speedMs

    // Speed-based camera shake (rumble)
    this.shakeAmount = Math.max(0, (speed - 20) / 40) * 0.015

    switch (this.mode) {
      case 'follow':    this.updateFollow(dt, pos, fwd, right, speed); break
      case 'hood':      this.updateHood(dt, pos, fwd, vehicle.quaternion, speed); break
      case 'orbit':     this.updateOrbit(dt, pos, fwd, speed); break
      case 'cinematic': this.updateCinematic(dt, pos, fwd, right, speed); break
      case 'top':       this.updateTop(dt, pos); break
    }

    // Apply camera shake
    if (this.shakeAmount > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmount
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmount * 0.5
    }
  }

  private updateFollow(dt: number, pos: THREE.Vector3, fwd: THREE.Vector3, right: THREE.Vector3, speed: number) {
    // Distance and height scale with speed slightly
    const dist = 8 + speed * 0.08
    const height = 3.2 + speed * 0.02

    this.targetPos.set(
      pos.x - fwd.x * dist,
      pos.y + height,
      pos.z - fwd.z * dist,
    )

    // Look slightly ahead of car
    const lookAhead = 6 + speed * 0.1
    this.targetLook.set(
      pos.x + fwd.x * lookAhead,
      pos.y + 1.2,
      pos.z + fwd.z * lookAhead,
    )

    this.smoothCamera(dt, 0.09, 0.11)
  }

  private updateHood(dt: number, pos: THREE.Vector3, fwd: THREE.Vector3, quat: THREE.Quaternion, speed: number) {
    // Camera sits just above hood
    const hoodOffset = new THREE.Vector3(0, 1.05, 1.4)
    hoodOffset.applyQuaternion(quat)

    this.targetPos.set(
      pos.x + hoodOffset.x,
      pos.y + hoodOffset.y,
      pos.z + hoodOffset.z,
    )

    // Look far ahead with slight road-following
    const lookDist = 25 + speed * 0.4
    this.targetLook.set(
      pos.x + fwd.x * lookDist,
      pos.y + 0.4,
      pos.z + fwd.z * lookDist,
    )

    this.smoothCamera(dt, 0.22, 0.18)
  }

  private updateOrbit(dt: number, pos: THREE.Vector3, fwd: THREE.Vector3, speed: number) {
    // Slowly orbit around car
    const orbitSpeed = 0.25 + speed * 0.003
    this.cinematicAngle += dt * orbitSpeed
    const radius = 12 + speed * 0.05
    const height = 4.5

    this.targetPos.set(
      pos.x + Math.sin(this.cinematicAngle) * radius,
      pos.y + height,
      pos.z + Math.cos(this.cinematicAngle) * radius,
    )
    this.targetLook.set(pos.x, pos.y + 1.0, pos.z)

    this.smoothCamera(dt, 0.06, 0.08)
  }

  private updateCinematic(dt: number, pos: THREE.Vector3, fwd: THREE.Vector3, right: THREE.Vector3, speed: number) {
    this.cinematicTimer += dt
    if (this.cinematicTimer > this.cinematicDuration) {
      this.cinematicTimer = 0
      this.cinematicSide = -this.cinematicSide
      this.cinematicDuration = 8 + Math.random() * 10
    }

    const t = this.cinematicTimer / this.cinematicDuration
    // Figure-8 path around the car
    const lateralDist = 10 + Math.sin(t * Math.PI * 2) * 5
    const behindDist = 6 + Math.cos(t * Math.PI) * 8
    const height = 3.5 + Math.sin(t * Math.PI * 2) * 2

    this.targetPos.set(
      pos.x + right.x * this.cinematicSide * lateralDist - fwd.x * behindDist,
      pos.y + height,
      pos.z + right.z * this.cinematicSide * lateralDist - fwd.z * behindDist,
    )
    this.targetLook.set(
      pos.x + fwd.x * 4,
      pos.y + 1.0,
      pos.z + fwd.z * 4,
    )

    this.smoothCamera(dt, 0.035, 0.055)
  }

  private updateTop(dt: number, pos: THREE.Vector3) {
    this.targetPos.set(pos.x, pos.y + 40, pos.z + 8)
    this.targetLook.set(pos.x, pos.y, pos.z)
    this.smoothCamera(dt, 0.08, 0.1)
  }

  private smoothCamera(dt: number, posSpeed: number, lookSpeed: number) {
    const pFactor = 1 - Math.pow(1 - posSpeed, dt * 60)
    const lFactor = 1 - Math.pow(1 - lookSpeed, dt * 60)

    this.camera.position.lerp(this.targetPos, pFactor)
    this.currentLook.lerp(this.targetLook, lFactor)
    this.camera.lookAt(this.currentLook)
  }

  getCamera() { return this.camera }
}
