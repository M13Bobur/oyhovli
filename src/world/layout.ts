/** Dunyo xaritasi. Birlik: metr. X o'ngga, Z kameraga qarab. */
export interface Rect {
  x: number
  z: number
  w: number
  d: number
}

export const HOUSE = { minX: -4, maxX: 4, minZ: -7, maxZ: 0 } as const
export const YARD = { minX: -4.8, maxX: 4.8, minZ: 0, maxZ: 9 } as const
export const BOUNDS = { minX: -5, maxX: 5, minZ: -7.25, maxZ: 9.25 } as const

export const DOOR = { x: 0.4, width: 1.8 } as const
export const WALL_THICKNESS = 0.2
export const SPAWN = { x: 0.4, z: 1.6 } as const

const rect = (x: number, z: number, w: number, d: number): Rect => ({ x, z, w, d })

export const FURNITURE = {
  bed: rect(-2.75, -5.6, 1.9, 2.4),
  nightstand: rect(-1.4, -6.5, 0.6, 0.6),
  counter: rect(1.35, -6.5, 1.9, 0.75),
  fridge: rect(2.95, -6.45, 0.95, 0.85),
  table: rect(2.3, -3.6, 1.2, 1.2),
  stoolLeft: rect(1.35, -3.6, 0.45, 0.45),
  stoolRight: rect(3.25, -3.6, 0.45, 0.45),
  sofa: rect(-3.25, -2, 0.95, 2.1),
  plant: rect(3.45, -0.65, 0.6, 0.6),
} as const satisfies Record<string, Rect>

export const YARD_ITEMS = {
  bedLeft: rect(-2.9, 4.2, 2.2, 3),
  bedRight: rect(3.2, 4.2, 2.2, 3),
  bench: rect(-3, 1.35, 1.8, 0.65),
  treeBig: rect(3.4, 7.8, 0.6, 0.6),
  treeSmall: rect(-3.6, 7.7, 0.5, 0.5),
} as const satisfies Record<string, Rect>

const doorLeft = DOOR.x - DOOR.width / 2
const doorRight = DOOR.x + DOOR.width / 2
const between = (x0: number, x1: number, z0: number, z1: number): Rect =>
  rect((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0)

const T = WALL_THICKNESS
export const WALLS = {
  back: between(HOUSE.minX - T, HOUSE.maxX + T, HOUSE.minZ - T, HOUSE.minZ),
  left: between(HOUSE.minX - T, HOUSE.minX, HOUSE.minZ, HOUSE.maxZ),
  right: between(HOUSE.maxX, HOUSE.maxX + T, HOUSE.minZ, HOUSE.maxZ),
  frontLeft: between(HOUSE.minX - T, doorLeft, HOUSE.maxZ - T, HOUSE.maxZ),
  frontRight: between(doorRight, HOUSE.maxX + T, HOUSE.maxZ - T, HOUSE.maxZ),
} as const satisfies Record<string, Rect>

const F = 0.12
export const FENCES = {
  left: between(YARD.minX - F, YARD.minX, YARD.minZ, YARD.maxZ),
  right: between(YARD.maxX, YARD.maxX + F, YARD.minZ, YARD.maxZ),
  front: between(YARD.minX, YARD.maxX, YARD.maxZ, YARD.maxZ + F),
  backLeft: between(YARD.minX, WALLS.left.x, YARD.minZ - F, YARD.minZ),
  backRight: between(WALLS.right.x, YARD.maxX, YARD.minZ - F, YARD.minZ),
} as const satisfies Record<string, Rect>

export const OBSTACLES: readonly Rect[] = [
  ...Object.values(WALLS),
  ...Object.values(FENCES),
  ...Object.values(FURNITURE),
  ...Object.values(YARD_ITEMS),
]
