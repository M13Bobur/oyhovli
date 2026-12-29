/** Dunyo xaritasi. Birlik: metr. X o'ngga, Z uydan darvoza tomonga. */
export interface Rect {
  x: number
  z: number
  w: number
  d: number
}

/** Yo'lni to'sadigan narsa. `top` — ko'rinadigan balandligi, kamera uchun; o'yinchini istalgan balandlikda to'sadi. */
export interface Collider extends Rect {
  top: number
}

/** Kamera kira olmaydigan hajm. */
export interface Blocker extends Rect {
  y0: number
  y1: number
}

const rect = (x: number, z: number, w: number, d: number, top: number): Collider => ({ x, z, w, d, top })
const between = (x0: number, x1: number, z0: number, z1: number, top: number): Collider =>
  rect((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, top)

export const HOUSE = { minX: -5.5, maxX: 5.5, minZ: -10, maxZ: 0 } as const
export const YARD = { minX: -12, maxX: 12, minZ: -13, maxZ: 18 } as const
export const WALL_THICKNESS = 0.2
export const WALL_HEIGHT = 2.9
export const DOOR = { x: 0, width: 1.7, height: 2.25 } as const
export const SPAWN = { x: 0, z: 3.4 } as const

/** Tom: tizma X o'qi bo'ylab, uy o'rtasida. */
export const ROOF = { rise: 2.2, overhang: 0.6 } as const

export const CHIMNEY = { x: 2.9, z: -7, top: 5.5 } as const
export const LAMP = { x: 0, y: 2.42, z: -4.6 } as const
export const GATE = { halfWidth: 1.05, z: YARD.maxZ + 0.1 } as const

export interface WindowSpec {
  side: 'front' | 'back' | 'left' | 'right'
  /** Devor bo'ylab markazi (X yoki Z). */
  at: number
  width: number
  bottom: number
  top: number
}

export const WINDOWS: readonly WindowSpec[] = [
  { side: 'front', at: -3.6, width: 1.7, bottom: 0.95, top: 2.2 },
  { side: 'front', at: 3.75, width: 1.7, bottom: 0.95, top: 2.2 },
  { side: 'back', at: -3.6, width: 1.6, bottom: 1.2, top: 2.25 },
  { side: 'back', at: 1.7, width: 1.7, bottom: 1.2, top: 2.25 },
  { side: 'left', at: -3.9, width: 1.8, bottom: 1.05, top: 2.2 },
  { side: 'right', at: -5.2, width: 2, bottom: 0.95, top: 2.2 },
]

export const FURNITURE = {
  bed: rect(-4.1, -8.7, 1.9, 2.4, 1),
  nightstand: rect(-2.7, -9.6, 0.6, 0.6, 1.1),
  counter: rect(1.7, -9.55, 2.6, 0.8, 1.05),
  fridge: rect(3.75, -9.5, 0.95, 0.85, 1.7),
  table: rect(3.4, -5.2, 1.2, 1.2, 1.12),
  stoolLeft: rect(2.4, -5.2, 0.45, 0.45, 0.5),
  stoolRight: rect(4.4, -5.2, 0.45, 0.45, 0.5),
  sofa: rect(-4.9, -3.9, 0.95, 2.1, 0.92),
  shelf: rect(-5.25, -6.6, 0.45, 1.1, 2),
  plantRight: rect(5, -0.6, 0.6, 0.6, 1.15),
  plantLeft: rect(-5, -0.6, 0.6, 0.6, 1.15),
} as const satisfies Record<string, Collider>

export const YARD_ITEMS = {
  bedLeft: rect(-4.6, 6.6, 2.4, 3.2, 0.28),
  bedRight: rect(4.6, 6.6, 2.4, 3.2, 0.28),
  bench: rect(-3.6, 1.05, 1.8, 0.65, 0.95),
} as const satisfies Record<string, Collider>

/** Gul joylari, raqami bazadagi plot_index: har gulzorda ikki qatorda 6 tadan. */
export const PLOTS: readonly { x: number; z: number }[] = [YARD_ITEMS.bedLeft, YARD_ITEMS.bedRight].flatMap((bed) =>
  [-1, 0, 1].flatMap((row) => [-0.5, 0.5].map((dx) => ({ x: bed.x + dx, z: bed.z + row * 0.95 }))),
)

export interface TreeSpec {
  x: number
  z: number
  size: number
  kind: 'green' | 'blossom'
}

export const TREES: readonly TreeSpec[] = [
  { x: 8.6, z: 4.2, size: 1.7, kind: 'green' },
  { x: -9, z: 8.8, size: 1.5, kind: 'blossom' },
  { x: 7.6, z: 13.6, size: 1.5, kind: 'blossom' },
  { x: -7, z: 14.8, size: 1.65, kind: 'green' },
  { x: -9.2, z: -6, size: 1.6, kind: 'green' },
  { x: 9.4, z: -8, size: 1.55, kind: 'green' },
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
export const FENCES = {
  left: between(YARD.minX - F, YARD.minX, YARD.minZ, YARD.maxZ, 0.85),
  right: between(YARD.maxX, YARD.maxX + F, YARD.minZ, YARD.maxZ, 0.85),
  front: between(YARD.minX, YARD.maxX, YARD.maxZ, YARD.maxZ + F, 0.85),
  back: between(YARD.minX, YARD.maxX, YARD.minZ - F, YARD.minZ, 0.85),
} as const satisfies Record<string, Collider>

export const OBSTACLES: readonly Collider[] = [
  ...Object.values(WALLS),
  ...Object.values(FENCES),
  ...Object.values(FURNITURE),
  ...Object.values(YARD_ITEMS),
  ...TREES.map((t) => rect(t.x, t.z, 0.4 * t.size, 0.4 * t.size, 1.5 * t.size)),
]

const midZ = (HOUSE.minZ + HOUSE.maxZ) / 2
const halfDepth = (HOUSE.maxZ - HOUSE.minZ) / 2 + T
const roofWidth = HOUSE.maxX - HOUSE.minX + 2 * (T + ROOF.overhang)
const ROOF_STEPS = 5

/** Qiya tomni zinapoya shaklidagi qutilar bilan to'liq o'raydi. */
const roofBlockers: Blocker[] = Array.from({ length: ROOF_STEPS }, (_, i) => ({
  x: 0,
  z: midZ,
  w: roofWidth,
  d: 2 * (halfDepth * (1 - i / ROOF_STEPS) + 0.25),
  y0: i === 0 ? H - 0.18 : H + (ROOF.rise * i) / ROOF_STEPS,
  y1: H + (ROOF.rise * (i + 1)) / ROOF_STEPS + 0.2,
}))

const eave = (z: number): Blocker => ({ x: 0, z, w: roofWidth, d: ROOF.overhang + 0.1, y0: H - 0.4, y1: H + 0.2 })

export const CAMERA_BLOCKERS: readonly Blocker[] = [
  ...OBSTACLES.map(({ x, z, w, d, top }) => ({ x, z, w, d, y0: 0, y1: top })),
  ...roofBlockers,
  eave(HOUSE.maxZ + T + ROOF.overhang / 2),
  eave(HOUSE.minZ - T - ROOF.overhang / 2),
  // Eshik tepasi
  { x: DOOR.x, z: HOUSE.maxZ + T / 2, w: DOOR.width, d: T, y0: DOOR.height, y1: H },
  // Mo'ri, shift chirog'i, darvoza ustunlari
  { x: CHIMNEY.x, z: CHIMNEY.z, w: 0.85, d: 0.85, y0: H, y1: CHIMNEY.top + 0.15 },
  { x: LAMP.x, z: LAMP.z, w: 0.55, d: 0.55, y0: LAMP.y - 0.25, y1: H },
  ...[-1, 1].map((s) => ({ x: s * GATE.halfWidth, z: GATE.z, w: 0.24, d: 0.24, y0: 0, y1: 1.45 })),
  // Daraxt shoxlari: sakraganda ham qarash nuqtasidan yuqorida
  ...TREES.map((t) => ({
    x: t.x, z: t.z, w: 1.6 * t.size, d: 1.6 * t.size, y0: 1.42 * t.size, y1: 3 * t.size,
  })),
]

export const isIndoors = (x: number, z: number): boolean =>
  x > HOUSE.minX && x < HOUSE.maxX && z > HOUSE.minZ && z < HOUSE.maxZ

export interface Seat {
  x: number
  y: number
  z: number
  heading: number
  /** Turganda chiqadigan bo'sh joy. */
  exitX: number
  exitZ: number
}

const { sofa, stoolLeft, stoolRight } = FURNITURE
const { bench } = YARD_ITEMS

export const SEATS: readonly Seat[] = [
  ...[-0.42, 0.42].map((dz) => ({
    x: sofa.x + 0.12, y: 0.54, z: sofa.z + dz, heading: Math.PI / 2, exitX: sofa.x + 0.85, exitZ: sofa.z + dz,
  })),
  ...[-0.42, 0.42].map((dx) => ({
    x: bench.x + dx, y: 0.45, z: bench.z + 0.05, heading: 0, exitX: bench.x + dx, exitZ: bench.z + 0.7,
  })),
  { x: stoolLeft.x, y: 0.46, z: stoolLeft.z, heading: Math.PI / 2, exitX: stoolLeft.x - 0.6, exitZ: stoolLeft.z },
  { x: stoolRight.x, y: 0.46, z: stoolRight.z, heading: -Math.PI / 2, exitX: stoolRight.x, exitZ: stoolRight.z + 0.6 },
]
