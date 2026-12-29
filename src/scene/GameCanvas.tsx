import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { NoToneMapping } from 'three'
import { QUALITY } from '../config/game'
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

/** Haqiqiy FPS ni o'lchab turadi. Uzoq to'xtash (boshqa ilovaga o'tish) hisobga olinmaydi. */
function QualityMonitor({ sample }: { sample: (fps: number) => void }) {
  const span = useRef({ since: 0, last: 0, frames: 0 })
  useFrame(() => {
    const now = performance.now()
    const s = span.current
    if (now - s.last > 1000) span.current = { since: now, last: now, frames: 0 }
    else {
      s.last = now
      s.frames++
      if (now - s.since < QUALITY.windowMs) return
      sample((s.frames * 1000) / (now - s.since))
      span.current = { since: now, last: now, frames: 0 }
    }
  })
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
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NoToneMapping }}
      fallback={<p className="no-webgl">{uz.noWebgl}</p>}
    >
      <color attach="background" args={[HORIZON]} />
      <fog attach="fog" args={[HORIZON, 38, 190]} />
      <hemisphereLight args={['#eaf3ff', '#c9c39a', 1.95]} />
      <directionalLight position={SUN} intensity={2.7} color="#ffe9c8" />
      <QualityMonitor sample={sample} />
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
