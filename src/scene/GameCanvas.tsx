import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei/core/PerformanceMonitor'
import { NoToneMapping } from 'three'
import { GAME } from '../config/game'
import { uz } from '../texts/uz'
import { Garden } from '../world/Garden'
import { House } from '../world/House'
import { Interior } from '../world/Interior'
import { Scenery } from '../world/Scenery'
import { HORIZON, Sky, SUN } from '../world/Sky'
import { Yard } from '../world/Yard'
import { CameraRig } from './CameraRig'
import { LocalPlayer } from './LocalPlayer'
import { PartnerPlayer } from './PartnerPlayer'

export function GameCanvas() {
  const [dpr, setDpr] = useState<number>(Math.min(window.devicePixelRatio, GAME.maxDpr))
  return (
    <Canvas
      className="scene"
      dpr={dpr}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NoToneMapping }}
      fallback={<p className="no-webgl">{uz.noWebgl}</p>}
    >
      <color attach="background" args={[HORIZON]} />
      <fog attach="fog" args={[HORIZON, 32, 135]} />
      <hemisphereLight args={['#f3f8ff', '#e6dcc4', 2.35]} />
      <directionalLight position={SUN} intensity={1.9} color="#ffe6c4" />
      <PerformanceMonitor onDecline={() => setDpr(GAME.minDpr)} />
      <Sky />
      <Scenery />
      <Yard />
      <Garden />
      <House />
      <Interior />
      <LocalPlayer />
      <PartnerPlayer />
      <CameraRig />
    </Canvas>
  )
}
