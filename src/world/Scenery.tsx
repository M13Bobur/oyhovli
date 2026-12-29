import { Color, Float32BufferAttribute, PlaneGeometry, type Matrix4 } from 'three'
import { matrix, vertexColorMaterial } from './geometry'
import { Instances, Scattered } from './Instances'
import { YARD } from './layout'
import { bladeMaterial, lawnMaterial, leafMaterial } from './materials'
import { forestCrown, forestTrunk, shrub } from './plants'
import { DRAW } from './order'
import { seeded } from './random'
import { longGrass } from './grass'

/** Hovli ichida qirqilgan yorqin maysa, tashqarida to'qroq yaylov. */
const ground = (() => {
  const geometry = new PlaneGeometry(260, 260, 52, 52).rotateX(-Math.PI / 2)
  const position = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  const colors: number[] = []
  const near = new Color('#ffffff')
  const far = new Color('#93a372')
  const color = new Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    uv.setXY(i, x / 2.4, z / 2.4)
    const out = Math.max(Math.abs(x) - YARD.maxX, Math.abs(z - 2.5) - 14.5, 0)
    color.lerpColors(near, far, Math.min(1, out / 7)).toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
})()

const random = seeded(7)
const outside = (x: number, z: number, gap: number) =>
  x < YARD.minX - gap || x > YARD.maxX + gap || z < YARD.minZ - gap || z > YARD.maxZ + gap
const nearNeighbour = (x: number, z: number) =>
  Math.hypot(x + 25, z + 12) < 9.5 || Math.hypot(x - 25.5, z + 7) < 9.5

const trees: Matrix4[] = []
while (trees.length < 74) {
  const x = (random() - 0.5) * 100
  const z = 2 + (random() - 0.5) * 100
  // Yo'l davomi va qo'shni hovlilar ochiq.
  if (!outside(x, z, 2.6) || nearNeighbour(x, z) || (Math.abs(x + 4.6) < 4 && z > 0)) continue
  if (Math.hypot(x, z - 2) > 50) continue
  const s = 0.85 + random() * 0.6
  trees.push(matrix([x, -0.05, z], [0, random() * 6.3, 0], [s, s * (0.9 + random() * 0.25), s]))
}

const bushes: Matrix4[] = []
while (bushes.length < 60) {
  const x = (random() - 0.5) * 70
  const z = 2 + (random() - 0.5) * 70
  if (!outside(x, z, 1.4) || nearNeighbour(x, z) || (Math.abs(x + 4.6) < 3 && z > 0)) continue
  const s = 1.6 + random() * 2
  bushes.push(matrix([x, -0.1, z], [0, random() * 6.3, 0], [s * 1.2, s, s * 1.2]))
}

const grass: Matrix4[] = []
while (grass.length < 1500) {
  const x = (random() - 0.5) * 48
  const z = 2.5 + (random() - 0.5) * 50
  if (!outside(x, z, 0.25) || (Math.abs(x + 4.6) < 1.3 && z > 0)) continue
  const s = 0.8 + random() * 0.8
  grass.push(matrix([x, -0.04, z], [0, random() * 6.3, 0], [s, s, s]))
}

/** Uzoqdagi o'rmon devori: ufq chizig'ini yashiradi. */
const farTrees: Matrix4[] = Array.from({ length: 130 }, (_, i) => {
  const a = (i / 130) * Math.PI * 2 + random() * 0.05
  const r = 54 + random() * 24
  const s = 2.1 + random() * 0.8
  return matrix([Math.sin(a) * r, -s * 2.7, 2 + Math.cos(a) * r], [0, random() * 6.3, 0], [s * 1.35, s, s * 1.35])
})

export function Scenery({ lite }: { lite: boolean }) {
  return (
    <>
      <mesh geometry={ground} material={lawnMaterial} position-y={-0.03} renderOrder={DRAW.lawn} />
      <Scattered geometry={forestCrown} material={leafMaterial} renderOrder={DRAW.leaves} matrices={farTrees} />
      <Instances geometry={forestTrunk} material={vertexColorMaterial} matrices={trees} half={lite} castShadow />
      <Scattered geometry={forestCrown} material={leafMaterial} renderOrder={DRAW.leaves} matrices={trees} half={lite} castShadow />
      <Scattered geometry={shrub} material={leafMaterial} renderOrder={DRAW.leaves} matrices={bushes} half={lite} castShadow />
      <Scattered geometry={longGrass} material={bladeMaterial} renderOrder={DRAW.ground} matrices={grass} half={lite} />
    </>
  )
}
