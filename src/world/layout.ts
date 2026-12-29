/** Dunyo xaritasi. Birlik: metr. X o'ngga, Z uydan darvoza tomonga. */
export interface Rect {
  x: number
  z: number
  w: number
  d: number
}

/**
 * Yo'lni to'sadigan narsa. `base` va `top` — ko'rinadigan balandligi, kamera uchun.
 * O'yinchini o'z qavatida istalgan balandlikda to'sadi: ustiga chiqib bo'lmaydi.
 */
export interface Collider extends Rect {
  top: number
  base?: number
  /** Oyog'i shundan baland bo'lganga xalaqit bermaydi: birinchi qavat narsalari ikkinchisida turganni to'smaydi. */
  over?: number
}

/** Kamera kira olmaydigan hajm. */
export interface Blocker extends Rect {
  y0: number
  y1: number
}

const rect = (x: number, z: number, w: number, d: number, top: number): Collider => ({ x, z, w, d, top })
const between = (x0: number, x1: number, z0: number, z1: number, top: number): Collider =>
  rect((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, top)

/** Uy ichi. Old tomonida ayvon bor, ayvon tepasini ham tom yopadi. */
export const HOUSE = { minX: -4.3, maxX: 4.3, minZ: -9, maxZ: 0 } as const
export const YARD = { minX: -14, maxX: 14, minZ: -12, maxZ: 17 } as const
export const WALL_THICKNESS = 0.2
export const WALL_HEIGHT = 2.9
export const DOOR = { x: 0, width: 1.7, height: 2.25 } as const
export const PORCH = { front: 2.4, postX: [-4.35, -1.45, 1.45, 4.35], railTop: 0.85 } as const
export const SPAWN = { x: 0, z: 10.9 } as const

/** Baland uchburchak tom: tizma Z o'qi bo'ylab, uydan ayvon ustigacha. */
export const ROOF = { halfWidth: 5, eave: 2.4, ridge: 7.7, front: PORCH.front + 0.4, back: HOUSE.minZ - 0.6 } as const

/** Ikkinchi qavat polining balandligi. */
export const UPPER = 3.1
/** Ikkinchi qavat: old tomonda yotoq, o'ngda orqagacha ayvoncha. Orqa-chap burchak ochiq, zina shu yerda. */
export const LOFT = { half: 2.6, front: 2.3, edgeZ: -4.4, edgeX: 0.7 } as const
/** Orqa devor bo'ylab o'ngga ko'tariladi. */
export const STAIRS = { x0: -2.95, x1: LOFT.edgeX, z0: HOUSE.minZ, z1: HOUSE.minZ + 1.25, steps: 14 } as const
/** Tomning ichki yuzasi. */
export const innerRoof = (x: number): number =>
  ROOF.ridge - 0.13 - (Math.abs(x) * (ROOF.ridge - ROOF.eave)) / ROOF.halfWidth
/** Cherdak derazasi: old va orqa peshtoqda bir xil. */
export const ATTIC = { bottom: 4.15, top: 5.75, width: 1.5 } as const

const STEP_UP = 0.4
/** Shu nuqtada `y` balandlikdagi oyoq ostidagi pol. Zina silliq qiyalik deb olinadi. */
export function floorAt(x: number, z: number, y = 0): number {
  if (x > STAIRS.x0 && x <= STAIRS.x1 && z > STAIRS.z0 && z < STAIRS.z1) {
    const height = ((x - STAIRS.x0) / (STAIRS.x1 - STAIRS.x0)) * UPPER
    return height <= y + STEP_UP ? height : 0
  }
  const loft = Math.abs(x) < LOFT.half && z > HOUSE.minZ && z < LOFT.front && (z > LOFT.edgeZ || x > LOFT.edgeX)
  return loft && UPPER <= y + STEP_UP ? UPPER : 0
}

export const CHIMNEY = { x: 1.8, z: -3.4, top: 8.1 } as const
/** Osma chiroqlar: divan ustida va zina yonidagi baland bo'shliqda. */
export const LAMPS = [{ x: -0.4, y: 2.42, z: -2.6 }, { x: -1.8, y: 3.6, z: -5.9 }] as const
export const GATE = { x: -4.5, halfWidth: 1.15 } as const

export interface WindowSpec {
  side: 'front' | 'back' | 'left' | 'right'
  /** Devor bo'ylab markazi (X yoki Z). */
  at: number
  width: number
  bottom: number
  top: number
}

export const WINDOWS: readonly WindowSpec[] = [
  { side: 'front', at: -2.75, width: 1.3, bottom: 0.95, top: 2.15 },
  { side: 'front', at: 2.75, width: 1.3, bottom: 0.95, top: 2.15 },
  { side: 'back', at: -3, width: 1.5, bottom: 1.2, top: 2.25 },
  { side: 'back', at: 2.1, width: 1.7, bottom: 1.2, top: 2.25 },
  { side: 'left', at: -3.7, width: 1.8, bottom: 1.05, top: 2.2 },
  { side: 'right', at: -4.9, width: 2, bottom: 0.95, top: 2.2 },
]

export const FURNITURE = {
  counter: rect(2.05, -8.55, 2.4, 0.8, 1.05),
  fridge: rect(3.75, -8.5, 0.9, 0.85, 1.75),
  table: rect(2.55, -4.9, 1.2, 1.2, 1.12),
  stoolLeft: rect(1.55, -4.9, 0.45, 0.45, 0.5),
  stoolRight: rect(3.55, -4.9, 0.45, 0.45, 0.5),
  fireplace: rect(-3.95, -6.2, 0.7, 1.6, 2.9),
  armchair: rect(-2, -5.3, 0.85, 0.85, 0.95),
  sofa: rect(-3.75, -2.7, 0.95, 2.1, 0.92),
  coffeeTable: rect(-2.2, -2.7, 0.6, 1.1, 0.45),
  shelf: rect(4.05, -2.4, 0.45, 1.5, 2),
  plantRight: rect(3.8, -0.6, 0.6, 0.6, 1.15),
  plantLeft: rect(-3.8, -0.6, 0.6, 0.6, 1.15),
} as const satisfies Record<string, Collider>

const up = (x: number, z: number, w: number, d: number, height: number): Collider =>
  ({ x, z, w, d, base: UPPER, top: UPPER + height })
/** Ikkinchi qavat jihozlari. */
export const LOFT_FURNITURE = {
  bed: up(0, 1.05, 1.9, 2.4, 1),
  nightstandLeft: up(-1.35, 1.95, 0.55, 0.55, 0.95),
  nightstandRight: up(1.35, 1.95, 0.55, 0.55, 0.95),
  dresser: up(-2.33, -1.7, 0.5, 1.7, 0.9),
  desk: up(2.28, -1.5, 0.6, 1.4, 0.8),
  deskStool: up(1.65, -1.5, 0.42, 0.42, 0.5),
  bookcase: up(2.35, -6.3, 0.45, 2, 0.95),
  plant: up(2.25, -8.55, 0.5, 0.5, 1.05),
} as const satisfies Record<string, Collider>

const VEG = { x: 10.2, w: 3.8, d: 1.2, top: 0.36 } as const

export const YARD_ITEMS = {
  bench: rect(-2.9, 0.65, 1.7, 0.6, 0.95),
  // Uchta ko'tarma egat: hammasini o'yinchilar ekadi.
  vegBack: rect(VEG.x, -3.6, VEG.w, VEG.d, VEG.top),
  vegMiddle: rect(VEG.x, -1, VEG.w, VEG.d, VEG.top),
  vegFront: rect(VEG.x, 1.6, VEG.w, VEG.d, VEG.top),
  shed: rect(11.2, -9.3, 2.8, 2.6, 2.7),
  crates: rect(8.2, -10.4, 2.4, 1, 0.75),
  patioTable: rect(8.6, 10.6, 1.9, 1.1, 0.75),
  chairLeft: rect(8, 11.75, 0.6, 0.6, 0.9),
  chairRight: rect(9.25, 11.75, 0.6, 0.6, 0.9),
  grill: rect(11.3, 12.8, 0.6, 0.6, 0.95),
  patioPots: rect(12.05, 9.6, 0.7, 1.5, 0.95),
  junctionPots: rect(3.7, 6.75, 1.9, 0.9, 0.95),
} as const satisfies Record<string, Collider>

/** Gulzorlar: butalar shu to'rtburchaklar ichida o'sadi. */
export const BORDERS = {
  left: rect(-13.35, 2, 1.1, 27, 0.95),
  back: rect(-3.1, -11.4, 19.3, 1, 0.95),
  right: rect(13.35, 4.7, 1.1, 23.4, 0.95),
  houseSide: rect(5, -4.4, 0.9, 8.6, 0.95),
  porchLeft: rect(-2.95, 2.95, 2.8, 0.7, 0.7),
  porchRight: rect(2.95, 2.95, 2.8, 0.7, 0.7),
  lawn: rect(-6.4, 8, 3.8, 1, 0.8),
  island: rect(4, 15, 2.4, 0.9, 0.8),
} as const satisfies Record<string, Collider>

/** Egat tuprog'ining balandligi. */
export const SOIL_Y = 0.3
/** Ekish joylari, raqami bazadagi plot_index: har egatda 4 tadan. */
export const PLOTS: readonly { x: number; z: number }[] = [YARD_ITEMS.vegFront, YARD_ITEMS.vegMiddle, YARD_ITEMS.vegBack]
  .flatMap((bed) => [-1.35, -0.45, 0.45, 1.35].map((dx) => ({ x: bed.x + dx, z: bed.z })))

/** Tosh yo'laklar: markaziy chiziq va eni. */
export const PATHS: readonly { width: number; points: readonly (readonly [number, number])[] }[] = [
  { width: 2.4, points: [[-4.7, 27], [-4.5, 17], [-4, 14.4], [-2.4, 12], [-0.6, 9.9], [0, 7.6], [0, 2.4]] },
  { width: 1.9, points: [[-5, 4.1], [0, 4.4], [4.6, 4.3], [6.1, 3.2], [6.4, 1.2], [6.4, -9.6]] },
  { width: 1.9, points: [[-0.6, 8.9], [2.6, 8.6], [6.2, 9.8]] },
]
export const PATIO = rect(8.9, 11.2, 7, 6.2, 0)
export const VEG_SOIL = rect(10.2, -0.9, 4.5, 7.6, 0)

const segmentDistance = (x: number, z: number, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number]) => {
  const dx = bx - ax
  const dz = bz - az
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - ax - dx * t, z - az - dz * t)
}
const outsideRect = (x: number, z: number, r: Rect) =>
  Math.max(Math.abs(x - r.x) - r.w / 2, Math.abs(z - r.z) - r.d / 2)

/** Tosh yotqizilgan joygacha masofa; manfiy bo'lsa, nuqta tosh ustida. */
export const pavingDistance = (x: number, z: number): number =>
  Math.min(
    outsideRect(x, z, PATIO),
    ...PATHS.flatMap(({ width, points }) =>
      points.slice(1).map((p, i) => segmentDistance(x, z, points[i]!, p) - width / 2)),
  )

/** O't o'sadigan ochiq joy. */
export const isLawn = (x: number, z: number): boolean =>
  pavingDistance(x, z) > 0.03 &&
  !(Math.abs(x) < 4.8 && z > HOUSE.minZ - 0.3 && z < PORCH.front + 0.3) &&
  outsideRect(x, z, VEG_SOIL) > 0.05 &&
  [...Object.values(YARD_ITEMS), ...Object.values(BORDERS)].every((r) => outsideRect(x, z, r) > 0.05)

export interface TreeSpec {
  x: number
  z: number
  size: number
}

/** Chap maysazordagi olma daraxtlari. */
export const TREES: readonly TreeSpec[] = [
  { x: -7.6, z: -7.4, size: 1.35 },
  { x: -10.8, z: -4.2, size: 1.45 },
  { x: -7.7, z: -1.6, size: 1.3 },
  { x: -10.9, z: 2.4, size: 1.45 },
  { x: -10, z: 12.6, size: 1.35 },
]

const doorLeft = DOOR.x - DOOR.width / 2
const doorRight = DOOR.x + DOOR.width / 2
const T = WALL_THICKNESS
const H = WALL_HEIGHT

export const WALLS = {
  back: between(HOUSE.minX - T, HOUSE.maxX + T, HOUSE.minZ - T, HOUSE.minZ, H),
  left: between(HOUSE.minX - T, HOUSE.minX, HOUSE.minZ, HOUSE.maxZ, H),
  right: between(HOUSE.maxX, HOUSE.maxX + T, HOUSE.minZ, HOUSE.maxZ, H),
  frontLeft: between(HOUSE.minX - T, doorLeft, HOUSE.maxZ, HOUSE.maxZ + T, H),
  frontRight: between(doorRight, HOUSE.maxX + T, HOUSE.maxZ, HOUSE.maxZ + T, H),
} as const satisfies Record<string, Collider>

const F = 0.12
export const FENCE_HEIGHT = 1.35
export const FENCES = {
  left: between(YARD.minX - F, YARD.minX, YARD.minZ, YARD.maxZ, FENCE_HEIGHT),
  right: between(YARD.maxX, YARD.maxX + F, YARD.minZ, YARD.maxZ, FENCE_HEIGHT),
  front: between(YARD.minX, YARD.maxX, YARD.maxZ, YARD.maxZ + F, FENCE_HEIGHT),
  back: between(YARD.minX, YARD.maxX, YARD.minZ - F, YARD.minZ, FENCE_HEIGHT),
} as const satisfies Record<string, Collider>

/** Birinchi qavatdagi narsalar shundan balandda turganni to'smaydi. */
const DOWNSTAIRS = 2.6
/** Ikkinchi qavat chegaralari: past devor, old peshtoq va bo'shliq yonidagi panjaralar. */
const knee = (LOFT.half + 4.5) / 2
const RAIL = { d: 0.1, height: 0.95 } as const
export const LOFT_WALLS = {
  left: up(-knee, (LOFT.edgeZ + LOFT.front) / 2, 4.5 - LOFT.half, LOFT.front - LOFT.edgeZ, 1.65),
  right: up(knee, (HOUSE.minZ + LOFT.front) / 2, 4.5 - LOFT.half, LOFT.front - HOUSE.minZ, 1.65),
  front: up(0, LOFT.front + 0.15, 9, 0.3, 0.9),
  railFront: up((LOFT.edgeX - LOFT.half) / 2, LOFT.edgeZ, LOFT.edgeX + LOFT.half, RAIL.d, RAIL.height),
  railSide: up(LOFT.edgeX, (STAIRS.z1 + LOFT.edgeZ) / 2, RAIL.d, LOFT.edgeZ - STAIRS.z1, RAIL.height),
} as const satisfies Record<string, Collider>
/** Zinaning ochiq yoni va baland uchi. Kamera uchun zina hajmi `stairBlockers` da. */
const STAIR_SIDES: readonly Collider[] = [
  rect((STAIRS.x0 + STAIRS.x1) / 2, STAIRS.z1, STAIRS.x1 - STAIRS.x0, 0.1, 0.1),
  { ...rect(STAIRS.x1, (STAIRS.z0 + STAIRS.z1) / 2, 0.1, STAIRS.z1 - STAIRS.z0, UPPER - 0.1), over: DOWNSTAIRS },
]

export const OBSTACLES: readonly Collider[] = [
  WALLS.back,
  ...STAIR_SIDES,
  ...Object.values(LOFT_WALLS),
  ...Object.values(LOFT_FURNITURE),
  ...[
    WALLS.left, WALLS.right, WALLS.frontLeft, WALLS.frontRight,
    ...Object.values(FENCES),
    ...Object.values(FURNITURE),
    ...Object.values(YARD_ITEMS),
    ...Object.values(BORDERS),
    // Ayvon ustunlari va panjarasi, o'rtasi ochiq
    ...PORCH.postX.map((x) => rect(x, PORCH.front - 0.1, 0.18, 0.18, H)),
    ...[-1, 1].flatMap((s) => [
      rect(s * 2.9, PORCH.front - 0.1, 2.9, 0.1, PORCH.railTop),
      rect(s * 4.35, (PORCH.front + T) / 2, 0.1, PORCH.front - T, PORCH.railTop),
    ]),
    ...TREES.map((t) => rect(t.x, t.z, 0.4 * t.size, 0.4 * t.size, 1.5 * t.size)),
  ].map((c) => ({ ...c, over: DOWNSTAIRS })),
]

const ROOF_STEPS = 16
const roofZ = (ROOF.front + ROOF.back) / 2
const roofDepth = ROOF.front - ROOF.back
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Blocker =>
  ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, y0, y1 })

/** Tom ichi bo'sh: har qatlamda ikki qiyalik va ikki peshtoq alohida quti. */
const roofBlockers: Blocker[] = Array.from({ length: ROOF_STEPS }, (_, i) => {
  const layer = (ROOF.ridge - H) / ROOF_STEPS
  const y0 = H + layer * i
  const y1 = y0 + layer
  const outer = ROOF.halfWidth * ((ROOF.ridge - y0) / (ROOF.ridge - ROOF.eave)) + 0.3
  const inner = Math.max(0, (ROOF.halfWidth * (innerRoof(0) - y1)) / (ROOF.ridge - ROOF.eave))
  if (inner < 0.35) return [box(-outer, outer, y0, y1 + 0.2, ROOF.back, ROOF.front)]
  return [
    box(-outer, -inner, y0, y1 + 0.2, ROOF.back, ROOF.front),
    box(inner, outer, y0, y1 + 0.2, ROOF.back, ROOF.front),
    box(-outer, outer, y0, y1, ROOF.back, HOUSE.minZ),
    box(-outer, outer, y0, y1, LOFT.front, ROOF.front),
  ]
}).flat()

/** Kamera qarash nuqtasi shundan baland bo'lmaydi: qiya tom tagida sakraganda ham bo'sh joyda qoladi. */
export const focusCeiling = (x: number): number => innerRoof(Math.abs(x) + 0.2) - (ROOF.ridge - H) / ROOF_STEPS - 0.2

/** Ikki qavat orasidagi pol va zina hajmi. */
const slabBlockers: Blocker[] = [
  box(-4.6, 4.6, H - 0.08, UPPER, LOFT.edgeZ, ROOF.front),
  box(LOFT.edgeX, 4.6, H - 0.08, UPPER, ROOF.back, LOFT.edgeZ),
]
const stairBlockers: Blocker[] = Array.from({ length: STAIRS.steps }, (_, i) => {
  const run = (STAIRS.x1 - STAIRS.x0) / STAIRS.steps
  return box(STAIRS.x0 + run * i, STAIRS.x0 + run * (i + 1), 0, (UPPER * (i + 0.5)) / STAIRS.steps, STAIRS.z0, STAIRS.z1 + 0.05)
})

export const CAMERA_BLOCKERS: readonly Blocker[] = [
  ...OBSTACLES.map(({ x, z, w, d, base = 0, top }) => ({ x, z, w, d, y0: base, y1: top })),
  ...roofBlockers,
  ...slabBlockers,
  ...stairBlockers,
  // Yon bo'g'otlar
  ...[-1, 1].map((s) => ({ x: s * 4.9, z: roofZ, w: 0.75, d: roofDepth, y0: ROOF.eave - 0.15, y1: H + 0.3 })),
  // Stol soyaboni
  { x: YARD_ITEMS.patioTable.x, z: YARD_ITEMS.patioTable.z, w: 3.3, d: 3.3, y0: 2.2, y1: 3.1 },
  // Eshik tepasi
  { x: DOOR.x, z: HOUSE.maxZ + T / 2, w: DOOR.width, d: T, y0: DOOR.height, y1: H },
  // Mo'ri va osma chiroqlar
  { x: CHIMNEY.x, z: CHIMNEY.z, w: 0.95, d: 0.95, y0: innerRoof(CHIMNEY.x), y1: CHIMNEY.top + 0.15 },
  ...LAMPS.map(({ x, y, z }) => ({ x, z, w: 0.55, d: 0.55, y0: y - 0.25, y1: y + 0.3 })),
  // Daraxt shoxlari: sakraganda ham qarash nuqtasidan yuqorida
  ...TREES.map((t) => ({
    x: t.x, z: t.z, w: 1.6 * t.size, d: 1.6 * t.size, y0: 2.15, y1: 3 * t.size,
  })),
]

export const isIndoors = (x: number, z: number, y = 0): boolean =>
  x > HOUSE.minX && x < HOUSE.maxX && z > HOUSE.minZ && z < (y > UPPER / 2 ? LOFT.front : HOUSE.maxZ)

export interface Seat {
  x: number
  y: number
  z: number
  heading: number
  /** O'rindiq turgan qavat poli. */
  floor: number
  /** Turganda chiqadigan bo'sh joy. */
  exitX: number
  exitZ: number
  /** Karavot: o'tirmaydi, yotadi. `x`, `z` — oyoq uchi, boshi `heading` ga teskari tomonda. */
  lying?: boolean
}

const { sofa, armchair, stoolLeft, stoolRight } = FURNITURE
const { bed, deskStool } = LOFT_FURNITURE
const { bench, chairLeft, chairRight } = YARD_ITEMS

export const SEATS: readonly Seat[] = [
  ...[
  ...[-0.42, 0.42].map((dz) => ({
    x: sofa.x + 0.12, y: 0.54, z: sofa.z + dz, heading: Math.PI / 2, exitX: sofa.x + 0.85, exitZ: sofa.z + dz,
  })),
  ...[-0.42, 0.42].map((dx) => ({
    x: bench.x + dx, y: 0.45, z: bench.z + 0.05, heading: 0, exitX: bench.x + dx, exitZ: bench.z + 0.7,
  })),
  { x: stoolLeft.x, y: 0.46, z: stoolLeft.z, heading: Math.PI / 2, exitX: stoolLeft.x - 0.6, exitZ: stoolLeft.z },
  { x: stoolRight.x, y: 0.46, z: stoolRight.z, heading: -Math.PI / 2, exitX: stoolRight.x, exitZ: stoolRight.z + 0.6 },
  ...[chairLeft, chairRight].map((c) => ({
    x: c.x, y: 0.46, z: c.z, heading: Math.PI, exitX: c.x, exitZ: c.z + 0.65,
  })),
    { x: armchair.x - 0.05, y: 0.5, z: armchair.z, heading: -Math.PI / 2 - 0.35, exitX: armchair.x, exitZ: armchair.z + 0.85 },
  ].map((seat) => ({ ...seat, floor: 0 })),
  {
    x: deskStool.x, y: UPPER + 0.46, z: deskStool.z, heading: Math.PI / 2, floor: UPPER, exitX: deskStool.x - 0.6, exitZ: deskStool.z,
  },
  ...[-1, 1].map((side) => ({
    x: bed.x + side * 0.47, y: UPPER + 0.64, z: bed.z - 0.45, heading: Math.PI, floor: UPPER, lying: true,
    exitX: bed.x + side * 1.35, exitZ: bed.z - 0.45,
  })),
]
