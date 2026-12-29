import { ConeGeometry, MeshLambertMaterial, PlaneGeometry, type Matrix4 } from 'three'
import { FENCES, FURNITURE, OBSTACLES, YARD, YARD_ITEMS as Y, type Rect } from './layout'
import { blobShadowMaterial, matrix, mergeParts, vertexColorMaterial, type Part } from './geometry'
import { Instances } from './Instances'

export const GROUND_COLOR = '#cfe3b4'

const C = {
  lawn: '#bcdc9c', path: '#ecdcc0', wood: '#cf9f72', woodDark: '#a97850', soil: '#a77e60',
  fence: '#fffaf0', leaf: '#97cb86', leafLight: '#b0da97', blossom: '#f6c1c4', trunk: '#b08662',
}

function plantBed(r: Rect): Part[] {
  const edge = 0.14
  return [
    { shape: 'box', size: [r.w - 0.1, 0.16, r.d - 0.1], at: [r.x, 0.06, r.z], color: C.soil },
    ...[-1, 1].flatMap((s): Part[] => [
      { shape: 'box', size: [edge, 0.26, r.d], at: [r.x + s * (r.w / 2 - edge / 2), 0.12, r.z], color: C.wood },
      { shape: 'box', size: [r.w, 0.26, edge], at: [r.x, 0.12, r.z + s * (r.d / 2 - edge / 2)], color: C.wood },
    ]),
  ]
}

function tree(r: Rect, size: number, crown: string, crownLight: string): Part[] {
  return [
    { shape: 'tube', size: [0.26 * size, 1.1 * size, 0.26 * size], at: [r.x, 0.55 * size, r.z], color: C.trunk },
    { shape: 'ball', size: [1.5 * size, 1.25 * size, 1.5 * size], at: [r.x, 1.45 * size, r.z], color: crown },
    { shape: 'ball', size: [0.95 * size, 0.85 * size, 0.95 * size], at: [r.x - 0.35 * size, 1.95 * size, r.z + 0.1], color: crownLight },
    { shape: 'ball', size: [0.8 * size, 0.7 * size, 0.8 * size], at: [r.x + 0.45 * size, 1.75 * size, r.z + 0.25], color: crownLight },
  ]
}

const rails = Object.values(FENCES).flatMap((r) =>
  [0.2, 0.42].map((y): Part => ({
    shape: 'box',
    size: [Math.max(r.w, 0.05), 0.07, Math.max(r.d, 0.05)],
    at: [r.x, y, r.z],
    color: C.fence,
  })),
)

const stones = Array.from({ length: 9 }, (_, i): Part => ({
  shape: 'tube',
  size: [0.95 - (i % 3) * 0.08, 0.05, 0.68],
  at: [0.4 + Math.sin(i * 1.7) * 0.16, 0.012, 0.75 + i * 0.92],
  rot: [0, Math.sin(i * 2.3) * 0.4, 0],
  color: C.path,
}))

const yardGeometry = mergeParts([
  { shape: 'disc', size: [90, 1, 90], at: [0, -0.1, 1], color: GROUND_COLOR },
  {
    shape: 'box',
    size: [YARD.maxX - YARD.minX + 0.5, 0.16, YARD.maxZ - YARD.minZ + 0.4],
    at: [0, -0.08, (YARD.minZ + YARD.maxZ) / 2 + 0.1],
    color: C.lawn,
  },
  ...stones,
  ...rails,
  ...plantBed(Y.bedLeft),
  ...plantBed(Y.bedRight),
  { shape: 'box', size: [Y.bench.w, 0.1, 0.5], at: [Y.bench.x, 0.42, Y.bench.z + 0.05], color: C.wood },
  { shape: 'box', size: [Y.bench.w, 0.4, 0.1], at: [Y.bench.x, 0.72, Y.bench.z - 0.25], color: C.wood },
  ...[-0.7, 0.7].map((dx): Part => ({
    shape: 'box', size: [0.12, 0.42, 0.46], at: [Y.bench.x + dx, 0.2, Y.bench.z + 0.05], color: C.woodDark,
  })),
  ...tree(Y.treeBig, 1.05, C.leaf, C.leafLight),
  ...tree(Y.treeSmall, 0.85, C.blossom, '#fbd9d6'),
])

const pickets: Matrix4[] = Object.values(FENCES).flatMap((r) => {
  const alongX = r.w > r.d
  const length = alongX ? r.w : r.d
  const count = Math.max(1, Math.round(length / 0.36))
  return Array.from({ length: count }, (_, i) => {
    const offset = ((i + 0.5) / count - 0.5) * length
    return matrix([r.x + (alongX ? offset : 0), 0.32, r.z + (alongX ? 0 : offset)], alongX ? [0, 0, 0] : [0, Math.PI / 2, 0])
  })
})
const picketGeometry = mergeParts([
  { shape: 'box', size: [0.15, 0.6, 0.07], at: [0, 0, 0], color: C.fence },
  { shape: 'ball', size: [0.15, 0.15, 0.08], at: [0, 0.3, 0], color: C.fence },
])

/** Har safar bir xil chiqadigan tasodif: o't joylari o'zgarmaydi. */
function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

const random = seeded(42)
const onLawn = (x: number, z: number) =>
  Math.abs(x - 0.4) > 0.75 &&
  !OBSTACLES.some((o) => Math.abs(x - o.x) < o.w / 2 + 0.12 && Math.abs(z - o.z) < o.d / 2 + 0.12)

const tufts: Matrix4[] = []
while (tufts.length < 170) {
  const x = YARD.minX + 0.2 + random() * (YARD.maxX - YARD.minX - 0.4)
  const z = 0.3 + random() * (YARD.maxZ - 0.6)
  const size = 0.7 + random() * 0.7
  if (onLawn(x, z)) tufts.push(matrix([x, 0.07 * size, z], [random() * 0.4 - 0.2, random() * 6, random() * 0.4 - 0.2], [size, size, size]))
}
const tuftGeometry = new ConeGeometry(0.045, 0.17, 4)
const tuftMaterial = new MeshLambertMaterial({ color: '#93c27a' })

const shadowGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const shadows: Matrix4[] = [
  ...[...Object.values(FURNITURE), Y.bench].map((r) => matrix([r.x, 0.03, r.z], [0, 0, 0], [r.w * 1.5, 1, r.d * 1.45])),
  matrix([Y.treeBig.x, 0.03, Y.treeBig.z], [0, 0, 0], [2.4, 1, 2.2]),
  matrix([Y.treeSmall.x, 0.03, Y.treeSmall.z], [0, 0, 0], [2, 1, 1.8]),
]

export function Yard() {
  return (
    <>
      <mesh geometry={yardGeometry} material={vertexColorMaterial} />
      <Instances geometry={picketGeometry} material={vertexColorMaterial} matrices={pickets} />
      <Instances geometry={tuftGeometry} material={tuftMaterial} matrices={tufts} />
      <Instances geometry={shadowGeometry} material={blobShadowMaterial} matrices={shadows} renderOrder={1} />
    </>
  )
}
