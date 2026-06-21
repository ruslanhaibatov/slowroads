import * as THREE from 'three'
import { CarType } from '@shared/types'
import { CAR_CONFIGS } from '@/config/gameConfig'
import { RoadPoint } from '@/game/road/RoadGenerator'
import { clamp, lerp } from '@/utils/mathUtils'

export interface InputState {
  forward: boolean
  backward: boolean
  left: boolean
  right: boolean
  brake: boolean
}

export class VehiclePhysics {
  // World state
  position = new THREE.Vector3(0, 0, 0)
  velocity = new THREE.Vector3(0, 0, 0)
  heading = 0          // radians, world Y rotation
  quaternion = new THREE.Quaternion()

  // Chassis tilt for visual feel
  pitchAngle = 0       // nose up/down
  rollAngle = 0        // lean left/right

  // Speed scalars
  speedMs = 0          // m/s (signed, + = forward)
  wheelSpin = 0        // accumulated for visual rotation

  // Engine state
  private throttle = 0
  private steerAngle = 0
  private onGround = true

  // Config
  private cfg: typeof CAR_CONFIGS[string]
  private maxSpeedMs: number
  private autoDrive = true

  // Road tracking
  private roadPoints: RoadPoint[] = []
  private closestPtIdx = 0

  distance = 0
  time = 0

  constructor(carType: CarType) {
    this.cfg = CAR_CONFIGS[carType]
    this.maxSpeedMs = this.cfg.maxSpeed
  }

  setRoadPoints(pts: RoadPoint[]) {
    this.roadPoints = pts
  }

  placeAtRoadPoint(pt: RoadPoint, idx: number) {
    const dir = pt.tangent.clone()
    this.position.copy(pt.position).addScaledVector(new THREE.Vector3(0, 1, 0), 0.6)
    this.heading = Math.atan2(dir.x, dir.z)
    this.closestPtIdx = idx
    this.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.heading)
    this.speedMs = 0
  }

  getForwardDir(): THREE.Vector3 {
    return new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading))
  }

  getRightDir(): THREE.Vector3 {
    return new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading))
  }

  update(dt: number, input: InputState) {
    this.time += dt

    // Disable auto-drive on any input
    if (input.forward || input.backward || input.left || input.right || input.brake) {
      this.autoDrive = false
    }

    this.updateEngine(dt, input)
    this.updateSteering(dt, input)
    this.updatePosition(dt)
    this.snapToRoad(dt)
    this.updateVisualTilt(dt, input)

    this.distance += Math.abs(this.speedMs) * dt
    this.wheelSpin += this.speedMs * dt * 1.8
  }

  private updateEngine(dt: number, input: InputState) {
    const targetThrottle = this.autoDrive
      ? 0.28
      : input.forward ? 1.0 : input.backward ? -0.4 : 0.0

    this.throttle = lerp(this.throttle, targetThrottle, dt * 3.5)

    const drivingForce = this.throttle * this.cfg.acceleration
    const brakeForce = (input.brake || input.backward && this.speedMs > 0)
      ? this.cfg.braking : 0

    // Air drag increases with speed²
    const dragForce = 0.018 * this.speedMs * Math.abs(this.speedMs)

    // Rolling resistance
    const rollResist = 0.4 * Math.sign(this.speedMs)

    let accel = drivingForce - dragForce - rollResist
    if (brakeForce > 0) accel -= Math.sign(this.speedMs) * brakeForce

    this.speedMs += accel * dt
    this.speedMs = clamp(this.speedMs, -this.maxSpeedMs * 0.3, this.maxSpeedMs)

    // Auto-drive gentle speed limit
    if (this.autoDrive && this.speedMs > this.maxSpeedMs * 0.35) {
      this.speedMs = lerp(this.speedMs, this.maxSpeedMs * 0.35, dt * 2)
    }

    // Decelerate to stop when no input
    if (!input.forward && !input.backward && !this.autoDrive) {
      this.speedMs *= Math.pow(0.97, dt * 60)
    }
  }

  private updateSteering(dt: number, input: InputState) {
    const speedFactor = clamp(Math.abs(this.speedMs) / 8, 0, 1)
    const maxSteer = lerp(0.0, this.cfg.handling * 0.55, speedFactor)

    const dir = this.autoDrive ? 0 : (input.left ? 1 : input.right ? -1 : 0)
    const targetSteer = dir * maxSteer

    this.steerAngle = lerp(this.steerAngle, targetSteer, dt * 8)

    // Yaw: steer amount × speed
    const yawRate = this.steerAngle * this.speedMs * 0.9
    this.heading += yawRate * dt
    this.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.heading)
  }

  private updatePosition(dt: number) {
    const fwd = this.getForwardDir()
    this.position.x += fwd.x * this.speedMs * dt
    this.position.z += fwd.z * this.speedMs * dt
    this.velocity.copy(fwd).multiplyScalar(this.speedMs)
  }

  private snapToRoad(dt: number) {
    if (this.roadPoints.length < 2) return

    // Find closest road point (search ahead/behind current)
    const searchRange = 60
    let best = this.closestPtIdx
    let bestDist = Infinity

    const start = Math.max(0, this.closestPtIdx - 10)
    const end = Math.min(this.roadPoints.length - 1, this.closestPtIdx + searchRange)

    for (let i = start; i <= end; i++) {
      const d = this.position.distanceTo(this.roadPoints[i].position)
      if (d < bestDist) { bestDist = d; best = i }
    }
    this.closestPtIdx = best

    const rp = this.roadPoints[best]

    // Smoothly snap Y to road surface height
    const targetY = rp.position.y + 0.58
    this.position.y = lerp(this.position.y, targetY, dt * 14)

    // Auto-steer: gently follow road curve
    if (this.autoDrive && this.speedMs > 0.5) {
      const roadHeading = Math.atan2(rp.tangent.x, rp.tangent.z)
      let diff = roadHeading - this.heading
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      this.heading += diff * dt * 1.8
    }
  }

  private updateVisualTilt(dt: number, input: InputState) {
    // Pitch: nose dips under braking, rises under acceleration
    const targetPitch = (this.throttle - (input.brake ? 0.8 : 0)) * 0.04
    this.pitchAngle = lerp(this.pitchAngle, targetPitch, dt * 6)

    // Roll: lean into turns
    const targetRoll = -this.steerAngle * Math.abs(this.speedMs) * 0.12
    this.rollAngle = lerp(this.rollAngle, targetRoll, dt * 8)
  }

  getSpeedKmh(): number { return Math.abs(this.speedMs) * 3.6 }
  getDistanceM(): number { return this.distance }
  getCurrentRoadPoint(): RoadPoint | null { return this.roadPoints[this.closestPtIdx] ?? null }
}
