import {
  ATTIC, FURNITURE as F, HOUSE, innerRoof, LAMPS, LOFT, LOFT_FURNITURE as U, STAIRS, UPPER, WALL_HEIGHT as H, WINDOWS, type Rect,
} from './layout'
import {
  bakedMaterial, boxUv, facePart, indoorShade, mergeParts, uprightUv, type Part, type Shade, type Vec3,
} from './geometry'
import { indoorWoodMaterial } from './materials'

/** Tashqi ko'rinishdagi ranglar: iliq yog'och, to'q moviy-yashil, qizil gullar. */
const C = {
  wall: '#ffd096', ceiling: '#ffdcae', floor: '#e0a063', beam: '#a8683c', dark: '#87492a', wood: '#e8ab6c', pale: '#f8d3a0',
  cream: '#f8ecd6', white: '#fffaf0', teal: '#5b9a93', tealDark: '#43807a', red: '#cf5a41', mustard: '#e7ae4e', blush: '#efb3a4',
  leaf: '#76a854', leafDark: '#5c8f45', clay: '#c96a42', stone: '#c4b6a2', stoneDark: '#a39583', iron: '#35373b', glow: '#fff1c4',
}

const block = (size: Vec3, at: Vec3, color: string, rot?: Vec3): Part => ({ shape: 'block', size, at, color, ...(rot && { rot }) })
const box = (size: Vec3, at: Vec3, color: string, rot?: Vec3): Part => ({ shape: 'box', size, at, color, ...(rot && { rot }) })
const tube = (size: Vec3, at: Vec3, color: string): Part => ({ shape: 'tube', size, at, color })
const ball = (size: Vec3, at: Vec3, color: string): Part => ({ shape: 'ball', size, at, color })

const legs = (r: Rect, height: number, floor = 0, inset = 0.07): Part[] =>
  [-1, 1].flatMap((sx) => [-1, 1].map((sz) =>
    block([0.07, height, 0.07], [r.x + sx * (r.w / 2 - inset), floor + height / 2, r.z + sz * (r.d / 2 - inset)], C.dark)))

const stool = (r: Rect, color: string, floor = 0): Part[] => [
  ...legs(r, 0.38, floor),
  tube([r.w, 0.12, r.d], [r.x, floor + 0.42, r.z], color),
]
const potted = (r: Rect, floor = 0, size = 1): Part[] => [
  tube([0.4 * size, 0.38 * size, 0.4 * size], [r.x, floor + 0.19 * size, r.z], C.clay),
  ball([0.62 * size, 0.55 * size, 0.62 * size], [r.x, floor + 0.62 * size, r.z], C.leafDark),
  ball([0.44 * size, 0.46 * size, 0.44 * size], [r.x + 0.06, floor + 0.93 * size, r.z + 0.04], C.leaf),
]
const lamp = (x: number, y: number, z: number, top: number): Part[] => [
  tube([0.03, top - y, 0.03], [x, (top + y) / 2, z], C.dark),
  { ...ball([0.44, 0.4, 0.44], [x, y, z], C.glow), shade: 1 },
]
const tableLamp = (r: Rect, y: number): Part[] => [
  tube([0.12, 0.26, 0.12], [r.x, y + 0.13, r.z], C.teal),
  { shape: 'cone', size: [0.36, 0.28, 0.36], at: [r.x, y + 0.38, r.z], color: C.glow, shade: 1 },
]
const BOOKS = [C.red, C.teal, C.mustard, C.cream, C.tealDark, C.blush]
/** Javondagi kitoblar: devorga parallel qator. */
const books = (x: number, y: number, z0: number, count: number, seed: number): Part[] =>
  Array.from({ length: count }, (_, i) => {
    const height = 0.27 + ((i * 7 + seed * 3) % 4) * 0.035
    return block([0.24, height, 0.09], [x, y + height / 2, z0 + i * 0.105], BOOKS[(i * 5 + seed) % 6]!)
  })

const midX = 0
const width = HOUSE.maxX - HOUSE.minX
const upperEdge = 4.35
const roofMeets = 4.45

/** Peshtoqning ichki yuzasi: deraza o'rni ochiq, tepasi tom qiyaligi bo'yicha kesilgan. */
function gableWall(z: number, y0: number, turn: 1 | -1): Part[] {
  const w = ATTIC.width / 2
  const quad = (x0: number, x1: number, low: number, high: number | null) => {
    const points: Vec3[] = [[x0, low, z], [x1, low, z], [x1, high ?? innerRoof(x1), z], [x0, high ?? innerRoof(x0), z]]
    return facePart(turn === 1 ? points : points.reverse(), C.wall)
  }
  // Qiyalik poldan past tushadigan joyda uchburchak qoladi.
  const edge = (HOUSE.maxX * (innerRoof(0) - y0)) / (innerRoof(0) - innerRoof(HOUSE.maxX))
  return [
    quad(-edge, -w, y0, null), quad(w, edge, y0, null),
    quad(-w, w, y0, ATTIC.bottom), quad(-w, 0, ATTIC.top, null), quad(0, w, ATTIC.top, null),
  ]
}

/** Tomning ichki tomoni, tizmadan devorgacha. */
const slopes: Part[] = [-1, 1].map((s) => {
  const points: Vec3[] = [
    [0, innerRoof(0), HOUSE.minZ], [0, innerRoof(0), LOFT.front],
    [s * roofMeets, innerRoof(roofMeets), LOFT.front], [s * roofMeets, innerRoof(roofMeets), HOUSE.minZ],
  ]
  return facePart(s === 1 ? points.reverse() : points, C.ceiling, s === 1 ? 1.08 : 1)
})

const slabs: Part[] = [
  block([upperEdge * 2, UPPER - H, LOFT.front - LOFT.edgeZ], [midX, (UPPER + H) / 2, (LOFT.front + LOFT.edgeZ) / 2], C.floor),
  block([upperEdge - LOFT.edgeX, UPPER - H, LOFT.edgeZ - HOUSE.minZ], [(upperEdge + LOFT.edgeX) / 2, (UPPER + H) / 2, (LOFT.edgeZ + HOUSE.minZ) / 2], C.floor),
]

const kneeTop = innerRoof(LOFT.half)
const kneeWall = (s: number, z0: number, z1: number): Part =>
  block([0.05, kneeTop - UPPER, z1 - z0], [s * (LOFT.half + 0.02), (kneeTop + UPPER) / 2, (z0 + z1) / 2], C.wall)

const run = (STAIRS.x1 - STAIRS.x0) / STAIRS.steps
const riser = UPPER / STAIRS.steps
const stairZ = (STAIRS.z0 + STAIRS.z1) / 2
const stairD = STAIRS.z1 - STAIRS.z0
const stairs: Part[] = Array.from({ length: STAIRS.steps }, (_, i) => {
  const x = STAIRS.x0 + run * (i + 0.5)
  const top = riser * (i + 0.5)
  return [
    block([run, top - 0.05, stairD - 0.06], [x, (top - 0.05) / 2, stairZ], C.wall),
    block([run + 0.05, 0.05, stairD], [x - 0.02, top - 0.025, stairZ], C.beam),
  ]
}).flat()

/** Qiya yoki tekis tutqich va panjara tayoqchalari. */
const railing = (from: readonly [number, number, number], to: readonly [number, number, number], along: 'x' | 'z'): Part[] => {
  const axis = along === 'x' ? 0 : 2
  const length = to[axis] - from[axis]
  const count = Math.round(length / 0.2)
  const spot = (t: number, y: number): Vec3 =>
    [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + y, from[2] + (to[2] - from[2]) * t]
  return [
    ...Array.from({ length: count - 1 }, (_, i) => block([0.045, 0.84, 0.045], spot((i + 1) / count, 0.42), C.pale)),
    ...[0, 1].map((t) => block([0.12, 1.02, 0.12], spot(t, 0.5), C.beam)),
    along === 'x'
      ? block([Math.hypot(length, to[1] - from[1]), 0.07, 0.1], spot(0.5, 0.88), C.beam, [0, 0, Math.atan2(to[1] - from[1], length)])
      : block([0.1, 0.07, length], spot(0.5, 0.88), C.beam),
  ]
}
const rails: Part[] = [
  ...railing([-LOFT.half, UPPER, LOFT.edgeZ], [LOFT.edgeX, UPPER, LOFT.edgeZ], 'x'),
  ...railing([LOFT.edgeX, UPPER, STAIRS.z1], [LOFT.edgeX, UPPER, LOFT.edgeZ], 'z'),
  ...railing([STAIRS.x0, 0, STAIRS.z1], [STAIRS.x1, UPPER, STAIRS.z1], 'x'),
]

/** Tom to'sinlari: ko'ndalang va qiyalik bo'ylab. */
const beams: Part[] = [
  ...[-3.6, 0, 3.6].map((x) => block([0.18, 0.16, HOUSE.maxZ - LOFT.edgeZ], [x, H - 0.08, LOFT.edgeZ / 2], C.beam)),
  block([upperEdge * 2, 0.34, 0.12], [0, H + 0.05, LOFT.edgeZ - 0.02], C.beam),
  block([0.12, 0.34, LOFT.edgeZ - STAIRS.z1], [LOFT.edgeX - 0.02, H + 0.05, (LOFT.edgeZ + STAIRS.z1) / 2], C.beam),
  block([0.2, 0.2, LOFT.front - HOUSE.minZ], [0, innerRoof(0) - 0.12, (LOFT.front + HOUSE.minZ) / 2], C.beam),
  ...[-6.7, -4.42, -2, 0.4].flatMap((z) => [
    block([(innerRoof(0) - 6.4) * 1.9, 0.14, 0.14], [0, 6.4, z], C.beam),
    ...[-1, 1].map((s) => {
      const reach = 4.3
      const rise = innerRoof(0) - innerRoof(reach)
      return block([Math.hypot(reach, rise), 0.1, 0.14], [s * reach / 2, (innerRoof(0) + innerRoof(reach)) / 2 - 0.05, z], C.beam, [0, 0, -s * Math.atan2(rise, reach)])
    }),
  ]).filter((p) => p.at[2] > LOFT.edgeZ - 0.1 || p.rot || p.at[2] < STAIRS.z1),
]

const wood: Part[] = [
  // Birinchi qavat poli
  block([width, 0.1, HOUSE.maxZ - HOUSE.minZ], [0, -0.045, (HOUSE.maxZ + HOUSE.minZ) / 2], C.floor),
  ...slabs,
  ...slopes,
  ...gableWall(HOUSE.minZ + 0.005, H, 1),
  ...gableWall(LOFT.front, UPPER, -1),
  kneeWall(-1, LOFT.edgeZ, LOFT.front),
  kneeWall(1, HOUSE.minZ, LOFT.front),
  // Chap past devorning ochiq uchi: tom tagidagi uchburchak
  facePart(([
    [-LOFT.half, UPPER, LOFT.edgeZ - 0.01], [-4.2, UPPER, LOFT.edgeZ - 0.01], [-LOFT.half, kneeTop, LOFT.edgeZ - 0.01],
  ] as Vec3[]), C.wall),
  ...stairs,
  ...beams,
]

const { bed, nightstandLeft, nightstandRight, dresser, desk, deskStool, bookcase } = U
const { counter, fridge, table, fireplace: fire, armchair, sofa, coffeeTable: low, shelf } = F
const furnitureWood: Part[] = [
  // Oshxona
  block([counter.w, 0.74, counter.d - 0.04], [counter.x, 0.37, counter.z - 0.02], C.wood),
  block([counter.w + 0.06, 0.07, counter.d + 0.06], [counter.x, 0.78, counter.z], C.dark),
  // Dumaloq stol o'rniga yog'och taxtali stol
  block([table.w, 0.08, table.d], [table.x, 0.7, table.z], C.wood),
  ...legs(table, 0.68, 0, 0.12),
  block([low.w, 0.07, low.d], [low.x, 0.38, low.z], C.wood),
  ...legs(low, 0.36),
  // Kitob javoni
  block([0.05, 1.95, shelf.d], [shelf.x + 0.19, 0.98, shelf.z], C.dark),
  ...[-1, 1].map((s) => block([shelf.w, 1.95, 0.06], [shelf.x, 0.98, shelf.z + s * (shelf.d / 2 - 0.03)], C.wood)),
  ...[0.06, 0.52, 0.99, 1.46, 1.93].map((y) => block([shelf.w, 0.06, shelf.d], [shelf.x, y, shelf.z], C.wood)),
  // Kamin tokchasi
  block([fire.w + 0.14, 0.12, fire.d + 0.16], [fire.x + 0.03, 1.42, fire.z], C.dark),
  // Karavot
  block([bed.w, 0.28, bed.d], [bed.x, UPPER + 0.24, bed.z], C.wood),
  block([bed.w + 0.1, 0.85, 0.1], [bed.x, UPPER + 0.47, bed.z + bed.d / 2 - 0.05], C.beam),
  block([bed.w + 0.1, 0.5, 0.1], [bed.x, UPPER + 0.27, bed.z - bed.d / 2 + 0.05], C.beam),
  ...[nightstandLeft, nightstandRight].flatMap((r) => [
    block([r.w, 0.5, r.d], [r.x, UPPER + 0.27, r.z], C.wood),
    block([r.w + 0.05, 0.05, r.d + 0.05], [r.x, UPPER + 0.54, r.z], C.dark),
  ]),
  // Komod, ish stoli, past kitob javoni
  block([dresser.w, 0.78, dresser.d], [dresser.x, UPPER + 0.41, dresser.z], C.wood),
  block([dresser.w + 0.05, 0.06, dresser.d + 0.05], [dresser.x, UPPER + 0.83, dresser.z], C.dark),
  block([desk.w, 0.07, desk.d], [desk.x, UPPER + 0.75, desk.z], C.wood),
  ...legs(desk, 0.72, UPPER),
  ...[0.05, 0.47, 0.9].map((y) => block([bookcase.w, 0.06, bookcase.d], [bookcase.x, UPPER + y, bookcase.z], C.wood)),
  ...[-1, 0, 1].map((s) => block([bookcase.w, 0.86, 0.06], [bookcase.x, UPPER + 0.47, bookcase.z + s * (bookcase.d / 2 - 0.03)], C.wood)),
]

const curtains: Part[] = WINDOWS.flatMap(({ side, at, width: w, bottom, top }) => {
  // Zina yonidagi derazaga parda ilinmaydi.
  if (side === 'back' && at < 0) return []
  const height = top - bottom + 0.3
  const y = (top + bottom) / 2
  const along = side === 'front' || side === 'back'
  const wall = { front: HOUSE.maxZ - 0.07, back: HOUSE.minZ + 0.07, left: HOUSE.minX + 0.07, right: HOUSE.maxX - 0.07 }[side]
  const piece = (u: number, du: number, py: number, dy: number, color: string): Part =>
    box(along ? [du, dy, 0.09] : [0.09, dy, du], along ? [u, py, wall] : [wall, py, u], color)
  return [
    piece(at - w / 2 - 0.06, 0.3, y, height, C.cream),
    piece(at + w / 2 + 0.06, 0.3, y, height, C.cream),
    piece(at, w + 0.65, top + 0.18, 0.06, C.dark),
  ]
})

const frame = (x: number, y: number, z: number, h: number, w: number, art: string, sun: string, inward: number): Part[] => [
  block([0.05, h, w], [x, y, z], C.dark),
  block([0.07, h - 0.12, w - 0.12], [x, y, z], art),
  ball([0.09, h * 0.35, h * 0.35], [x + inward * 0.012, y - h * 0.05, z], sun),
]

const rug = (x: number, z: number, y: number, size: number): Part[] => [
  { shape: 'disc', size: [size, 1, size], at: [x, y + 0.012, z], color: C.tealDark },
  { shape: 'disc', size: [size * 0.9, 1, size * 0.9], at: [x, y + 0.018, z], color: C.cream },
  { shape: 'disc', size: [size * 0.62, 1, size * 0.62], at: [x, y + 0.024, z], color: C.red },
  { shape: 'disc', size: [size * 0.5, 1, size * 0.5], at: [x, y + 0.03, z], color: C.cream },
]

const plain: Part[] = [
  ...lamp(LAMPS[0].x, LAMPS[0].y, LAMPS[0].z, H),
  ...lamp(LAMPS[1].x, LAMPS[1].y, LAMPS[1].z, innerRoof(LAMPS[1].x)),
  ...curtains,
  ...rug(-1.7, -2.7, 0, 3),
  ...rug(0, -1.8, UPPER, 2.7),
  // Tosh kamin
  block([fire.w, H, 1.15], [fire.x - 0.02, H / 2, fire.z], C.stone),
  ...[-1, 1].map((s) => block([fire.w, 1.38, 0.34], [fire.x, 0.69, fire.z + s * 0.63], C.stoneDark)),
  ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
    block([0.04, 0.2, 0.34], [fire.x + fire.w / 2 - 0.02, 1.62 + Math.floor(i / 2) * 0.33, fire.z - 0.34 + (i % 2) * 0.5 + (Math.floor(i / 2) % 2) * 0.16], C.stoneDark)),
  { ...block([0.05, 0.8, 0.86], [fire.x + fire.w / 2 - 0.01, 0.52, fire.z], '#3a2a24'), shade: 1 },
  block([0.34, 0.08, 1.5], [fire.x + fire.w / 2 + 0.05, 0.05, fire.z], C.stoneDark),
  ...[-0.16, 0.14].map((dz) => ({ ...tube([0.13, 0.55, 0.13], [fire.x + 0.42, 0.2, fire.z + dz], C.dark), rot: [Math.PI / 2, 0.2, 0] as Vec3 })),
  ...([[-0.14, 0.34, '#f08a35'], [0.12, 0.42, '#f6a83f'], [0, 0.28, '#ffdc7a']] as const).map(([dz, h, color]): Part =>
    ({ shape: 'cone', size: [0.1, h, 0.24], at: [fire.x + 0.41, 0.24 + h / 2, fire.z + dz], color, shade: 1 })),
  tube([0.14, 0.2, 0.14], [fire.x + 0.1, 1.58, fire.z - 0.55], C.teal),
  ball([0.2, 0.2, 0.2], [fire.x + 0.1, 1.74, fire.z - 0.55], C.red),
  tube([0.09, 0.16, 0.09], [fire.x + 0.1, 1.56, fire.z + 0.5], C.white),
  // Oshxona eshikchalari, idishlar
  ...[-0.78, 0, 0.78].flatMap((dx) => [
    block([0.7, 0.56, 0.04], [counter.x + dx, 0.38, counter.z + counter.d / 2 - 0.03], C.teal),
    ball([0.05, 0.05, 0.05], [counter.x + dx + 0.26, 0.55, counter.z + counter.d / 2], C.mustard),
  ]),
  tube([0.3, 0.2, 0.3], [counter.x - 0.6, 0.92, counter.z], C.red),
  ball([0.08, 0.08, 0.08], [counter.x - 0.6, 1.05, counter.z], C.cream),
  tube([0.14, 0.16, 0.14], [counter.x + 0.4, 0.9, counter.z + 0.1], C.cream),
  tube([0.14, 0.16, 0.14], [counter.x + 0.62, 0.9, counter.z], C.mustard),
  // Muzlatgich
  box([fridge.w, 1.7, fridge.d - 0.08], [fridge.x, 0.87, fridge.z - 0.04], C.stone),
  box([fridge.w - 0.02, 1, 0.12], [fridge.x, 0.56, fridge.z + 0.38], C.cream),
  box([fridge.w - 0.02, 0.58, 0.12], [fridge.x, 1.39, fridge.z + 0.38], C.cream),
  box([0.05, 0.36, 0.06], [fridge.x - 0.33, 0.8, fridge.z + 0.46], C.mustard),
  box([0.05, 0.26, 0.06], [fridge.x - 0.33, 1.33, fridge.z + 0.46], C.mustard),
  // Stol ustida gul
  tube([0.17, 0.24, 0.17], [table.x, 0.86, table.z], C.teal),
  ball([0.24, 0.2, 0.24], [table.x - 0.06, 1.06, table.z], C.red),
  ball([0.2, 0.18, 0.2], [table.x + 0.1, 1.04, table.z + 0.05], C.mustard),
  ...stool(F.stoolLeft, C.teal),
  ...stool(F.stoolRight, C.red),
  // Divan
  box([sofa.w, 0.36, sofa.d], [sofa.x, 0.24, sofa.z], C.tealDark),
  box([0.3, 0.82, sofa.d], [sofa.x - sofa.w / 2 + 0.15, 0.47, sofa.z], C.tealDark),
  ...[-1, 1].flatMap((s) => [
    box([sofa.w, 0.55, 0.24], [sofa.x, 0.33, sofa.z + s * (sofa.d / 2 - 0.12)], C.tealDark),
    box([0.64, 0.17, 0.78], [sofa.x + 0.14, 0.48, sofa.z + s * 0.4], C.teal),
    // Yostiqlar ikki chetda: yotganda bosh shunga qo'yiladi.
    box([0.46, 0.34, 0.14], [sofa.x + 0.16, 0.7, sofa.z + s * 0.74], s < 0 ? C.mustard : C.cream, [s * 0.35, 0, 0]),
  ]),
  tube([0.12, 0.1, 0.12], [low.x, 0.46, low.z - 0.2], C.white),
  block([0.24, 0.05, 0.32], [low.x + 0.04, 0.44, low.z + 0.25], C.red),
  // Kreslo, kaminga qaragan
  box([armchair.w, 0.36, armchair.d], [armchair.x, 0.23, armchair.z], C.red),
  box([0.24, 0.85, armchair.d], [armchair.x + armchair.w / 2 - 0.12, 0.5, armchair.z], C.red),
  ...[-1, 1].map((s) => box([armchair.w, 0.55, 0.18], [armchair.x, 0.32, armchair.z + s * (armchair.d / 2 - 0.09)], C.red)),
  box([0.55, 0.14, 0.5], [armchair.x - 0.1, 0.45, armchair.z], C.blush),
  ...[0.09, 0.55, 1.02, 1.49].flatMap((y, row) => books(shelf.x, y, shelf.z - 0.6, 11 - ((row * 5) % 4), row)),
  ...potted(F.plantLeft),
  ...potted(F.plantRight),
  ...frame(HOUSE.minX + 0.03, 1.75, -1.1, 0.5, 0.5, C.cream, C.red, 1),
  ...frame(HOUSE.maxX - 0.03, 1.7, -7.2, 0.55, 0.75, C.blush, C.mustard, -1),

  // Ikkinchi qavat: karavot
  box([bed.w - 0.1, 0.24, bed.d - 0.24], [bed.x, UPPER + 0.46, bed.z], C.white),
  box([bed.w - 0.02, 0.22, 1.45], [bed.x, UPPER + 0.51, bed.z - 0.32], C.teal),
  box([bed.w, 0.24, 0.3], [bed.x, UPPER + 0.52, bed.z + 0.3], C.cream),
  box([bed.w + 0.01, 0.2, 0.5], [bed.x, UPPER + 0.54, bed.z - 0.72], C.red),
  ...[-0.44, 0.44].map((dx) => box([0.74, 0.2, 0.44], [bed.x + dx, UPPER + 0.66, bed.z + 0.78], C.white, [-0.25, 0, 0])),
  ...tableLamp(nightstandLeft, UPPER + 0.56),
  ...tableLamp(nightstandRight, UPPER + 0.56),
  ...[-0.42, 0.42].flatMap((dz) => [0.24, 0.6].flatMap((y) => [
    block([0.03, 0.28, 0.74], [dresser.x + dresser.w / 2 + 0.01, UPPER + y, dresser.z + dz], C.pale),
    ball([0.05, 0.05, 0.05], [dresser.x + dresser.w / 2 + 0.04, UPPER + y, dresser.z + dz], C.mustard),
  ])),
  tube([0.14, 0.22, 0.14], [dresser.x, UPPER + 0.97, dresser.z - 0.5], C.cream),
  ball([0.24, 0.2, 0.24], [dresser.x, UPPER + 1.14, dresser.z - 0.5], C.blush),
  block([0.05, 0.34, 0.44], [dresser.x - 0.08, UPPER + 1.03, dresser.z + 0.3], C.dark),
  block([0.06, 0.25, 0.35], [dresser.x - 0.07, UPPER + 1.03, dresser.z + 0.3], C.mustard),
  // Ish stolida xat va chiroq
  ...tableLamp({ ...desk, z: desk.z - 0.48 }, UPPER + 0.79),
  block([0.3, 0.015, 0.4], [desk.x - 0.06, UPPER + 0.795, desk.z + 0.1], C.white),
  block([0.22, 0.02, 0.16], [desk.x - 0.02, UPPER + 0.8, desk.z + 0.46], C.red),
  ...stool(deskStool, C.mustard, UPPER),
  ...books(bookcase.x, UPPER + 0.08, bookcase.z - 0.88, 8, 1),
  ...books(bookcase.x, UPPER + 0.08, bookcase.z + 0.12, 7, 4),
  ...books(bookcase.x, UPPER + 0.5, bookcase.z - 0.88, 7, 2),
  ...books(bookcase.x, UPPER + 0.5, bookcase.z + 0.12, 8, 5),
  ...potted({ ...bookcase, z: bookcase.z + 0.6 }, UPPER + 0.93, 0.5),
  ...potted(U.plant, UPPER, 0.9),
]

/** Yuqori qavat ham o'z poliga nisbatan soyalanadi. */
const shade: Shade = (y, nx, ny, nz) => indoorShade(y > UPPER - 0.01 ? y - UPPER : y, nx, ny, nz)
/** Yog'och teksturasi o'zi to'qroq, shuning uchun yorug'roq olinadi. */
const woodShade: Shade = (...at) => shade(...at) * 1.16
const woodGeometry = mergeParts(wood, woodShade, boxUv(1.6))
const furnitureGeometry = mergeParts([...furnitureWood, ...rails], woodShade, uprightUv(1.6))
const plainGeometry = mergeParts(plain, shade)

export function Interior() {
  return (
    <>
      <mesh geometry={woodGeometry} material={indoorWoodMaterial} />
      <mesh geometry={furnitureGeometry} material={indoorWoodMaterial} />
      <mesh geometry={plainGeometry} material={bakedMaterial} />
    </>
  )
}
