import type { CharacterModelProps } from '../types'
import { Ball, Limb, Rig, type RigLook } from './Rig'

const look: RigLook = {
  fur: '#fdf1e3', belly: '#ffffff', paw: '#fffaf3', eye: '#4a3440', nose: '#e88f95', cheek: '#f7bdb9',
}
const INNER = '#f6bfb8'
const DRESS = '#8fcdb8'
const DRESS_TRIM = '#fff6e6'
const BLOOM = '#f59f97'

/** Bir qulog'i tik, ikkinchisi yarmidan bukilgan; qulog'ida gul, egnida yalpiz rang ko'ylak. */
export function Bunny({ animation }: CharacterModelProps) {
  return (
    <Rig
      animation={animation}
      look={look}
      sleeve={DRESS}
      earLeft={
        <group rotation={[0, 0, -0.2]}>
          <Limb size={[0.16, 0.21, 0.09]} color={look.fur} at={[0, 0.2, 0]} />
          <Limb size={[0.085, 0.16, 0.05]} color={INNER} at={[0, 0.2, 0.035]} />
        </group>
      }
      earRight={
        <group rotation={[0, 0, 0.22]}>
          <Limb size={[0.16, 0.12, 0.09]} color={look.fur} at={[0, 0.11, 0]} />
          <group position={[-0.01, 0.24, 0.02]} rotation={[0.35, 0, 2.1]}>
            <Limb size={[0.155, 0.11, 0.085]} color={look.fur} at={[0, 0.1, 0]} />
            <Limb size={[0.08, 0.08, 0.05]} color={INNER} at={[0, 0.1, 0.03]} />
          </group>
        </group>
      }
      tail={<Ball size={[0.2, 0.2, 0.18]} color={look.belly} at={[0, 0, -0.06]} />}
      face={
        <>
          <Ball size={[0.2, 0.13, 0.12]} color={look.belly} at={[0, 0.15, 0.235]} />
          <Ball size={[0.055, 0.04, 0.04]} color={look.nose} at={[0, 0.19, 0.295]} />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2
            return (
              <Ball
                key={i}
                size={[0.075, 0.075, 0.05]}
                color={BLOOM}
                at={[0.2 + Math.cos(a) * 0.05, 0.43 + Math.sin(a) * 0.05, 0.13]}
              />
            )
          })}
          <Ball size={[0.06, 0.06, 0.06]} color="#f9d77e" at={[0.2, 0.43, 0.15]} />
        </>
      }
      outfit={
        <>
          <Ball size={[0.47, 0.42, 0.43]} color={DRESS} at={[0, 0.44, 0]} />
          <Ball size={[0.54, 0.16, 0.5]} color={DRESS} at={[0, 0.3, 0]} />
          <Ball size={[0.32, 0.1, 0.3]} color={DRESS_TRIM} at={[0, 0.62, 0.02]} />
          <Ball size={[0.05, 0.05, 0.04]} color={BLOOM} at={[0, 0.5, 0.21]} />
          <Ball size={[0.05, 0.05, 0.04]} color={BLOOM} at={[0, 0.41, 0.22]} />
        </>
      }
    />
  )
}
