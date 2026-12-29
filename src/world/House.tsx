import { DOOR, FURNITURE as F, HOUSE, WALLS, type Rect } from './layout'
import { mergeParts, vertexColorMaterial, type Part } from './geometry'

const C = {
  wall: '#f8e6d6', wallSide: '#f3d9c7', trim: '#fffaf0', wood: '#cf9f72', woodDark: '#a97850',
  planks: ['#ecd0a8', '#e6c599', '#efd6b2'],
  pink: '#f3b1ac', pinkDark: '#e4918f', mint: '#a8d9c7', mintDark: '#7fbda8', lilac: '#c9b8e6',
  lilacDark: '#ad99d3', cream: '#fff4e0', sky: '#bfe4f2', yellow: '#f8d98a', leaf: '#8fc07e',
}

const HEIGHT = { back: 2.2, left: 2.2, right: 0.75, front: 0.5 }

function wall(r: Rect, height: number, color: string): Part[] {
  return [
    { shape: 'box', size: [r.w, height, r.d], at: [r.x, height / 2, r.z], color },
    { shape: 'box', size: [r.w + 0.06, 0.09, r.d + 0.06], at: [r.x, height, r.z], color: C.trim },
  ]
}

function legs(r: Rect, height: number, color: string): Part[] {
  return [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz): Part => ({
      shape: 'tube',
      size: [0.08, height, 0.08],
      at: [r.x + sx * (r.w / 2 - 0.09), height / 2, r.z + sz * (r.d / 2 - 0.09)],
      color,
    })),
  )
}

function stool(r: Rect, color: string): Part[] {
  return [
    ...legs(r, 0.38, C.woodDark),
    { shape: 'tube', size: [r.w, 0.12, r.d], at: [r.x, 0.42, r.z], color },
  ]
}

function windowParts(x: number): Part[] {
  const z = HOUSE.minZ + 0.02
  return [
    { shape: 'box', size: [1.5, 1.05, 0.1], at: [x, 1.4, z], color: C.trim },
    { shape: 'box', size: [1.3, 0.85, 0.1], at: [x, 1.4, z + 0.02], color: C.sky },
    { shape: 'box', size: [0.06, 0.85, 0.12], at: [x, 1.4, z + 0.03], color: C.trim },
    { shape: 'box', size: [1.3, 0.06, 0.12], at: [x, 1.4, z + 0.03], color: C.trim },
    { shape: 'box', size: [0.26, 1.15, 0.14], at: [x - 0.72, 1.38, z + 0.07], color: C.pink },
    { shape: 'box', size: [0.26, 1.15, 0.14], at: [x + 0.72, 1.38, z + 0.07], color: C.pink },
    { shape: 'box', size: [1.65, 0.08, 0.26], at: [x, 0.84, z + 0.08], color: C.wood },
  ]
}

const PLANKS = 14
const plankWidth = (HOUSE.maxX - HOUSE.minX) / PLANKS
const floor = Array.from({ length: PLANKS }, (_, i): Part => ({
  shape: 'box',
  size: [plankWidth - 0.015, 0.1, HOUSE.maxZ - HOUSE.minZ],
  at: [HOUSE.minX + (i + 0.5) * plankWidth, -0.045, (HOUSE.minZ + HOUSE.maxZ) / 2],
  color: C.planks[(i * 2) % 3] ?? C.cream,
}))

const parts: Part[] = [
  ...floor,
  ...wall(WALLS.back, HEIGHT.back, C.wall),
  ...wall(WALLS.left, HEIGHT.left, C.wallSide),
  ...wall(WALLS.right, HEIGHT.right, C.wallSide),
  ...wall(WALLS.frontLeft, HEIGHT.front, C.wall),
  ...wall(WALLS.frontRight, HEIGHT.front, C.wall),
  // Eshik oldi
  { shape: 'box', size: [DOOR.width - 0.1, 0.04, 0.5], at: [DOOR.x, 0.005, 0.12], color: C.wood },
  { shape: 'tube', size: [0.2, 0.95, 0.2], at: [DOOR.x - DOOR.width / 2, 0.47, -0.1], color: C.trim },
  { shape: 'tube', size: [0.2, 0.95, 0.2], at: [DOOR.x + DOOR.width / 2, 0.47, -0.1], color: C.trim },
  { shape: 'ball', size: [0.27, 0.27, 0.27], at: [DOOR.x - DOOR.width / 2, 1.02, -0.1], color: C.yellow },
  { shape: 'ball', size: [0.27, 0.27, 0.27], at: [DOOR.x + DOOR.width / 2, 1.02, -0.1], color: C.yellow },
  ...windowParts(-2.75),
  ...windowParts(0.9),
  // Gilam
  { shape: 'disc', size: [3.1, 1, 3.1], at: [-0.75, 0.012, -2.5], color: C.lilac },
  { shape: 'disc', size: [2.6, 1, 2.6], at: [-0.75, 0.018, -2.5], color: C.cream },
  { shape: 'disc', size: [1.7, 1, 1.7], at: [-0.75, 0.024, -2.5], color: C.lilac },
  // Karavot
  { shape: 'box', size: [F.bed.w, 0.3, F.bed.d], at: [F.bed.x, 0.2, F.bed.z], color: C.wood },
  { shape: 'box', size: [F.bed.w, 0.95, 0.14], at: [F.bed.x, 0.5, F.bed.z - F.bed.d / 2 + 0.07], color: C.woodDark },
  { shape: 'box', size: [F.bed.w - 0.12, 0.24, F.bed.d - 0.2], at: [F.bed.x, 0.42, F.bed.z + 0.04], color: C.cream },
  { shape: 'box', size: [F.bed.w - 0.04, 0.22, 1.5], at: [F.bed.x, 0.47, F.bed.z + 0.42], color: C.pink },
  { shape: 'box', size: [F.bed.w - 0.02, 0.24, 0.26], at: [F.bed.x, 0.48, F.bed.z - 0.3], color: C.pinkDark },
  { shape: 'box', size: [0.75, 0.2, 0.46], at: [F.bed.x - 0.42, 0.62, F.bed.z - 0.78], color: C.trim, rot: [0.25, 0, 0] },
  { shape: 'box', size: [0.75, 0.2, 0.46], at: [F.bed.x + 0.42, 0.62, F.bed.z - 0.78], color: C.trim, rot: [0.25, 0, 0] },
  // Tumba va chiroq
  { shape: 'box', size: [F.nightstand.w, 0.5, F.nightstand.d], at: [F.nightstand.x, 0.25, F.nightstand.z], color: C.wood },
  { shape: 'box', size: [0.4, 0.14, 0.05], at: [F.nightstand.x, 0.32, F.nightstand.z + 0.3], color: C.cream },
  { shape: 'tube', size: [0.07, 0.3, 0.07], at: [F.nightstand.x, 0.63, F.nightstand.z], color: C.woodDark },
  { shape: 'cone', size: [0.42, 0.34, 0.42], at: [F.nightstand.x, 0.9, F.nightstand.z], color: C.yellow },
  // Oshxona
  { shape: 'box', size: [F.counter.w, 0.72, F.counter.d], at: [F.counter.x, 0.36, F.counter.z], color: C.cream },
  { shape: 'box', size: [F.counter.w + 0.06, 0.1, F.counter.d + 0.06], at: [F.counter.x, 0.77, F.counter.z], color: C.wood },
  ...[-0.48, 0.48].map((dx): Part => ({
    shape: 'box', size: [0.8, 0.5, 0.05], at: [F.counter.x + dx, 0.37, F.counter.z + 0.38], color: C.mint,
  })),
  { shape: 'tube', size: [0.3, 0.2, 0.3], at: [F.counter.x - 0.5, 0.91, F.counter.z], color: C.pinkDark },
  { shape: 'ball', size: [0.09, 0.09, 0.09], at: [F.counter.x - 0.5, 1.04, F.counter.z], color: C.cream },
  { shape: 'tube', size: [0.14, 0.16, 0.14], at: [F.counter.x + 0.35, 0.89, F.counter.z + 0.1], color: C.lilac },
  { shape: 'tube', size: [0.14, 0.16, 0.14], at: [F.counter.x + 0.58, 0.89, F.counter.z + 0.02], color: C.yellow },
  // Muzlatgich
  { shape: 'box', size: [F.fridge.w, 1.65, F.fridge.d - 0.08], at: [F.fridge.x, 0.85, F.fridge.z - 0.04], color: C.mintDark },
  { shape: 'box', size: [F.fridge.w - 0.02, 0.98, 0.12], at: [F.fridge.x, 0.55, F.fridge.z + 0.38], color: C.mint },
  { shape: 'box', size: [F.fridge.w - 0.02, 0.56, 0.12], at: [F.fridge.x, 1.36, F.fridge.z + 0.38], color: C.mint },
  { shape: 'box', size: [0.06, 0.36, 0.07], at: [F.fridge.x - 0.34, 0.78, F.fridge.z + 0.47], color: C.trim },
  { shape: 'box', size: [0.06, 0.26, 0.07], at: [F.fridge.x - 0.34, 1.3, F.fridge.z + 0.47], color: C.trim },
  // Stol
  { shape: 'tube', size: [0.16, 0.6, 0.16], at: [F.table.x, 0.3, F.table.z], color: C.woodDark },
  { shape: 'tube', size: [0.62, 0.07, 0.62], at: [F.table.x, 0.04, F.table.z], color: C.woodDark },
  { shape: 'tube', size: [F.table.w, 0.1, F.table.d], at: [F.table.x, 0.63, F.table.z], color: C.wood },
  { shape: 'tube', size: [0.18, 0.24, 0.18], at: [F.table.x, 0.79, F.table.z], color: C.sky },
  { shape: 'ball', size: [0.22, 0.2, 0.22], at: [F.table.x - 0.06, 1, F.table.z], color: C.pinkDark },
  { shape: 'ball', size: [0.2, 0.18, 0.2], at: [F.table.x + 0.1, 0.97, F.table.z + 0.05], color: C.yellow },
  ...stool(F.stoolLeft, C.pink),
  ...stool(F.stoolRight, C.lilac),
  // Divan
  { shape: 'box', size: [F.sofa.w, 0.36, F.sofa.d], at: [F.sofa.x, 0.24, F.sofa.z], color: C.lilacDark },
  { shape: 'box', size: [0.3, 0.8, F.sofa.d], at: [F.sofa.x - F.sofa.w / 2 + 0.15, 0.46, F.sofa.z], color: C.lilacDark },
  ...[-1, 1].flatMap((s): Part[] => [
    { shape: 'box', size: [F.sofa.w, 0.54, 0.24], at: [F.sofa.x, 0.33, F.sofa.z + s * (F.sofa.d / 2 - 0.12)], color: C.lilacDark },
    { shape: 'box', size: [0.64, 0.17, 0.78], at: [F.sofa.x + 0.14, 0.48, F.sofa.z + s * 0.4], color: C.lilac },
    { shape: 'box', size: [0.16, 0.38, 0.4], at: [F.sofa.x + 0.02, 0.72, F.sofa.z + s * 0.45], color: s < 0 ? C.yellow : C.pink, rot: [0, 0, 0.3] },
  ]),
  // Gultuvak
  { shape: 'tube', size: [0.42, 0.38, 0.42], at: [F.plant.x, 0.19, F.plant.z], color: C.pinkDark },
  { shape: 'ball', size: [0.62, 0.5, 0.62], at: [F.plant.x, 0.6, F.plant.z], color: C.leaf },
  { shape: 'ball', size: [0.4, 0.42, 0.4], at: [F.plant.x + 0.08, 0.92, F.plant.z], color: C.leaf },
  // Chap devordagi rasmlar
  { shape: 'box', size: [0.06, 0.56, 0.7], at: [HOUSE.minX + 0.03, 1.5, -2.4], color: C.wood },
  { shape: 'box', size: [0.08, 0.42, 0.56], at: [HOUSE.minX + 0.035, 1.5, -2.4], color: C.mint },
  { shape: 'box', size: [0.06, 0.42, 0.42], at: [HOUSE.minX + 0.03, 1.55, -1.5], color: C.wood },
  { shape: 'box', size: [0.08, 0.3, 0.3], at: [HOUSE.minX + 0.035, 1.55, -1.5], color: C.yellow },
]

const geometry = mergeParts(parts)

export function House() {
  return <mesh geometry={geometry} material={vertexColorMaterial} />
}
