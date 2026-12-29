import { BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import {
  CHIMNEY, DOOR, HOUSE, ROOF, WALL_HEIGHT as H, WALL_THICKNESS as T, WINDOWS, type WindowSpec,
} from './layout'
import { bakedMaterial, indoorShade, mergeParts, outdoorShade, vertexColorMaterial, wallShade, type Part } from './geometry'

const C = {
  inside: '#fdeadb', outside: '#fdeee0', trim: '#fffaf0', stone: '#d9cdbd', door: '#8fcdb8', doorDark: '#76b8a2',
  roof: ['#e39a86', '#dd9180', '#e8a390'], ridge: '#cf8272', wood: '#cf9f72', brick: '#dba58f',
  yellow: '#f8d98a', pink: '#f59f97', leaf: '#8fc07e',
}

type Side = WindowSpec['side']
const SIDES: readonly Side[] = ['front', 'back', 'left', 'right']
const alongX = (side: Side) => side === 'front' || side === 'back'

/** Devor koordinatasi: `u` devor bo'ylab, `out` ichki yuzadan tashqariga. */
function onWall(side: Side, u: number, y: number, out: number): [number, number, number] {
  switch (side) {
    case 'front': return [u, y, HOUSE.maxZ + out]
    case 'back': return [u, y, HOUSE.minZ - out]
    case 'left': return [HOUSE.minX - out, y, u]
    case 'right': return [HOUSE.maxX + out, y, u]
  }
}

const sized = (side: Side, du: number, dy: number, dout: number): [number, number, number] =>
  alongX(side) ? [du, dy, dout] : [dout, dy, du]

interface Opening {
  at: number
  width: number
  bottom: number
  top: number
}

const openings = (side: Side): Opening[] => {
  const list: Opening[] = WINDOWS.filter((w) => w.side === side)
  if (side === 'front') list.push({ at: DOOR.x, width: DOOR.width, bottom: 0, top: DOOR.height })
  return list.sort((a, b) => a.at - b.at)
}

/** Teshiklari bor devor: ichki va tashqi yuzasi alohida qatlam. */
function wallLayer(side: Side, layer: 'inside' | 'outside'): Part[] {
  const extra = layer === 'outside' || !alongX(side) ? (alongX(side) ? T : 0) : 0
  const from = (alongX(side) ? HOUSE.minX : HOUSE.minZ) - extra
  const to = (alongX(side) ? HOUSE.maxX : HOUSE.maxZ) + extra
  const out = layer === 'inside' ? T / 4 : (T * 3) / 4
  const piece = (u0: number, u1: number, y0: number, y1: number): Part => ({
    shape: 'block',
    size: sized(side, u1 - u0, y1 - y0, T / 2),
    at: onWall(side, (u0 + u1) / 2, (y0 + y1) / 2, out),
    color: C[layer],
  })
  const parts: Part[] = []
  let u = from
  for (const o of openings(side)) {
    const left = o.at - o.width / 2
    const right = o.at + o.width / 2
    parts.push(piece(u, left, 0, H), piece(left, right, o.top, H))
    if (o.bottom > 0) parts.push(piece(left, right, 0, o.bottom))
    u = right
  }
  parts.push(piece(u, to, 0, H))
  return parts
}

/** Devor pastidagi taxta (ichkarida) yoki tosh poydevor (tashqarida), eshik joyi ochiq. */
function skirting(side: Side, height: number, thickness: number, out: number, extra: number, color: string): Part[] {
  const from = (alongX(side) ? HOUSE.minX : HOUSE.minZ) - extra
  const to = (alongX(side) ? HOUSE.maxX : HOUSE.maxZ) + extra
  const spans = side === 'front'
    ? [[from, DOOR.x - DOOR.width / 2 - 0.08], [DOOR.x + DOOR.width / 2 + 0.08, to]] as const
    : [[from, to]] as const
  return spans.map(([a, b]): Part => ({
    shape: 'block', size: sized(side, b - a, height, thickness), at: onWall(side, (a + b) / 2, height / 2, out), color,
  }))
}

function frame(side: Side, o: Opening): Part[] {
  const bar = 0.09
  const depth = T + 0.07
  const midY = (o.bottom + o.top) / 2
  const part = (u: number, y: number, du: number, dy: number, dout = depth): Part => ({
    shape: 'box', size: sized(side, du, dy, dout), at: onWall(side, u, y, T / 2), color: C.trim,
  })
  const parts = [
    part(o.at - o.width / 2, midY, bar, o.top - o.bottom + bar),
    part(o.at + o.width / 2, midY, bar, o.top - o.bottom + bar),
    part(o.at, o.top, o.width + bar, bar),
  ]
  if (o.bottom > 0) {
    parts.push(
      part(o.at, o.bottom, o.width + 0.2, bar, depth + 0.08),
      part(o.at, midY, 0.05, o.top - o.bottom, 0.06),
      part(o.at, midY, o.width, 0.05, 0.06),
    )
  }
  return parts
}

const midZ = (HOUSE.minZ + HOUSE.maxZ) / 2
const halfDepth = (HOUSE.maxZ - HOUSE.minZ) / 2 + T
const slope = Math.atan(ROOF.rise / halfDepth)
const roofWidth = HOUSE.maxX - HOUSE.minX + 2 * (T + ROOF.overhang)
const ROWS = 9
const rowLength = (halfDepth + ROOF.overhang) / Math.cos(slope) / ROWS

const tiles: Part[] = [-1, 1].flatMap((s) =>
  Array.from({ length: ROWS }, (_, i): Part => {
    const along = (i + 0.5) * rowLength
    return {
      shape: 'block',
      size: [roofWidth, 0.1, rowLength + 0.07],
      at: [0, H + ROOF.rise - along * Math.sin(slope) + 0.07, midZ + s * along * Math.cos(slope)],
      // Har qator biroz ko'tarilgan: cherepitsa zinasi ko'rinadi.
      rot: [s * (slope - 0.05), 0, 0],
      color: C.roof[i % 3] ?? C.ridge,
      shade: 1,
    }
  }),
)

const doorLeft = DOOR.x - DOOR.width / 2
const doorRight = DOOR.x + DOOR.width / 2

const outside = mergeParts([
  ...SIDES.flatMap((side) => wallLayer(side, 'outside')),
  { shape: 'gable', size: [HOUSE.maxX - HOUSE.minX + 2 * T, ROOF.rise, 2 * halfDepth], at: [0, H, midZ], color: C.outside },
], wallShade)

const details = mergeParts([
  ...SIDES.flatMap((side) => skirting(side, 0.24, 0.08, T, T + 0.04, C.stone)),
  ...SIDES.flatMap((side) => openings(side).flatMap((o) => frame(side, o))),
  ...tiles,
  { shape: 'tube', size: [0.3, roofWidth + 0.04, 0.3], at: [0, H + ROOF.rise + 0.05, midZ], rot: [0, 0, Math.PI / 2], color: C.ridge },
  { shape: 'box', size: [0.75, 2.2, 0.75], at: [CHIMNEY.x, CHIMNEY.top - 1.1, CHIMNEY.z], color: C.brick },
  { shape: 'box', size: [0.85, 0.16, 0.85], at: [CHIMNEY.x, CHIMNEY.top, CHIMNEY.z], color: C.trim },
  // Dumaloq cherdak derazasi
  ...[-1, 1].flatMap((s): Part[] => [
    { shape: 'tube', size: [0.95, 0.08, 0.95], at: [s * (HOUSE.maxX + T), H + 0.85, midZ], rot: [0, 0, Math.PI / 2], color: C.trim },
    { shape: 'tube', size: [0.75, 0.1, 0.75], at: [s * (HOUSE.maxX + T), H + 0.85, midZ], rot: [0, 0, Math.PI / 2], color: '#bfe0ee' },
  ]),
  // Ochiq eshik ichkarida, devorga yopishib turadi
  { shape: 'box', size: [1.5, 2.12, 0.07], at: [doorRight + 0.8, 1.08, -0.07], color: C.door },
  { shape: 'box', size: [1.1, 0.75, 0.04], at: [doorRight + 0.8, 1.6, -0.11], color: C.doorDark },
  { shape: 'box', size: [1.1, 0.75, 0.04], at: [doorRight + 0.8, 0.62, -0.11], color: C.doorDark },
  { shape: 'ball', size: [0.1, 0.1, 0.1], at: [doorRight + 1.42, 1.08, -0.14], color: C.yellow },
  // Ostona va eshik chiroqlari
  { shape: 'block', size: [DOOR.width, 0.04, T + 0.1], at: [DOOR.x, 0.002, T / 2], color: C.wood },
  { shape: 'box', size: [DOOR.width + 0.5, 0.05, 0.55], at: [DOOR.x, 0, 0.52], color: C.stone },
  ...[doorLeft - 0.35, doorRight + 0.35].map((x): Part => ({
    shape: 'ball', size: [0.17, 0.22, 0.17], at: [x, 1.85, T + 0.07], color: '#fff0bd', shade: 1.2,
  })),
  // Old derazalar tagidagi gullar
  ...WINDOWS.filter((w) => w.side === 'front').flatMap((w): Part[] => [
    { shape: 'box', size: [w.width + 0.1, 0.18, 0.15], at: [w.at, w.bottom - 0.16, T + 0.08], color: C.wood },
    ...Array.from({ length: 8 }, (_, i): Part => ({
      shape: 'blob',
      size: [0.2, 0.18, 0.16],
      at: [w.at - w.width / 2 + 0.12 + i * ((w.width - 0.24) / 7), w.bottom - 0.03 + (i % 2) * 0.04, T + 0.08],
      color: [C.pink, C.leaf, C.yellow, C.leaf][i % 4] ?? C.leaf,
    })),
  ]),
], outdoorShade)

const inside = mergeParts([
  ...SIDES.flatMap((side) => wallLayer(side, 'inside')),
  ...SIDES.flatMap((side) => skirting(side, 0.14, 0.05, -0.02, 0, C.trim)),
], indoorShade)

const glass = mergeParts(
  WINDOWS.map((w): Part => ({
    shape: 'block',
    size: sized(w.side, w.width, w.top - w.bottom, 0.02),
    at: onWall(w.side, w.at, (w.bottom + w.top) / 2, T / 2),
    color: '#d8f0f8',
  })),
)
const glassMaterial = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false })

/** Quyosh nuri (GameCanvas'dagi yo'nalish bilan bir xil) deraza va eshikdan polga tushgan joy. */
function sunPatches(): BufferGeometry {
  const shiftX = 5 / 9
  const shiftZ = -6 / 9
  const vertices = openings('front').flatMap((o) => {
    const corner = (u: number, y: number) => [u + y * shiftX, 0.028, HOUSE.maxZ + y * shiftZ]
    const a = corner(o.at - o.width / 2, o.bottom)
    const b = corner(o.at + o.width / 2, o.bottom)
    const c = corner(o.at + o.width / 2, o.top)
    const d = corner(o.at - o.width / 2, o.top)
    return [...a, ...b, ...c, ...a, ...c, ...d]
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  return geometry
}
const patches = sunPatches()
const patchMaterial = new MeshBasicMaterial({ color: '#fff6cf', transparent: true, opacity: 0.42, depthWrite: false })

export function House() {
  return (
    <>
      <mesh geometry={outside} material={vertexColorMaterial} />
      <mesh geometry={details} material={vertexColorMaterial} />
      <mesh geometry={inside} material={bakedMaterial} />
      <mesh geometry={patches} material={patchMaterial} renderOrder={1} />
      <mesh geometry={glass} material={glassMaterial} renderOrder={6} />
    </>
  )
}
