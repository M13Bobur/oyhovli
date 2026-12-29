import { useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { NoToneMapping } from 'three'
import { createQuality, type Quality } from '../game/quality'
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
import { FrameLoop } from './FrameLoop'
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
  const [quality] = useState(() => createQuality(window.devicePixelRatio))
  const [{ dpr, lite }, setQuality] = useState<Quality>(quality.read)
  const sample = (fps: number) => {
    const next = quality.sample(fps)
    if (next.dpr !== dpr || next.lite !== lite) setQuality(next)
  }
  return (
    <Canvas
      className="scene"
      dpr={dpr}
      frameloop="never"
      gl={{ antialias: true, alpha: false, powerPreference: 'default', toneMapping: NoToneMapping }}
      fallback={<p className="no-webgl">{uz.noWebgl}</p>}
    >
      <color attach="background" args={[HORIZON]} />
      <fog attach="fog" args={[HORIZON, 38, 190]} />
      <hemisphereLight args={['#eaf3ff', '#c9c39a', 1.95]} />
      <directionalLight position={SUN} intensity={2.7} color="#ffe9c8" />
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
      <FrameLoop sample={sample} />
    </Canvas>
  )
}
