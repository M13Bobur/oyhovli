import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, PlaneGeometry, type Matrix4 } from 'three'
import {
  BORDERS, FENCE_HEIGHT, FURNITURE, LOFT_FURNITURE, UPPER, GATE, isLawn, PATHS, PATIO, pavingDistance, VEG_SOIL, YARD, YARD_ITEMS as Y, type Rect,
} from './layout'
import {
  blobShadowMaterial, boxUv, matrix, mergeParts, outdoorShade, uprightUv, vertexColorMaterial, type Part,
} from './geometry'
import { shortGrass } from './grass'
import { Instances, Scattered } from './Instances'
import {
  bladeMaterial, bloomMaterial, foliageMaterial, lavenderMaterial, leafMaterial, shingleMaterial, soilMaterial, stoneMaterial, woodMaterial,
} from './materials'
import {
  appleCrown, apples, appleSpots, appleTrunk, billboard, coreColors, cores, heads, lavender, lavenders, POTS, shrub, shrubs,
} from './plants'
import { DRAW } from './order'
import { seeded } from './random'

const C = { fence: '#d27a44', post: '#a9552c', bed: '#dba05c', furniture: '#d08d4c', clay: '#c96a42', iron: '#2b2d31', canvas: '#ecd3b0' }

/** Tosh yo'laklar va stol maydonchasi: bitta yassi geometriya, teksturasi dunyo koordinatasida. */
function paving(): BufferGeometry {
  const at: number[] = []
  const triangle = (...p: (readonly [number, number])[]) => p.forEach(([x, z]) => at.push(x, 0, z))
  const wave = (n: number) => Math.sin(n * 1.9) * 0.09 + Math.sin(n * 4.3) * 0.05
  const disc = (x: number, z: number, r: number) => {
    for (let i = 0; i < 18; i++) {
      const p = (k: number): [number, number] => [x + Math.cos((k / 18) * Math.PI * 2) * r, z + Math.sin((k / 18) * Math.PI * 2) * r]
      triangle([x, z], p(i + 1), p(i))
    }
  }
  for (const { width, points } of PATHS) {
    points.slice(1).forEach((to, i) => {
      const from = points[i]!
      const length = Math.hypot(to[0] - from[0], to[1] - from[1])
      const nx = -(to[1] - from[1]) / length
      const nz = (to[0] - from[0]) / length
      const steps = Math.ceil(length / 0.35)
      const edge = (k: number, side: number): [number, number] => {
        const t = k / steps
        const x = from[0] + (to[0] - from[0]) * t
        const z = from[1] + (to[1] - from[1]) * t
        const half = width / 2 + wave(x * 2 + z * 3 + side * 7)
        return [x + nx * half * side, z + nz * half * side]
      }
      for (let k = 0; k < steps; k++) {
        triangle(edge(k, -1), edge(k + 1, -1), edge(k + 1, 1))
        triangle(edge(k, -1), edge(k + 1, 1), edge(k, 1))
      }
      disc(from[0], from[1], width / 2)
      disc(to[0], to[1], width / 2)
    })
  }
  const { x, z, w, d } = PATIO
  const r = 0.9
  const box = (cx: number, cz: number, bw: number, bd: number) => {
    const [a, b, c, e]: [number, number][] = [
      [cx - bw / 2, cz - bd / 2], [cx + bw / 2, cz - bd / 2], [cx + bw / 2, cz + bd / 2], [cx - bw / 2, cz + bd / 2],
    ]
    triangle(a!, e!, c!)
    triangle(a!, c!, b!)
  }
  box(x, z, w - 2 * r, d)
  box(x, z, w, d - 2 * r)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) disc(x + sx * (w / 2 - r), z + sz * (d / 2 - r), r)

  // Uchburchaklar yuqoriga qarasin.
  for (let i = 0; i < at.length; i += 9) {
    const cross = (at[i + 5]! - at[i + 2]!) * (at[i + 6]! - at[i]!) - (at[i + 3]! - at[i]!) * (at[i + 8]! - at[i + 2]!)
    if (cross < 0) {
      for (const k of [0, 2]) [at[i + 3 + k], at[i + 6 + k]] = [at[i + 6 + k]!, at[i + 3 + k]!]
    }
  }
  const geometry = new BufferGeometry()
  const uv: number[] = []
  const up: number[] = []
  for (let i = 0; i < at.length; i += 3) {
    uv.push(at[i]! / 4.1, at[i + 2]! / 4.1)
    up.push(0, 1, 0)
  }
  geometry.setAttribute('position', new Float32BufferAttribute(at, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(up, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return geometry
}
const stones = paving()

const vegBeds = [Y.vegBack, Y.vegMiddle, Y.vegFront]
const flat = (r: Rect, y: number, inset = 0): Part => ({
  shape: 'block', size: [r.w - inset, 0.04, r.d - inset], at: [r.x, y - 0.02, r.z], color: '#ffffff',
})
const soil = mergeParts([
  flat(VEG_SOIL, -0.012),
  ...Object.values(BORDERS).map((r) => flat(r, -0.008)),
  ...vegBeds.map((r) => flat(r, 0.3, 0.1)),
], () => 1, boxUv(1.1))

const frameOf = (r: Rect, height: number): Part[] => [-1, 1].flatMap((s): Part[] => [
  { shape: 'block', size: [r.w, height, 0.08], at: [r.x, height / 2 - 0.02, r.z + s * (r.d / 2 - 0.04)], color: C.bed },
  { shape: 'block', size: [0.08, height, r.d], at: [r.x + s * (r.w / 2 - 0.04), height / 2 - 0.02, r.z], color: C.bed },
])

const chair = (r: Rect): Part[] => [
  { shape: 'block', size: [0.6, 0.07, 0.6], at: [r.x, 0.42, r.z], color: C.furniture },
  { shape: 'block', size: [0.58, 0.5, 0.06], at: [r.x, 0.78, r.z + 0.27], rot: [0.14, 0, 0], color: C.furniture },
  ...[-1, 1].flatMap((s): Part[] => [
    { shape: 'block', size: [0.06, 0.05, 0.56], at: [r.x + s * 0.28, 0.66, r.z], color: C.post },
    { shape: 'block', size: [0.06, 0.66, 0.06], at: [r.x + s * 0.28, 0.33, r.z - 0.25], color: C.post },
    { shape: 'block', size: [0.06, 0.66, 0.06], at: [r.x + s * 0.28, 0.33, r.z + 0.25], color: C.post },
  ]),
]

const { bench, patioTable: table, shed, crates, grill } = Y
const planks = mergeParts([
  ...vegBeds.flatMap((r) => frameOf(r, 0.36)),
  ...[-0.6, 0.6].flatMap((dx) => frameOf({ x: crates.x + dx, z: crates.z, w: 1.1, d: 1 }, 0.75)),
  // Ayvondagi skameyka
  { shape: 'block', size: [bench.w, 0.08, 0.5], at: [bench.x, 0.4, bench.z + 0.03], color: C.furniture },
  { shape: 'block', size: [bench.w, 0.42, 0.07], at: [bench.x, 0.74, bench.z - 0.24], color: C.furniture },
  ...[-0.72, 0.72].map((dx): Part => ({ shape: 'block', size: [0.1, 0.4, 0.46], at: [bench.x + dx, 0.2, bench.z + 0.02], color: C.post })),
  // Stol va kreslolar
  { shape: 'block', size: [table.w, 0.08, table.d], at: [table.x, 0.72, table.z], color: C.bed },
  ...[-1, 1].flatMap((sx) => [-1, 1].map((sz): Part => ({
    shape: 'block', size: [0.09, 0.7, 0.09], at: [table.x + sx * (table.w / 2 - 0.12), 0.35, table.z + sz * (table.d / 2 - 0.12)], color: C.furniture,
  }))),
  ...chair(Y.chairLeft),
  ...chair(Y.chairRight),
], outdoorShade, boxUv(1.6))

const fenceRun = (x0: number, z0: number, x1: number, z1: number): Part[] => {
  const alongX = z0 === z1
  const length = alongX ? x1 - x0 : z1 - z0
  const posts = Math.round(length / 2.3)
  return [
    {
      shape: 'block', size: alongX ? [length, FENCE_HEIGHT - 0.08, 0.06] : [0.06, FENCE_HEIGHT - 0.08, length],
      at: [(x0 + x1) / 2, FENCE_HEIGHT / 2 - 0.06, (z0 + z1) / 2], color: C.fence,
    },
    ...Array.from({ length: posts + 1 }, (_, i): Part => ({
      shape: 'block', size: [0.13, FENCE_HEIGHT + 0.12, 0.13],
      at: [alongX ? x0 + (i / posts) * length : x0, FENCE_HEIGHT / 2, alongX ? z0 : z0 + (i / posts) * length], color: C.post,
    })),
  ]
}
const E = 0.06
const gateFrom = GATE.x - GATE.halfWidth
const gateTo = GATE.x + GATE.halfWidth
const boards = mergeParts([
  ...fenceRun(YARD.minX - E, YARD.minZ - E, YARD.maxX + E, YARD.minZ - E),
  ...fenceRun(YARD.minX - E, YARD.minZ - E, YARD.minX - E, YARD.maxZ + E),
  ...fenceRun(YARD.maxX + E, YARD.minZ - E, YARD.maxX + E, YARD.maxZ + E),
  ...fenceRun(YARD.minX - E, YARD.maxZ + E, gateFrom, YARD.maxZ + E),
  ...fenceRun(gateTo, YARD.maxZ + E, YARD.maxX + E, YARD.maxZ + E),
  // Past darvoza
  { shape: 'block', size: [GATE.halfWidth * 2 - 0.2, 0.75, 0.05], at: [GATE.x, 0.42, YARD.maxZ + E], color: C.bed },
  // Ombor
  { shape: 'block', size: [shed.w, 1.9, shed.d], at: [shed.x, 0.92, shed.z], color: C.fence },
  { shape: 'block', size: [0.95, 1.6, 0.06], at: [shed.x - 0.2, 0.8, shed.z + shed.d / 2 + 0.02], color: C.bed },
], outdoorShade, uprightUv(1.6))

const shedRoof = mergeParts([
  { shape: 'gable', size: [shed.w + 0.4, 0.95, shed.d + 0.5], at: [shed.x, 1.85, shed.z], color: '#77706e' },
], () => 1, boxUv(2.6))

const props = mergeParts([
  ...POTS.flatMap(({ x, z, size }): Part[] => [
    { shape: 'tube', size: [size * 0.78, size * 0.72, size * 0.78], at: [x, size * 0.36, z], color: C.clay },
    { shape: 'tube', size: [size * 0.94, size * 0.18, size * 0.94], at: [x, size * 0.72, z], color: '#d97a50' },
  ]),
  // Soyabon
  { shape: 'tube', size: [0.07, 2.7, 0.07], at: [table.x, 1.35, table.z], color: C.furniture },
  { shape: 'cone', size: [3.7, 0.72, 3.7], at: [table.x, 2.62, table.z], color: C.canvas, shade: 1 },
  { shape: 'ball', size: [0.12, 0.12, 0.12], at: [table.x, 3, table.z], color: C.furniture },
  // Stol ustidagi idish
  { shape: 'tube', size: [0.34, 0.06, 0.34], at: [table.x - 0.45, 0.79, table.z + 0.1], color: '#ffffff', shade: 1 },
  { shape: 'blob', size: [0.2, 0.16, 0.2], at: [table.x - 0.45, 0.87, table.z + 0.1], color: '#e95d4a', shade: 1 },
  // Mangal
  { shape: 'ball', size: [0.58, 0.44, 0.58], at: [grill.x, 0.72, grill.z], color: C.iron, shade: 1 },
  { shape: 'tube', size: [0.1, 0.05, 0.1], at: [grill.x, 0.96, grill.z], color: '#8a8d92', shade: 1 },
  ...[0, 1, 2].map((i): Part => ({
    shape: 'tube', size: [0.035, 0.6, 0.035], at: [grill.x + Math.cos(i * 2.1) * 0.16, 0.28, grill.z + Math.sin(i * 2.1) * 0.16], color: C.iron,
  })),
], outdoorShade)

const random = seeded(42)
const tufts: Matrix4[] = []
while (tufts.length < 4200) {
  const x = YARD.minX + random() * (YARD.maxX - YARD.minX)
  const z = YARD.minZ + random() * (YARD.maxZ - YARD.minZ)
  if (!isLawn(x, z)) continue
  // Yo'lak chetida qalinroq: tosh bilan maysa chegarasi yumshaydi.
  if (pavingDistance(x, z) > 0.4 && random() < 0.55) continue
  const s = 0.45 + random() * 0.5
  tufts.push(matrix([x, -0.035, z], [0, random() * 6.3, 0], [s, s, s]))
}

const coreGeometry = new IcosahedronGeometry(0.5, 2)
coreGeometry.getAttribute('uv').array.forEach((v, i, all) => { all[i] = v * (i % 2 ? 2 : 4) })
const shadowGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const shadows: Matrix4[] = [...Object.values(FURNITURE), bench].map((r) =>
  matrix([r.x, 0.036, r.z], [0, 0, 0], [r.w * 1.5, 1, r.d * 1.45]))
  .concat(Object.values(LOFT_FURNITURE).map((r) => matrix([r.x, UPPER + 0.036, r.z], [0, 0, 0], [r.w * 1.4, 1, r.d * 1.35])))

export function Yard({ lite }: { lite: boolean }) {
  return (
    <>
      <mesh geometry={stones} material={stoneMaterial} position-y={-0.014} renderOrder={DRAW.ground} />
      <mesh geometry={soil} material={soilMaterial} renderOrder={DRAW.ground} />
      <mesh geometry={planks} material={woodMaterial} castShadow />
      <mesh geometry={boards} material={woodMaterial} castShadow />
      <mesh geometry={shedRoof} material={shingleMaterial} castShadow />
      <mesh geometry={props} material={vertexColorMaterial} castShadow />
      <Scattered geometry={shortGrass} material={bladeMaterial} renderOrder={DRAW.ground} matrices={tufts} half={lite} />
      <Instances geometry={appleTrunk} material={vertexColorMaterial} matrices={appleSpots} castShadow />
      <Instances geometry={apples} material={vertexColorMaterial} matrices={appleSpots} />
      <Instances geometry={appleCrown} material={leafMaterial} renderOrder={DRAW.leaves} matrices={appleSpots} castShadow />
      <Scattered geometry={shrub} material={leafMaterial} renderOrder={DRAW.leaves} matrices={shrubs} castShadow />
      <Instances geometry={coreGeometry} material={foliageMaterial} matrices={cores} colors={coreColors} castShadow />
      <Instances geometry={billboard} material={bloomMaterial} renderOrder={DRAW.leaves} matrices={heads.spots} colors={heads.colors} />
      <Instances geometry={lavender} material={lavenderMaterial} renderOrder={DRAW.leaves} matrices={lavenders} />
      <Instances geometry={shadowGeometry} material={blobShadowMaterial} matrices={shadows} renderOrder={1} />
    </>
  )
}
