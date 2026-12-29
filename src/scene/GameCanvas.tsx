import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei/core/PerformanceMonitor'
import { NoToneMapping } from 'three'
import { GAME } from '../config/game'
import { uz } from '../texts/uz'
import { House } from '../world/House'
import { Yard } from '../world/Yard'
import { CameraRig } from './CameraRig'
import { LocalPlayer } from './LocalPlayer'

export function GameCanvas() {
  const [dpr, setDpr] = useState<number>(Math.min(window.devicePixelRatio, GAME.maxDpr))
  return (
    <Canvas
      className="scene"
      dpr={dpr}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NoToneMapping }}
      fallback={<p className="no-webgl">{uz.noWebgl}</p>}
    >
      <color attach="background" args={['#cfe8f2']} />
      <hemisphereLight args={['#fff6ea', '#e2cdb4', 2.1]} />
      <directionalLight position={[-5, 9, 6]} intensity={1.7} color="#ffe9cc" />
      <PerformanceMonitor onDecline={() => setDpr(GAME.minDpr)} />
      <Yard />
      <House />
      <LocalPlayer />
      <CameraRig />
    </Canvas>
  )
}
