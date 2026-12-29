/** Dunyo xaritasi. Birlik: metr. X o'ngga, Z kameraga qarab. */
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

export const HOUSE = { minX: -4, maxX: 4, minZ: -7, maxZ: 0 } as const
export const YARD = { minX: -4.8, maxX: 4.8, minZ: 0, maxZ: 9 } as const

export const DOOR = { x: 0.4, width: 1.8 } as const
export const WALL_THICKNESS = 0.2
export const WALL_HEIGHT = { back: 2.2, left: 2.2, right: 0.75, front: 0.5 } as const
const TRIM = 0.05
export const SPAWN = { x: 0.4, z: 1.6 } as const

const rect = (x: number, z: number, w: number, d: number, top: number): Collider => ({ x, z, w, d, top })

export const FURNITURE = {
  bed: rect(-2.75, -5.6, 1.9, 2.4, 1),
  nightstand: rect(-1.4, -6.5, 0.6, 0.6, 1.1),
  counter: rect(1.35, -6.5, 1.9, 0.75, 1.05),
  fridge: rect(2.95, -6.45, 0.95, 0.85, 1.7),
  table: rect(2.3, -3.6, 1.2, 1.2, 1.12),
  stoolLeft: rect(1.35, -3.6, 0.45, 0.45, 0.5),
  stoolRight: rect(3.25, -3.6, 0.45, 0.45, 0.5),
  sofa: rect(-3.25, -2, 0.95, 2.1, 0.92),
  plant: rect(3.45, -0.65, 0.6, 0.6, 1.15),
} as const satisfies Record<string, Collider>

export const YARD_ITEMS = {
  bedLeft: rect(-2.9, 4.2, 2.2, 3, 0.28),
  bedRight: rect(3.2, 4.2, 2.2, 3, 0.28),
  bench: rect(-3, 1.35, 1.8, 0.65, 0.95),
  treeBig: rect(3.4, 7.8, 1.5, 1.5, 1.1),
  treeSmall: rect(-3.6, 7.7, 1.2, 1.2, 0.9),
} as const satisfies Record<string, Collider>

const doorLeft = DOOR.x - DOOR.width / 2
const doorRight = DOOR.x + DOOR.width / 2
const between = (x0: number, x1: number, z0: number, z1: number, top: number): Collider =>
  rect((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, top)

const T = WALL_THICKNESS
export const WALLS = {
  back: between(HOUSE.minX - T, HOUSE.maxX + T, HOUSE.minZ - T, HOUSE.minZ, WALL_HEIGHT.back + TRIM),
  left: between(HOUSE.minX - T, HOUSE.minX, HOUSE.minZ, HOUSE.maxZ, WALL_HEIGHT.left + TRIM),
  right: between(HOUSE.maxX, HOUSE.maxX + T, HOUSE.minZ, HOUSE.maxZ, WALL_HEIGHT.right + TRIM),
  frontLeft: between(HOUSE.minX - T, doorLeft, HOUSE.maxZ - T, HOUSE.maxZ, WALL_HEIGHT.front + TRIM),
  frontRight: between(doorRight, HOUSE.maxX + T, HOUSE.maxZ - T, HOUSE.maxZ, WALL_HEIGHT.front + TRIM),
} as const satisfies Record<string, Collider>

const F = 0.12
export const FENCES = {
  left: between(YARD.minX - F, YARD.minX, YARD.minZ, YARD.maxZ, 0.7),
  right: between(YARD.maxX, YARD.maxX + F, YARD.minZ, YARD.maxZ, 0.7),
  front: between(YARD.minX, YARD.maxX, YARD.maxZ, YARD.maxZ + F, 0.7),
  backLeft: between(YARD.minX, WALLS.left.x, YARD.minZ - F, YARD.minZ, 0.7),
  backRight: between(WALLS.right.x, YARD.maxX, YARD.minZ - F, YARD.minZ, 0.7),
} as const satisfies Record<string, Collider>

export const OBSTACLES: readonly Collider[] = [
  ...Object.values(WALLS),
  // Eshik ustunlari
  rect(doorLeft, -0.1, 0.2, 0.2, 1.16),
  rect(doorRight, -0.1, 0.2, 0.2, 1.16),
  ...Object.values(FENCES),
  ...Object.values(FURNITURE),
  ...Object.values(YARD_ITEMS),
]

/** Kamera kira olmaydigan hajm. */
export interface Blocker extends Rect {
  y0: number
  y1: number
}

export const CAMERA_BLOCKERS: readonly Blocker[] = [
  ...OBSTACLES.map(({ x, z, w, d, top }) => ({ x, z, w, d, y0: 0, y1: top })),
  // Daraxt shoxlari
  { x: YARD_ITEMS.treeBig.x, z: YARD_ITEMS.treeBig.z, w: 1.3, d: 1.3, y0: 0.85, y1: 2.45 },
  { x: YARD_ITEMS.treeSmall.x, z: YARD_ITEMS.treeSmall.z, w: 1.05, d: 1.05, y0: 0.7, y1: 2 },
]

export const isIndoors = (x: number, z: number): boolean =>
  x > HOUSE.minX && x < HOUSE.maxX && z > HOUSE.minZ && z < HOUSE.maxZ
