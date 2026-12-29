import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshBasicMaterial, RingGeometry, type BufferGeometry, type Matrix4 } from 'three'
import { flowerState } from '../game/growth'
import { updateTarget, useGarden } from '../stores/garden'
import { speciesGeometry } from './speciesModels'
import { matrix, mergeParts, vertexColorMaterial } from './geometry'
import { Instances } from './Instances'
import { PLOTS, SOIL_Y } from './layout'

const PATCH_Y = SOIL_Y + 0.012
const FLOWER_SCALE = 1.2
const patch = (color: string) =>
  mergeParts([{ shape: 'disc', size: [0.5, 1, 0.5], at: [0, 0, 0], color, shade: 1 }])
const SOIL = { empty: patch('#8a5a3a'), dry: patch('#b98d66'), wet: patch('#5a3622') }
const ring = new RingGeometry(0.27, 0.32, 28).rotateX(-Math.PI / 2)
const ringMaterial = new MeshBasicMaterial({ color: '#fff6d8' })

export function Garden() {
  const flowers = useGarden((s) => s.flowers)
  const now = useGarden((s) => s.now)
  const target = useGarden((s) => s.target)
  useFrame(updateTarget)

  const groups = useMemo(() => {
    const byKey = new Map<string, { geometry: BufferGeometry; matrices: Matrix4[] }>()
    const add = (key: string, geometry: BufferGeometry, m: Matrix4) => {
      const group = byKey.get(key)
      if (group) group.matrices.push(m)
      else byKey.set(key, { geometry, matrices: [m] })
    }
    PLOTS.forEach((plot, i) => {
      const flower = flowers.find((f) => f.plot === i)
      const state = flower && flowerState(flower, now)
      const soil = !state ? 'empty' : state.dry ? 'dry' : 'wet'
      add(soil, SOIL[soil], matrix([plot.x, PATCH_Y, plot.z]))
      if (!flower || !state) return
      const { key, geometry } = speciesGeometry(flower.species, state.stage)
      add(key, geometry, matrix([plot.x, PATCH_Y, plot.z], [0, i * 1.9, 0], [FLOWER_SCALE, FLOWER_SCALE, FLOWER_SCALE]))
    })
    return [...byKey]
  }, [flowers, now])

  const spot = target === null ? undefined : PLOTS[target]
  return (
    <>
      {groups.map(([key, { geometry, matrices }]) => (
        // Soni o'zgarsa, instancing buferi yangidan yaratiladi.
        <Instances key={`${key}:${matrices.length}`} geometry={geometry} material={vertexColorMaterial} matrices={matrices} />
      ))}
      {spot && <mesh geometry={ring} material={ringMaterial} position={[spot.x, PATCH_Y + 0.006, spot.z]} />}
    </>
  )
}
