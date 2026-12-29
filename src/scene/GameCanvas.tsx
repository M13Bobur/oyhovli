import { useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei/core/PerformanceMonitor'
import { NoToneMapping } from 'three'
import { GAME } from '../config/game'
import { uz } from '../texts/uz'
import { Garden } from '../world/Garden'
import { House } from '../world/House'
import { Interior } from '../world/Interior'
import { Scenery } from '../world/Scenery'
import { bakeGroundShade } from '../world/materials'
import { paintThumbnails } from '../world/thumbnails'
import { HORIZON, Sky } from '../world/Sky'
import { SUN } from '../world/sun'
import { Yard } from '../world/Yard'
import { CameraRig } from './CameraRig'
import { LocalPlayer } from './LocalPlayer'
import { PartnerPlayer } from './PartnerPlayer'

/** Sahna joylashgach bir marta: yerdagi soyalar va ekinlar rasmi. */
function BakeOnce() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    bakeGroundShade(gl, scene)
    paintThumbnails(gl)
  }, [gl, scene])
  return null
}

export function GameCanvas() {
  const [dpr, setDpr] = useState<number>(Math.min(window.devicePixelRatio, GAME.maxDpr))
  /** Kuchsiz telefon: avval tiniqlik, u yetmasa o't-o'lan kamayadi. */
  const [lite, setLite] = useState(false)
  return (
    <Canvas
      className="scene"
      dpr={dpr}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NoToneMapping }}
      fallback={<p className="no-webgl">{uz.noWebgl}</p>}
    >
      <color attach="background" args={[HORIZON]} />
      <fog attach="fog" args={[HORIZON, 38, 190]} />
      <hemisphereLight args={['#eaf3ff', '#c9c39a', 1.95]} />
      <directionalLight position={SUN} intensity={2.7} color="#ffe9c8" />
      <PerformanceMonitor onDecline={() => (dpr > GAME.minDpr ? setDpr(GAME.minDpr) : setLite(true))} />
      <Sky />
      <Scenery lite={lite} />
      <Yard lite={lite} />
      <Garden />
      <House />
      <Interior />
      <BakeOnce />
      <LocalPlayer />
      <PartnerPlayer />
      <CameraRig />
    </Canvas>
  )
}
