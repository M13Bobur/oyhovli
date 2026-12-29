import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, MeshBasicMaterial, SphereGeometry, type Mesh } from 'three'
import { DRAW } from './order'
import { skyTexture } from './textures'

export const HORIZON = '#c3d6df'

/** Yer chetidan uzoq, kamera chegarasidan (260) yaqin. */
const RADIUS = 230
/** Faqat ufqdan yuqorisi va ozgina pasti. */
const dome = new SphereGeometry(RADIUS, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.53)
const material = new MeshBasicMaterial({ map: skyTexture, side: BackSide, depthWrite: false, fog: false })

export function Sky() {
  const ref = useRef<Mesh>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += Math.min(delta, 0.1) * 0.003
  })
  return <mesh ref={ref} geometry={dome} material={material} renderOrder={DRAW.sky} />
}
