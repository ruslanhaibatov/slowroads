import * as THREE from 'three'

export function catmullRom(
  p0: THREE.Vector3, p1: THREE.Vector3,
  p2: THREE.Vector3, p3: THREE.Vector3, t: number
): THREE.Vector3 {
  const t2 = t * t, t3 = t2 * t
  const calc = (a: number, b: number, c: number, d: number) =>
    0.5 * ((2 * b) + (-a + c) * t + (2*a - 5*b + 4*c - d) * t2 + (-a + 3*b - 3*c + d) * t3)
  return new THREE.Vector3(
    calc(p0.x, p1.x, p2.x, p3.x),
    calc(p0.y, p1.y, p2.y, p3.y),
    calc(p0.z, p1.z, p2.z, p3.z),
  )
}

export function catmullRomTangent(
  p0: THREE.Vector3, p1: THREE.Vector3,
  p2: THREE.Vector3, p3: THREE.Vector3, t: number
): THREE.Vector3 {
  const t2 = t * t
  const calc = (a: number, b: number, c: number, d: number) =>
    0.5 * ((-a + c) + 2*(2*a - 5*b + 4*c - d)*t + 3*(-a + 3*b - 3*c + d)*t2)
  return new THREE.Vector3(
    calc(p0.x, p1.x, p2.x, p3.x),
    calc(p0.y, p1.y, p2.y, p3.y),
    calc(p0.z, p1.z, p2.z, p3.z),
  ).normalize()
}

export function seededRandom(seed: number) {
  let s = seed | 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0
    return (s >>> 0) / 0xFFFFFFFF
  }
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

// Simple fractal noise (no external lib needed)
export function noise2D(x: number, z: number): number {
  const X = Math.floor(x) & 255
  const Z = Math.floor(z) & 255
  x -= Math.floor(x)
  z -= Math.floor(z)
  const u = fade(x), v = fade(z)
  const h = (X * 73 + Z * 127) & 255
  const h2 = (X * 73 + (Z+1) * 127) & 255
  const h3 = ((X+1) * 73 + Z * 127) & 255
  const h4 = ((X+1) * 73 + (Z+1) * 127) & 255
  return lerp(
    lerp(grad(h, x, z), grad(h3, x-1, z), u),
    lerp(grad(h2, x, z-1), grad(h4, x-1, z-1), u),
    v
  )
}

function fade(t: number): number { return t * t * t * (t * (t * 6 - 15) + 10) }
function grad(hash: number, x: number, z: number): number {
  const h = hash & 3
  const u = h < 2 ? x : z
  const v = h < 2 ? z : x
  return ((h & 1) ? -u : u) + ((h & 2) ? -v : v)
}

export function fbm(x: number, z: number, octaves = 4): number {
  let val = 0, amp = 0.5, freq = 1, max = 0
  for (let i = 0; i < octaves; i++) {
    val += noise2D(x * freq, z * freq) * amp
    max += amp; amp *= 0.5; freq *= 2
  }
  return val / max
}

export function getTerrainHeight(x: number, z: number, hilliness: number, biomeOffset = 0): number {
  const scale = 0.003
  return fbm(x * scale + biomeOffset, z * scale + biomeOffset, 5) * hilliness * 80
}
