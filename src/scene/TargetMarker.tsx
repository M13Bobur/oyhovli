import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh } from 'three'
import { usePlayer } from '../stores/player'

export function TargetMarker() {
  const target = usePlayer((s) => s.target)
  const ref = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    ref.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 6) * 0.12)
  })
  if (!target) return null
  return (
    <mesh ref={ref} position={[target.x, 0.05, target.z]} rotation-x={-Math.PI / 2} renderOrder={3}>
      <ringGeometry args={[0.17, 0.24, 28]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.85} depthWrite={false} />
    </mesh>
  )
}
