import * as THREE from 'three'
import { CarType } from '@shared/types'
import { CAR_CONFIGS } from '@/config/gameConfig'

export interface WheelMeshes {
  frontLeft: THREE.Group
  frontRight: THREE.Group
  rearLeft: THREE.Group
  rearRight: THREE.Group
}

export class VehicleMeshBuilder {
  static build(carType: CarType): { body: THREE.Group; wheels: WheelMeshes } {
    const cfg = CAR_CONFIGS[carType]
    const color = cfg.colors[0]

    const body = new THREE.Group()
    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.7 })
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x88aabb, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45 })
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 })
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.15, metalness: 0.95 })
    const lightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6 })
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff1100, emissive: 0xff1100, emissiveIntensity: 0.5 })
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 })
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xbbbbcc, roughness: 0.2, metalness: 0.9 })
    const underbodyMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 })

    switch (carType) {
      case 'sedan': return VehicleMeshBuilder.buildSedan(body, bodyMat, glassMat, darkMat, chromeMat, lightMat, tailMat, tireMat, rimMat, underbodyMat, cfg)
      case 'suv':   return VehicleMeshBuilder.buildSUV(body, bodyMat, glassMat, darkMat, chromeMat, lightMat, tailMat, tireMat, rimMat, underbodyMat, cfg)
      case 'sports':return VehicleMeshBuilder.buildSports(body, bodyMat, glassMat, darkMat, chromeMat, lightMat, tailMat, tireMat, rimMat, underbodyMat, cfg)
      case 'truck': return VehicleMeshBuilder.buildTruck(body, bodyMat, glassMat, darkMat, chromeMat, lightMat, tailMat, tireMat, rimMat, underbodyMat, cfg)
      case 'van':   return VehicleMeshBuilder.buildVan(body, bodyMat, glassMat, darkMat, chromeMat, lightMat, tailMat, tireMat, rimMat, underbodyMat, cfg)
      default:      return VehicleMeshBuilder.buildSedan(body, bodyMat, glassMat, darkMat, chromeMat, lightMat, tailMat, tireMat, rimMat, underbodyMat, cfg)
    }
  }

  private static makeWheels(
    cfg: any, tireMat: THREE.Material, rimMat: THREE.Material,
    wheelR: number, wheelW: number
  ): WheelMeshes {
    const makeWheel = () => {
      const g = new THREE.Group()
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 20), tireMat)
      tire.rotation.z = Math.PI / 2
      tire.castShadow = true
      g.add(tire)

      // Rim spokes
      const rimDisc = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.58, wheelR * 0.58, wheelW * 0.6, 6), rimMat)
      rimDisc.rotation.z = Math.PI / 2
      rimDisc.castShadow = true
      g.add(rimDisc)

      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(wheelW * 0.55, wheelR * 0.16, wheelR * 0.84), rimMat)
        spoke.rotation.set(0, 0, angle)
        spoke.position.set(0, 0, 0)
        spoke.castShadow = true
        g.add(spoke)
      }

      // Hub cap
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.14, wheelR * 0.14, wheelW * 0.7, 8), rimMat)
      hub.rotation.z = Math.PI / 2
      g.add(hub)
      return g
    }

    const hw = cfg.trackWidth / 2
    const wb = cfg.wheelBase / 2
    const positions = [
      { x: hw, z: wb },   // front right
      { x: -hw, z: wb },  // front left
      { x: hw, z: -wb },  // rear right
      { x: -hw, z: -wb }, // rear left
    ]
    const wheels = positions.map(p => {
      const w = makeWheel()
      w.position.set(p.x, 0, p.z)
      return w
    })

    return {
      frontRight: wheels[0],
      frontLeft:  wheels[1],
      rearRight:  wheels[2],
      rearLeft:   wheels[3],
    }
  }

  private static buildSedan(
    body: THREE.Group, bm: THREE.Material, gm: THREE.Material,
    dm: THREE.Material, cm: THREE.Material, lm: THREE.Material,
    tm: THREE.Material, tireMat: THREE.Material, rimMat: THREE.Material,
    um: THREE.Material, cfg: any
  ) {
    const wr = 0.33, ww = 0.24

    // Underbody
    const ub = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 4.3), um)
    ub.position.set(0, wr + 0.06, 0); body.add(ub)

    // Lower body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.38, 4.5), bm)
    lower.position.set(0, wr + 0.25, 0); lower.castShadow = true; body.add(lower)

    // Upper body (cabin)
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 2.4), bm)
    cabin.position.set(0, wr + 0.64, 0.1); cabin.castShadow = true; body.add(cabin)

    // Trunk / hood slope
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.1), bm)
    hood.position.set(0, wr + 0.46, 1.55); hood.castShadow = true; body.add(hood)
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.9), bm)
    trunk.position.set(0, wr + 0.46, -1.45); trunk.castShadow = true; body.add(trunk)

    // Windshield front
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.44, 0.06), gm)
    ws.position.set(0, wr + 0.76, 1.2); ws.rotation.x = 0.38; body.add(ws)
    // Rear window
    const rw = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.38, 0.06), gm)
    rw.position.set(0, wr + 0.72, -1.15); rw.rotation.x = -0.35; body.add(rw)
    // Side windows
    for (const sx of [-0.87, 0.87]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.88), gm)
      sw.position.set(sx, wr + 0.78, 0.2); body.add(sw)
      const sw2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.72), gm)
      sw2.position.set(sx, wr + 0.76, -0.72); body.add(sw2)
    }

    // Headlights
    for (const sx of [-0.65, 0.65]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), lm)
      hl.position.set(sx, wr + 0.4, 2.28); body.add(hl)
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.07), tm)
      tl.position.set(sx, wr + 0.4, -2.28); body.add(tl)
    }

    // Bumpers
    const fb = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.22, 0.14), dm)
    fb.position.set(0, wr + 0.18, 2.3); body.add(fb)
    const rb = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.22, 0.14), dm)
    rb.position.set(0, wr + 0.18, -2.3); body.add(rb)

    // Grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.06), dm)
    grille.position.set(0, wr + 0.35, 2.3); body.add(grille)
    const chromeStrip = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.04, 0.12), cm)
    chromeStrip.position.set(0, wr + 0.44, 0); body.add(chromeStrip)

    // Door handles
    for (const sx of [-0.95, 0.95]) {
      const dh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.18), cm)
      dh.position.set(sx, wr + 0.52, 0.2); body.add(dh)
    }

    // Exhaust
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8), cm)
    ex.rotation.x = Math.PI / 2
    ex.position.set(-0.45, wr + 0.08, -2.32); body.add(ex)

    const wheels = VehicleMeshBuilder.makeWheels(cfg, tireMat, rimMat, wr, ww)
    Object.values(wheels).forEach(w => { w.position.y = wr; body.add(w) })

    return { body, wheels }
  }

  private static buildSUV(
    body: THREE.Group, bm: THREE.Material, gm: THREE.Material,
    dm: THREE.Material, cm: THREE.Material, lm: THREE.Material,
    tm: THREE.Material, tireMat: THREE.Material, rimMat: THREE.Material,
    um: THREE.Material, cfg: any
  ) {
    const wr = 0.38, ww = 0.28

    const ub = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 4.5), um)
    ub.position.set(0, wr + 0.07, 0); body.add(ub)

    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 4.6), bm)
    lower.position.set(0, wr + 0.28, 0); lower.castShadow = true; body.add(lower)

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 3.1), bm)
    cabin.position.set(0, wr + 0.82, 0.15); cabin.castShadow = true; body.add(cabin)

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.1, 3.1), bm)
    roof.position.set(0, wr + 1.22, 0.15); roof.castShadow = true; body.add(roof)

    // Windshields
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.58, 0.07), gm)
    ws.position.set(0, wr + 0.9, 1.6); ws.rotation.x = 0.3; body.add(ws)
    const rw = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 0.07), gm)
    rw.position.set(0, wr + 0.88, -1.7); rw.rotation.x = -0.25; body.add(rw)

    for (const sx of [-1.0, 1.0]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 2.2), gm)
      sw.position.set(sx, wr + 0.88, 0.15); body.add(sw)
    }

    for (const sx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.09), lm)
      hl.position.set(sx, wr + 0.44, 2.35); body.add(hl)
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.08), tm)
      tl.position.set(sx, wr + 0.44, -2.35); body.add(tl)
    }

    const fb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.28, 0.18), dm)
    fb.position.set(0, wr + 0.18, 2.36); body.add(fb)
    const rb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.28, 0.18), dm)
    rb.position.set(0, wr + 0.18, -2.36); body.add(rb)

    // Roof rack
    for (let z = -1.2; z <= 1.2; z += 0.6) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.06), cm)
      bar.position.set(0, wr + 1.3, z); body.add(bar)
    }
    for (const sx of [-0.75, 0.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.8), cm)
      rail.position.set(sx, wr + 1.28, 0.15); body.add(rail)
    }

    const wheels = VehicleMeshBuilder.makeWheels(cfg, tireMat, rimMat, wr, ww)
    Object.values(wheels).forEach(w => { w.position.y = wr; body.add(w) })
    return { body, wheels }
  }

  private static buildSports(
    body: THREE.Group, bm: THREE.Material, gm: THREE.Material,
    dm: THREE.Material, cm: THREE.Material, lm: THREE.Material,
    tm: THREE.Material, tireMat: THREE.Material, rimMat: THREE.Material,
    um: THREE.Material, cfg: any
  ) {
    const wr = 0.30, ww = 0.26

    const ub = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.10, 4.3), um)
    ub.position.set(0, wr + 0.05, 0); body.add(ub)

    // Low wide body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.3, 4.35), bm)
    lower.position.set(0, wr + 0.2, 0); lower.castShadow = true; body.add(lower)

    // Wedge-like cabin (rear lower than front)
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.38, 1.9), bm)
    cabin.position.set(0, wr + 0.54, 0.2); cabin.castShadow = true; body.add(cabin)

    // Hood slopes down at front
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 1.5), bm)
    hood.position.set(0, wr + 0.37, 1.4); hood.rotation.x = -0.08; hood.castShadow = true; body.add(hood)

    // Windshield (very raked)
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.36, 0.06), gm)
    ws.position.set(0, wr + 0.65, 1.1); ws.rotation.x = 0.62; body.add(ws)
    const rw = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.06), gm)
    rw.position.set(0, wr + 0.58, -0.82); rw.rotation.x = -0.58; body.add(rw)

    for (const sx of [-0.87, 0.87]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.72), gm)
      sw.position.set(sx, wr + 0.6, 0.22); body.add(sw)
    }

    // Sleek headlights (narrow)
    for (const sx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.07), lm)
      hl.position.set(sx, wr + 0.34, 2.2); body.add(hl)
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.06), tm)
      tl.position.set(sx, wr + 0.34, -2.2); body.add(tl)
    }

    // Spoiler
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.25), bm)
    spoiler.position.set(0, wr + 0.65, -2.1); spoiler.rotation.x = -0.15; body.add(spoiler)
    for (const sx of [-0.7, 0.7]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.25), dm)
      sw.position.set(sx, wr + 0.52, -2.1); body.add(sw)
    }

    // Side skirts
    for (const sx of [-0.97, 0.97]) {
      const sk = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 3.8), dm)
      sk.position.set(sx, wr + 0.12, 0); body.add(sk)
    }

    // Dual exhaust
    for (const sx of [-0.35, 0.35]) {
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8), cm)
      ex.rotation.x = Math.PI / 2
      ex.position.set(sx, wr + 0.1, -2.22); body.add(ex)
    }

    const fb = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.12), dm)
    fb.position.set(0, wr + 0.14, 2.22); body.add(fb)
    const rb = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.12), dm)
    rb.position.set(0, wr + 0.14, -2.22); body.add(rb)

    // Air intake on hood
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 0.5), dm)
    intake.position.set(0, wr + 0.42, 1.2); body.add(intake)

    const wheels = VehicleMeshBuilder.makeWheels(cfg, tireMat, rimMat, wr, ww)
    Object.values(wheels).forEach(w => { w.position.y = wr; body.add(w) })
    return { body, wheels }
  }

  private static buildTruck(
    body: THREE.Group, bm: THREE.Material, gm: THREE.Material,
    dm: THREE.Material, cm: THREE.Material, lm: THREE.Material,
    tm: THREE.Material, tireMat: THREE.Material, rimMat: THREE.Material,
    um: THREE.Material, cfg: any
  ) {
    const wr = 0.40, ww = 0.30

    const ub = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.15, 5.0), um)
    ub.position.set(0, wr + 0.07, 0); body.add(ub)

    // Bed (back)
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 2.2), bm)
    bed.position.set(0, wr + 0.42, -1.2); bed.castShadow = true; body.add(bed)
    // Bed walls
    for (const sx of [-0.98, 0.98]) {
      const bw = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 2.2), bm)
      bw.position.set(sx, wr + 0.64, -1.2); body.add(bw)
    }
    const bedFront = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.48, 0.07), bm)
    bedFront.position.set(0, wr + 0.66, -0.05); body.add(bedFront)
    const bedBack = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.42, 0.07), bm)
    bedBack.position.set(0, wr + 0.64, -2.32); body.add(bedBack)

    // Cab
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.45, 2.6), bm)
    lower.position.set(0, wr + 0.3, 0.92); lower.castShadow = true; body.add(lower)
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.72, 2.0), bm)
    cabin.position.set(0, wr + 0.85, 0.75); cabin.castShadow = true; body.add(cabin)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 2.0), bm)
    roof.position.set(0, wr + 1.26, 0.75); roof.castShadow = true; body.add(roof)

    // Windshield
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.58, 0.07), gm)
    ws.position.set(0, wr + 0.95, 1.75); ws.rotation.x = 0.22; body.add(ws)
    for (const sx of [-1.0, 1.0]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 1.2), gm)
      sw.position.set(sx, wr + 0.92, 0.75); body.add(sw)
    }

    for (const sx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.09), lm)
      hl.position.set(sx, wr + 0.52, 2.16); body.add(hl)
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), tm)
      tl.position.set(sx, wr + 0.62, -2.32); body.add(tl)
    }

    // Big chrome grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.38, 0.07), cm)
    grille.position.set(0, wr + 0.46, 2.16); body.add(grille)

    const fb = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.32, 0.18), dm)
    fb.position.set(0, wr + 0.22, 2.22); body.add(fb)

    // Step rails
    for (const sx of [-1.04, 1.04]) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 2.2), cm)
      step.position.set(sx, wr + 0.14, 0.75); body.add(step)
    }

    const wheels = VehicleMeshBuilder.makeWheels(cfg, tireMat, rimMat, wr, ww)
    Object.values(wheels).forEach(w => { w.position.y = wr; body.add(w) })
    return { body, wheels }
  }

  private static buildVan(
    body: THREE.Group, bm: THREE.Material, gm: THREE.Material,
    dm: THREE.Material, cm: THREE.Material, lm: THREE.Material,
    tm: THREE.Material, tireMat: THREE.Material, rimMat: THREE.Material,
    um: THREE.Material, cfg: any
  ) {
    const wr = 0.36, ww = 0.27

    const ub = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.13, 5.2), um)
    ub.position.set(0, wr + 0.07, 0.1); body.add(ub)

    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.44, 5.2), bm)
    lower.position.set(0, wr + 0.28, 0.1); lower.castShadow = true; body.add(lower)

    const upper = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 4.5), bm)
    upper.position.set(0, wr + 0.94, 0.1); upper.castShadow = true; body.add(upper)

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.1, 4.5), bm)
    roof.position.set(0, wr + 1.48, 0.1); roof.castShadow = true; body.add(roof)

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.72, 0.07), gm)
    ws.position.set(0, wr + 0.98, 2.56); ws.rotation.x = 0.18; body.add(ws)
    for (const sx of [-1.05, 1.05]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.7, 0.9), gm)
      sw.position.set(sx, wr + 1.0, 2.0); body.add(sw)
      const sw2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.65, 1.8), gm)
      sw2.position.set(sx, wr + 1.0, 0.1); body.add(sw2)
    }

    for (const sx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.09), lm)
      hl.position.set(sx, wr + 0.56, 2.64); body.add(hl)
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tm)
      tl.position.set(sx, wr + 0.56, -2.64); body.add(tl)
    }

    const fb = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.28, 0.16), dm)
    fb.position.set(0, wr + 0.2, 2.66); body.add(fb)
    const rb = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.28, 0.16), dm)
    rb.position.set(0, wr + 0.2, -2.66); body.add(rb)

    const wheels = VehicleMeshBuilder.makeWheels(cfg, tireMat, rimMat, wr, ww)
    Object.values(wheels).forEach(w => { w.position.y = wr; body.add(w) })
    return { body, wheels }
  }
}
