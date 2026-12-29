import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { CapsuleGeometry, ConeGeometry, IcosahedronGeometry, MeshLambertMaterial, type Group } from 'three'
import type { AnimationName, CharacterModelProps } from '../types'
import { phaseStep, swingAngle } from '../../game/gait'
import { mergePieces } from './merge'
import { locomotionPose, mixPose, POSES, smoothstep, type Pose } from './poses'

const LOCOMOTION: ReadonlySet<AnimationName> = new Set(['idle', 'walk', 'run'])
const BLEND_SECONDS = 0.2
const LANDING_SECONDS = 0.24

const ball = new IcosahedronGeometry(0.5, 3)
const limb = new CapsuleGeometry(0.5, 1, 4, 10)
const cone = new ConeGeometry(0.5, 1, 12)
const materials = new Map<string, MeshLambertMaterial>()

function paint(color: string): MeshLambertMaterial {
  let material = materials.get(color)
  if (!material) materials.set(color, (material = new MeshLambertMaterial({ color })))
  return material
}

type Vec3 = [number, number, number]
interface PieceProps {
  size: Vec3
  color: string
  at?: Vec3
  rot?: Vec3
}

export const Ball = ({ size, color, at, rot }: PieceProps) => (
  <mesh geometry={ball} material={paint(color)} scale={size} position={at} rotation={rot} />
)

/** Kapsula: size = [qalinlik, uzunlikning yarmi, qalinlik]. */
export const Limb = ({ size, color, at, rot }: PieceProps) => (
  <mesh geometry={limb} material={paint(color)} scale={size} position={at} rotation={rot} />
)

export const Cone = ({ size, color, at, rot }: PieceProps) => (
  <mesh geometry={cone} material={paint(color)} scale={size} position={at} rotation={rot} />
)

export interface RigLook {
  fur: string
  belly: string
  paw: string
  eye: string
  nose: string
  cheek: string
}

interface RigProps extends CharacterModelProps {
  look: RigLook
  earLeft: ReactNode
  earRight: ReactNode
  tail: ReactNode
  /** Tumshuq va yuzdagi belgilar. */
  face: ReactNode
  outfit: ReactNode
  sleeve: string
}

const EAR_X = 0.15

/** Ikki oyoqli kichik jonzot skeleti. Personajlar faqat ko'rinishi bilan farq qiladi. */
export function Rig({ animation, look, earLeft, earRight, tail, face, outfit, sleeve }: RigProps) {
  const hips = useRef<Group>(null)
  const head = useRef<Group>(null)
  const eyes = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)
  const legL = useRef<Group>(null)
  const legR = useRef<Group>(null)
  const earL = useRef<Group>(null)
  const earR = useRef<Group>(null)
  const tailRef = useRef<Group>(null)
  const motion = useRef({ pose: null as Pose | null, from: null as Pose | null, kind: '', fade: 1, phase: 0, landing: 1 })

  useLayoutEffect(() => {
    const moving = [hips, legL, legR, armL, armR, tailRef, head, eyes, earL, earR].flatMap((r) => r.current ?? [])
    return mergePieces(moving)
  }, [])

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const dt = Math.min(delta, 0.1)
    const { name, speed, vy } = animation.current
    const m = motion.current
    const moving = LOCOMOTION.has(name)
    const kind = moving ? 'move' : name

    // Tur almashganda oxirgi holatdan yangisiga o'tadi; qadam ichida kechikish yo'q.
    if (kind !== m.kind) {
      if (m.kind === 'jump') m.landing = 0
      m.from = m.pose
      m.fade = 0
      m.kind = kind
    }
    m.fade = Math.min(1, m.fade + dt / BLEND_SECONDS)
    m.landing = Math.min(1, m.landing + dt / LANDING_SECONDS)
    if (moving) m.phase = (m.phase + phaseStep(speed, dt)) % (Math.PI * 2)

    const context = { t, phase: m.phase, swing: swingAngle(speed), vy }
    const target = moving ? locomotionPose(context, speed) : POSES[name](context)
    const pose = m.from && m.fade < 1 ? mixPose(m.from, target, smoothstep(m.fade, 0, 1)) : target
    m.pose = pose
    const squash = Math.sin(Math.PI * m.landing) * 0.13
    if (hips.current) {
      hips.current.position.y = pose.hipY
      hips.current.rotation.set(pose.lean, 0, pose.sway)
      hips.current.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5)
    }
    head.current?.rotation.set(pose.headX, 0, pose.headZ)
    armL.current?.rotation.set(pose.armLX, 0, pose.armLZ)
    armR.current?.rotation.set(pose.armRX, 0, pose.armRZ)
    if (legL.current && legR.current) {
      // Oyoq egilgan tanaga emas, yerga nisbatan tebranadi.
      legL.current.rotation.x = pose.legLX - pose.lean
      legR.current.rotation.x = pose.legRX - pose.lean
      legL.current.position.y = 0.23 + pose.legLY
      legR.current.position.y = 0.23 + pose.legRY
    }
    earL.current?.rotation.set(pose.ears, 0, 0)
    earR.current?.rotation.set(pose.ears, 0, 0)
    tailRef.current?.rotation.set(pose.tailX, pose.tailY, 0)
    if (eyes.current) eyes.current.scale.y = t % 3.7 < 0.13 ? 0.12 : 1
  })

  const leg = (
    <>
      <Limb size={[0.15, 0.09, 0.15]} color={look.fur} at={[0, -0.09, 0]} />
      <Ball size={[0.17, 0.11, 0.25]} color={look.paw} at={[0, -0.175, 0.04]} />
    </>
  )
  const arm = (
    <>
      <Limb size={[0.13, 0.1, 0.13]} color={sleeve} at={[0, -0.08, 0]} />
      <Ball size={[0.135, 0.13, 0.135]} color={look.paw} at={[0, -0.2, 0]} />
    </>
  )

  return (
    <group ref={hips}>
      <group ref={legL} position={[0.105, 0.23, 0]}>{leg}</group>
      <group ref={legR} position={[-0.105, 0.23, 0]}>{leg}</group>
      <Ball size={[0.44, 0.5, 0.4]} color={look.fur} at={[0, 0.42, 0]} />
      {outfit}
      <group ref={armL} position={[0.185, 0.56, 0.01]}>{arm}</group>
      <group ref={armR} position={[-0.185, 0.56, 0.01]}>{arm}</group>
      <group ref={tailRef} position={[0, 0.33, -0.17]}>{tail}</group>
      <group ref={head} position={[0, 0.6, 0.01]}>
        <Ball size={[0.64, 0.54, 0.56]} color={look.fur} at={[0, 0.25, 0]} />
        {face}
        <group ref={eyes} position={[0, 0.25, 0]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.135, 0, 0.245]}>
              <Ball size={[0.075, 0.1, 0.05]} color={look.eye} />
              <Ball size={[0.026, 0.03, 0.02]} color="#ffffff" at={[0.014, 0.022, 0.022]} />
            </group>
          ))}
        </group>
        <Ball size={[0.11, 0.065, 0.05]} color={look.cheek} at={[0.215, 0.165, 0.195]} rot={[0, 0.75, 0]} />
        <Ball size={[0.11, 0.065, 0.05]} color={look.cheek} at={[-0.215, 0.165, 0.195]} rot={[0, -0.75, 0]} />
        <group ref={earL} position={[EAR_X, 0.44, -0.01]}>{earLeft}</group>
        <group ref={earR} position={[-EAR_X, 0.44, -0.01]}>{earRight}</group>
      </group>
    </group>
  )
}
