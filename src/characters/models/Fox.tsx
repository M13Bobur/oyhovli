import type { CharacterModelProps } from '../types'
import { Ball, Cone, Limb, Rig, type RigLook } from './Rig'

const look: RigLook = {
  fur: '#eda06b', belly: '#fff0dc', paw: '#8a5a4a', eye: '#3d2c33', nose: '#5b3a3a', cheek: '#f2857a',
}
const SCARF = '#6f8fc9'
const SCARF_DARK = '#5b79b3'

const ear = (
  <>
    <Cone size={[0.27, 0.32, 0.15]} color={look.fur} at={[0, 0.1, 0]} />
    <Cone size={[0.125, 0.145, 0.085]} color={look.paw} at={[0, 0.2, 0]} />
    <Cone size={[0.15, 0.19, 0.06]} color={look.belly} at={[0, 0.06, 0.055]} rot={[-0.17, 0, 0]} />
  </>
)

/** Katta momiq dum, uchburchak quloq va ko'k sharf. */
export function Fox({ animation }: CharacterModelProps) {
  return (
    <Rig
      animation={animation}
      look={look}
      sleeve={look.fur}
      earLeft={<group position={[0.03, -0.02, 0]} rotation={[0, 0, -0.35]}>{ear}</group>}
      earRight={<group position={[-0.03, -0.02, 0]} rotation={[0, 0, 0.35]}>{ear}</group>}
      tail={
        <group rotation={[0.35, 0.55, 0]}>
          <Ball size={[0.18, 0.18, 0.28]} color={look.fur} at={[0, 0, -0.1]} />
          <Ball size={[0.32, 0.32, 0.42]} color={look.fur} at={[0, 0.07, -0.32]} rot={[0.4, 0, 0]} />
          <Ball size={[0.23, 0.25, 0.28]} color={look.belly} at={[0, 0.19, -0.5]} rot={[0.6, 0, 0]} />
        </group>
      }
      face={
        <>
          <Ball size={[0.3, 0.2, 0.16]} color={look.belly} at={[0, 0.13, 0.2]} />
          <Ball size={[0.17, 0.12, 0.16]} color={look.belly} at={[0, 0.16, 0.27]} />
          <Ball size={[0.07, 0.05, 0.05]} color={look.nose} at={[0, 0.205, 0.345]} />
          {[-1, 1].map((s) => (
            <Ball key={s} size={[0.2, 0.2, 0.3]} color={look.belly} at={[s * 0.235, 0.11, 0.08]} rot={[0, 0, s * 0.5]} />
          ))}
        </>
      }
      outfit={
        <>
          <Ball size={[0.32, 0.4, 0.2]} color={look.belly} at={[0, 0.41, 0.125]} />
          <Ball size={[0.41, 0.15, 0.39]} color={SCARF} at={[0, 0.61, 0.01]} />
          <Limb size={[0.12, 0.09, 0.06]} color={SCARF_DARK} at={[0.11, 0.49, 0.2]} rot={[-0.1, 0, 0.12]} />
        </>
      }
    />
  )
}
