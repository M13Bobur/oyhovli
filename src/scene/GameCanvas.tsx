import { useState } from 'react'
import { Canvas, type ThreeEvent } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei/core/PerformanceMonitor'
import { NoToneMapping } from 'three'
import { GAME } from '../config/game'
import { usePlayer } from '../stores/player'
import { uz } from '../texts/uz'
import { House } from '../world/House'
import { GROUND_COLOR, Yard } from '../world/Yard'
import { CameraRig } from './CameraRig'
import { LocalPlayer } from './LocalPlayer'
import { TargetMarker } from './TargetMarker'

function onTap(event: ThreeEvent<MouseEvent>) {
  event.stopPropagation()
  if (event.delta > GAME.tapTolerancePx) return
  usePlayer.getState().walkTo({ x: event.point.x, z: event.point.z })
}

export function GameCanvas() {
  const [dpr, setDpr] = useState<number>(Math.min(window.devicePixelRatio, GAME.maxDpr))
  return (
    <Canvas
      className="scene"
      dpr={dpr}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NoToneMapping }}
      fallback={<p className="no-webgl">{uz.noWebgl}</p>}
    >
      <color attach="background" args={[GROUND_COLOR]} />
      <hemisphereLight args={['#fff6ea', '#e2cdb4', 2.1]} />
      <directionalLight position={[-5, 9, 6]} intensity={1.7} color="#ffe9cc" />
      <PerformanceMonitor onDecline={() => setDpr(GAME.minDpr)} />
      <CameraRig />
      <group onClick={onTap}>
        <Yard />
        <House />
      </group>
      <TargetMarker />
      <LocalPlayer />
    </Canvas>
  )
}
