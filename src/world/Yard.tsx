import { PlaneGeometry, type Matrix4 } from 'three'
import { FENCES, FURNITURE, GATE, HOUSE, OBSTACLES, TREES, YARD, YARD_ITEMS as Y, type Rect, type TreeSpec } from './layout'
import { blobShadowMaterial, matrix, mergeParts, outdoorShade, vertexColorMaterial, type Part } from './geometry'
import { Instances } from './Instances'
import { seeded } from './random'

const C = {
  lawn: ['#bfe0a0', '#b7da97'], path: '#eddfc6', wood: '#d3a477', woodDark: '#a97850', soil: '#a77e60',
  fence: '#fffaf0', trunk: '#b08662',
}

const CROWN = {
  green: ['#93c983', '#a9d794', '#b9e0a2'],
  blossom: ['#f4bcc1', '#f9cfd0', '#fde0dd'],
} as const

function plantBed(r: Rect): Part[] {
  const edge = 0.14
  return [
    { shape: 'box', size: [r.w - 0.1, 0.16, r.d - 0.1], at: [r.x, 0.06, r.z], color: C.soil, shade: 1 },
    ...[-1, 1].flatMap((s): Part[] => [
      { shape: 'box', size: [edge, 0.26, r.d], at: [r.x + s * (r.w / 2 - edge / 2), 0.12, r.z], color: C.wood, shade: 1 },
      { shape: 'box', size: [r.w, 0.26, edge], at: [r.x, 0.12, r.z + s * (r.d / 2 - edge / 2)], color: C.wood, shade: 1 },
    ]),
  ]
}

function tree({ x, z, size: s, kind }: TreeSpec): Part[] {
  const [dark, mid, light] = CROWN[kind]
  return [
    { shape: 'tube', size: [0.24 * s, 1.6 * s, 0.24 * s], at: [x, 0.8 * s, z], color: C.trunk },
    { shape: 'tube', size: [0.34 * s, 0.14 * s, 0.34 * s], at: [x, 0.05 * s, z], color: C.trunk },
    { shape: 'ball', size: [1.5 * s, 1.3 * s, 1.5 * s], at: [x, 2.12 * s, z], color: dark, shade: 1 },
    { shape: 'ball', size: [0.95 * s, 0.85 * s, 0.95 * s], at: [x - 0.32 * s, 2.5 * s, z + 0.1 * s], color: light, shade: 1 },
    { shape: 'ball', size: [0.85 * s, 0.75 * s, 0.85 * s], at: [x + 0.36 * s, 2.36 * s, z + 0.22 * s], color: mid, shade: 1 },
    { shape: 'ball', size: [0.8 * s, 0.7 * s, 0.8 * s], at: [x + 0.05 * s, 2.3 * s, z - 0.4 * s], color: mid, shade: 1 },
  ]
}

const width = YARD.maxX - YARD.minX
const STRIPES = 12
const stripe = width / STRIPES

const lawn = mergeParts([
  ...Array.from({ length: STRIPES }, (_, i): Part => ({
    shape: 'block',
    size: [stripe, 0.16, YARD.maxZ - YARD.minZ],
    at: [YARD.minX + (i + 0.5) * stripe, -0.115, (YARD.minZ + YARD.maxZ) / 2],
    color: C.lawn[i % 2] ?? '#bfe0a0',
  })),
  ...Array.from({ length: 19 }, (_, i): Part => ({
    shape: 'tube',
    size: [1 - (i % 3) * 0.09, 0.06, 0.7],
    at: [Math.sin(i * 1.7) * 0.17, -0.025, 1.3 + i * 0.9],
    rot: [0, Math.sin(i * 2.3) * 0.4, 0],
    color: C.path,
  })),
])

const items = mergeParts([
  ...Object.values(FENCES).flatMap((r) =>
    [0.26, 0.58].map((y): Part => ({
      shape: 'block', size: [Math.max(r.w, 0.05), 0.07, Math.max(r.d, 0.05)], at: [r.x, y, r.z], color: C.fence,
    })),
  ),
  ...plantBed(Y.bedLeft),
  ...plantBed(Y.bedRight),
  { shape: 'box', size: [Y.bench.w, 0.1, 0.5], at: [Y.bench.x, 0.4, Y.bench.z + 0.05], color: C.wood },
  { shape: 'box', size: [Y.bench.w, 0.4, 0.1], at: [Y.bench.x, 0.72, Y.bench.z - 0.25], color: C.wood },
  ...[-0.7, 0.7].map((dx): Part => ({
    shape: 'box', size: [0.12, 0.42, 0.46], at: [Y.bench.x + dx, 0.2, Y.bench.z + 0.05], color: C.woodDark,
  })),
  ...TREES.flatMap(tree),
  // Darvoza
  ...[-1, 1].flatMap((s): Part[] => [
    { shape: 'box', size: [0.2, 1.3, 0.2], at: [s * GATE.halfWidth, 0.62, GATE.z], color: C.wood },
    { shape: 'ball', size: [0.24, 0.22, 0.24], at: [s * GATE.halfWidth, 1.32, GATE.z], color: '#f8d98a' },
  ]),
], outdoorShade)

const pickets: Matrix4[] = Object.values(FENCES).flatMap((r) => {
  const isAlongX = r.w > r.d
  const length = isAlongX ? r.w : r.d
  const count = Math.max(1, Math.round(length / 0.34))
  return Array.from({ length: count }, (_, i) => {
    const offset = ((i + 0.5) / count - 0.5) * length
    return matrix([r.x + (isAlongX ? offset : 0), 0, r.z + (isAlongX ? 0 : offset)], [0, isAlongX ? 0 : Math.PI / 2, 0])
  })
})
const picketGeometry = mergeParts([
  { shape: 'block', size: [0.16, 0.76, 0.06], at: [0, 0.36, 0], color: C.fence },
  { shape: 'block', size: [0.113, 0.113, 0.059], at: [0, 0.74, 0], rot: [0, 0, Math.PI / 4], color: C.fence },
], outdoorShade)

const random = seeded(42)
const onLawn = (x: number, z: number) =>
  !(Math.abs(x) < 0.85 && z > 0) &&
  !(x > HOUSE.minX - 0.4 && x < HOUSE.maxX + 0.4 && z > HOUSE.minZ - 0.4 && z < HOUSE.maxZ + 0.4) &&
  !OBSTACLES.some((o) => Math.abs(x - o.x) < o.w / 2 + 0.1 && Math.abs(z - o.z) < o.d / 2 + 0.1)

function scatter(count: number, minSize: number, maxSize: number): Matrix4[] {
  const spots: Matrix4[] = []
  while (spots.length < count) {
    const x = YARD.minX + 0.2 + random() * (width - 0.4)
    const z = YARD.minZ + 0.2 + random() * (YARD.maxZ - YARD.minZ - 0.4)
    const size = minSize + random() * (maxSize - minSize)
    if (onLawn(x, z)) spots.push(matrix([x, -0.03, z], [0, random() * 6.3, 0], [size, size, size]))
  }
  return spots
}

const blade = (x: number, z: number, height: number, lean: number): Part => ({
  shape: 'gable', size: [0.012, height, 0.055], at: [x, 0, z], rot: [lean, x * 40, lean], color: '#8fc577', shade: 1,
})
const tuftGeometry = mergeParts([blade(0, 0, 0.2, 0.1), blade(0.045, 0.02, 0.15, -0.25), blade(-0.04, -0.02, 0.14, 0.3)])
const tufts = scatter(620, 0.7, 1.35)

const daisyGeometry = mergeParts([
  { shape: 'block', size: [0.014, 0.16, 0.014], at: [0, 0.08, 0], color: '#8fc577' },
  { shape: 'blob', size: [0.1, 0.035, 0.1], at: [0, 0.165, 0], color: '#ffffff' },
  { shape: 'blob', size: [0.045, 0.045, 0.045], at: [0, 0.18, 0], color: '#f9d77e' },
])
const daisies = scatter(110, 0.7, 1.2)

const shadowGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const shadows: Matrix4[] = [
  ...[...Object.values(FURNITURE), Y.bench].map((r) => matrix([r.x, 0.03, r.z], [0, 0, 0], [r.w * 1.5, 1, r.d * 1.45])),
  ...TREES.map((t) => matrix([t.x + 0.25, 0.015, t.z - 0.3], [0, 0, 0], [2.3 * t.size, 1, 2.1 * t.size])),
]

export function Yard({ lite }: { lite: boolean }) {
  return (
    <>
      <mesh geometry={lawn} material={vertexColorMaterial} />
      <mesh geometry={items} material={vertexColorMaterial} />
      <Instances geometry={picketGeometry} material={vertexColorMaterial} matrices={pickets} />
      <Instances geometry={tuftGeometry} material={vertexColorMaterial} matrices={tufts} half={lite} />
      <Instances geometry={daisyGeometry} material={vertexColorMaterial} matrices={daisies} half={lite} />
      <Instances geometry={shadowGeometry} material={blobShadowMaterial} matrices={shadows} renderOrder={1} />
    </>
  )
}
