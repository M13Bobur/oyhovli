import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, Color, Float32BufferAttribute, MeshBasicMaterial, SphereGeometry, Vector3, type Group } from 'three'
import { dotTexture, mergeParts, type Part } from './geometry'
import { seeded } from './random'

export const HORIZON = '#eef3e2'
/** Quyosh tomonga yo'nalish; xonadagi nur dog'lari ham shunga mos. */
export const SUN = new Vector3(-5, 9, 6)

const RADIUS = 140

function dome(): SphereGeometry {
  const geometry = new SphereGeometry(RADIUS, 24, 20)
  const stops: [number, Color][] = [
    [-1, new Color(HORIZON)], [0.02, new Color(HORIZON)], [0.22, new Color('#c4e6f2')], [1, new Color('#8cc7ec')],
  ]
  const position = geometry.getAttribute('position')
  const colors: number[] = []
  const color = new Color()
  for (let i = 0; i < position.count; i++) {
    const height = position.getY(i) / RADIUS
    const next = Math.max(1, stops.findIndex(([at]) => at >= height))
    const [h0, c0] = stops[next - 1]!
    const [h1, c1] = stops[next]!
    color.lerpColors(c0, c1, (height - h0) / (h1 - h0)).toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

const random = seeded(19)
const clouds = mergeParts(
  Array.from({ length: 11 }, (_, i): Part[] => {
    const angle = (i / 11) * Math.PI * 2 + random() * 0.4
    const distance = 85 + random() * 25
    const x = Math.sin(angle) * distance
    const z = Math.cos(angle) * distance
    const y = 28 + random() * 26
    const s = 0.8 + random() * 0.8
    const puff = (d: number, up: number, size: number, shade: number): Part => ({
      shape: 'blob',
      size: [size * s * 1.5, size * s * 0.75, size * s],
      at: [x + Math.cos(angle) * d * s, y + up * s, z - Math.sin(angle) * d * s],
      color: '#ffffff',
      shade,
    })
    return [puff(0, 0, 11, 0.97), puff(8, -0.8, 7.5, 0.95), puff(-8, -1, 8, 0.96), puff(2.5, 2.6, 7, 1)]
  }).flat(),
)

const domeGeometry = dome()
const domeMaterial = new MeshBasicMaterial({ vertexColors: true, side: BackSide, depthWrite: false, fog: false })
const cloudMaterial = new MeshBasicMaterial({ vertexColors: true, fog: false })
const sunAt = SUN.clone().normalize().multiplyScalar(RADIUS * 0.9)

export function Sky() {
  const drift = useRef<Group>(null)
  useFrame((_, delta) => {
    if (drift.current) drift.current.rotation.y += Math.min(delta, 0.1) * 0.004
  })
  return (
    <>
      <mesh geometry={domeGeometry} material={domeMaterial} renderOrder={-2} />
      <sprite position={sunAt} scale={42} renderOrder={-1}>
        <spriteMaterial map={dotTexture} color="#fff3c4" transparent depthWrite={false} fog={false} />
      </sprite>
      <group ref={drift}>
        <mesh geometry={clouds} material={cloudMaterial} />
      </group>
    </>
  )
}
