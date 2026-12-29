import { FURNITURE as F, HOUSE, LAMP, WALL_HEIGHT, WINDOWS, type Rect } from './layout'
import { bakedMaterial, indoorShade, mergeParts, type Part } from './geometry'

const C = {
  wood: '#d9ab7e', woodDark: '#b3835b', trim: '#fffaf0',
  pink: '#f7b7b1', pinkDark: '#ea9a96', mint: '#b1e0cf', mintDark: '#8ac7b3', lilac: '#d3c4ec',
  lilacDark: '#b9a6dc', cream: '#fff4e0', sky: '#c5e7f4', yellow: '#fbdf95', leaf: '#97c886',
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

function plant(r: Rect): Part[] {
  return [
    { shape: 'tube', size: [0.42, 0.38, 0.42], at: [r.x, 0.19, r.z], color: C.pinkDark },
    { shape: 'ball', size: [0.62, 0.5, 0.62], at: [r.x, 0.6, r.z], color: C.leaf },
    { shape: 'ball', size: [0.4, 0.42, 0.4], at: [r.x + 0.06, 0.92, r.z], color: C.leaf },
  ]
}

const BOOKS = [C.pinkDark, C.mintDark, C.yellow, C.lilacDark, C.sky, C.pink]

const shelf: Part[] = [
  { shape: 'box', size: [0.06, 1.95, F.shelf.d], at: [F.shelf.x - 0.18, 0.98, F.shelf.z], color: C.woodDark },
  ...[-1, 1].map((s): Part => ({
    shape: 'box', size: [F.shelf.w, 1.95, 0.07], at: [F.shelf.x, 0.98, F.shelf.z + s * (F.shelf.d / 2 - 0.035)], color: C.wood,
  })),
  ...[0.08, 0.7, 1.32, 1.94].map((y): Part => ({
    shape: 'box', size: [F.shelf.w, 0.07, F.shelf.d], at: [F.shelf.x, y, F.shelf.z], color: C.wood,
  })),
  ...[0.12, 0.74, 1.36].flatMap((y, row) =>
    Array.from({ length: 6 - row }, (_, i): Part => {
      const height = 0.34 + ((i * 7 + row * 3) % 4) * 0.035
      return {
        shape: 'box',
        size: [0.28, height, 0.1],
        at: [F.shelf.x + 0.02, y + height / 2, F.shelf.z - 0.42 + i * 0.125],
        color: BOOKS[(i * 2 + row) % BOOKS.length] ?? C.pink,
      }
    }),
  ),
  { shape: 'ball', size: [0.24, 0.26, 0.24], at: [F.shelf.x, 1.52, F.shelf.z + 0.34], color: C.lilac },
]

const PLANKS = 18
const PLANK_COLORS = ['#f6dcb6', '#f1d3a8', '#f9e2c0']
const plankWidth = (HOUSE.maxX - HOUSE.minX) / PLANKS
const midZ = (HOUSE.minZ + HOUSE.maxZ) / 2
const length = HOUSE.maxZ - HOUSE.minZ

const curtains: Part[] = WINDOWS.flatMap(({ side, at, width, bottom, top }) => {
  const height = top - bottom + 0.35
  const y = (top + bottom) / 2
  const along = side === 'front' || side === 'back'
  const wall = { front: HOUSE.maxZ - 0.07, back: HOUSE.minZ + 0.07, left: HOUSE.minX + 0.07, right: HOUSE.maxX - 0.07 }[side]
  const piece = (u: number, du: number, py: number, dy: number, color: string): Part => ({
    shape: 'box',
    size: along ? [du, dy, 0.09] : [0.09, dy, du],
    at: along ? [u, py, wall] : [wall, py, u],
    color,
  })
  return [
    piece(at - width / 2 - 0.06, 0.32, y, height, C.pink),
    piece(at + width / 2 + 0.06, 0.32, y, height, C.pink),
    piece(at, width + 0.7, top + 0.2, 0.06, C.woodDark),
  ]
})

const RUG = { x: 0, z: LAMP.z }

const parts: Part[] = [
  ...Array.from({ length: PLANKS }, (_, i): Part => ({
    shape: 'block',
    size: [plankWidth - 0.012, 0.1, length],
    at: [HOUSE.minX + (i + 0.5) * plankWidth, -0.045, midZ],
    color: PLANK_COLORS[(i * 2) % 3] ?? C.cream,
  })),
  // Taxtalar orasidan yer ko'rinmasin: ustki yuzasi yerdan baland, taxtadan past.
  { shape: 'block', size: [HOUSE.maxX - HOUSE.minX, 0.04, length], at: [0, -0.018, midZ], color: '#d6b387' },
  // Shift, to'sinlar va chiroq
  { shape: 'block', size: [HOUSE.maxX - HOUSE.minX, 0.06, length], at: [0, WALL_HEIGHT + 0.01, midZ], color: C.trim, shade: 0.93 },
  ...[-3.6, 0, 3.6].map((x): Part => ({
    shape: 'block', size: [0.18, 0.16, length], at: [x, WALL_HEIGHT - 0.09, midZ], color: C.wood,
  })),
  { shape: 'tube', size: [0.03, 0.4, 0.03], at: [LAMP.x, LAMP.y + 0.28, LAMP.z], color: C.woodDark },
  { shape: 'ball', size: [0.46, 0.4, 0.46], at: [LAMP.x, LAMP.y, LAMP.z], color: '#fff3cf', shade: 1.05 },
  // Gilam
  { shape: 'disc', size: [3.8, 1, 3.8], at: [RUG.x, 0.012, RUG.z], color: C.lilac },
  { shape: 'disc', size: [3.2, 1, 3.2], at: [RUG.x, 0.018, RUG.z], color: C.cream },
  { shape: 'disc', size: [2.1, 1, 2.1], at: [RUG.x, 0.024, RUG.z], color: C.lilac },
  ...curtains,
  ...shelf,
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
  ...[-0.64, 0.64].map((dx): Part => ({
    shape: 'box', size: [1.12, 0.5, 0.05], at: [F.counter.x + dx, 0.37, F.counter.z + 0.38], color: C.mint,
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
  ...plant(F.plantLeft),
  ...plant(F.plantRight),
  // Devordagi rasmlar
  { shape: 'box', size: [0.06, 0.62, 0.76], at: [HOUSE.minX + 0.03, 1.6, -2.35], color: C.wood },
  { shape: 'box', size: [0.08, 0.48, 0.62], at: [HOUSE.minX + 0.035, 1.6, -2.35], color: C.mint },
  { shape: 'ball', size: [0.09, 0.26, 0.26], at: [HOUSE.minX + 0.05, 1.56, -2.35], color: C.yellow },
  { shape: 'box', size: [0.06, 0.46, 0.46], at: [HOUSE.minX + 0.03, 1.65, -1.5], color: C.wood },
  { shape: 'box', size: [0.08, 0.34, 0.34], at: [HOUSE.minX + 0.035, 1.65, -1.5], color: C.pink },
]

const geometry = mergeParts(parts, indoorShade)

export function Interior() {
  return <mesh geometry={geometry} material={bakedMaterial} />
}
