import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Matrix4 } from 'three'
import {
  ATTIC, CHIMNEY, DOOR, HOUSE, innerRoof, PORCH, ROOF, WALL_HEIGHT as H, WALL_THICKNESS as T, WINDOWS, type WindowSpec,
} from './layout'
import {
  boxUv, indoorShade, matrix, mergeParts, uprightUv, vertexColorMaterial, wallShade, type Part, type Shade, type UvMap,
} from './geometry'
import { Instances } from './Instances'
import { deckMaterial, indoorWoodMaterial, shingleMaterial, woodMaterial } from './materials'
import { SUN } from './sun'

const C = {
  inside: '#ffd096', trimInside: '#a8683c', outside: '#ffa75c', trim: '#b9622f', dark: '#8a431f', deck: '#dba266',
  roof: '#5c5c66', stone: '#b9ac99', door: '#8d4d28', doorDark: '#743c1e', brick: '#d3bba0', yellow: '#f8d98a',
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
  const bar = 0.11
  const depth = T + 0.09
  const midY = (o.bottom + o.top) / 2
  const part = (u: number, y: number, du: number, dy: number, dout = depth, color = C.trim): Part => ({
    shape: 'block', size: sized(side, du, dy, dout), at: onWall(side, u, y, T / 2), color,
  })
  const parts = [
    part(o.at - o.width / 2, midY, bar, o.top - o.bottom + bar),
    part(o.at + o.width / 2, midY, bar, o.top - o.bottom + bar),
    part(o.at, o.top, o.width + bar, bar),
  ]
  if (o.bottom > 0) {
    parts.push(
      part(o.at, o.bottom, o.width + 0.2, bar, depth + 0.08),
      part(o.at, midY, 0.05, o.top - o.bottom, 0.06, '#fff6e6'),
      part(o.at, midY, o.width, 0.05, 0.06, '#fff6e6'),
    )
  }
  return parts
}

const rise = ROOF.ridge - ROOF.eave
const slope = Math.atan2(rise, ROOF.halfWidth)
const slopeLength = Math.hypot(rise, ROOF.halfWidth)
const roofDepth = ROOF.front - ROOF.back
const roofZ = (ROOF.front + ROOF.back) / 2

/** Tom qiyaligi bo'ylab yotgan taxta: `lift` — tom yuzasidan ko'tarilishi. */
const onSlope = (s: number, z: number, depth: number, thickness: number, lift: number, color: string): Part => ({
  shape: 'block',
  size: [slopeLength + 0.1, thickness, depth],
  at: [s * (ROOF.halfWidth / 2 + Math.sin(slope) * lift), ROOF.eave + rise / 2 + Math.cos(slope) * lift, z],
  rot: [0, 0, -s * slope],
  color,
})

const roofUv: UvMap = (x, y, z, _nx, _ny, nz) =>
  Math.abs(nz) > 0.7 ? [x / 2.6, y / 2.6] : [z / 2.6, y / Math.sin(slope) / 2.6]

const roof = mergeParts([
  ...[-1, 1].map((s) => onSlope(s, roofZ, roofDepth, 0.16, 0.08, C.roof)),
  { shape: 'block', size: [0.34, 0.1, roofDepth + 0.04], at: [0, ROOF.ridge + 0.13, roofZ], color: '#4a4a52' },
], () => 1, roofUv)

const doorLeft = DOOR.x - DOOR.width / 2
const doorRight = DOOR.x + DOOR.width / 2
const gableFront = PORCH.front
const gableBack = HOUSE.minZ - T
const gableHalf = ((ROOF.ridge - H) / rise) * ROOF.halfWidth - 0.03

/** Ayvon ichi soyada: old devor pastroq yorug'likda. */
const outsideShade: Shade = (y, nx, ny, nz) => wallShade(y, nx, ny, nz) * (nz < -0.5 ? 0.85 : 1)
const atticY = (ATTIC.bottom + ATTIC.top) / 2

const outside = mergeParts([
  ...SIDES.flatMap((side) => wallLayer(side, 'outside').map((p): Part => (side === 'front' ? { ...p, shade: 0.72 } : p))),
  {
    shape: 'gable', size: [gableFront - gableBack, ROOF.ridge - H - 0.04, gableHalf * 2],
    at: [0, H, (gableFront + gableBack) / 2], rot: [0, Math.PI / 2, 0], color: C.outside,
  },
  // Ayvon shifti va old to'sin
  { shape: 'block', size: [gableHalf * 2, 0.06, PORCH.front - T], at: [0, H, (PORCH.front + T) / 2], color: C.outside, shade: 0.6 },
  { shape: 'block', size: [gableHalf * 2 + 0.1, 0.22, 0.18], at: [0, H - 0.02, PORCH.front - 0.04], color: C.trim },
  // Tom qirrasidagi taxtalar, to'q qizg'ish
  ...[ROOF.front - 0.03, ROOF.back + 0.03].flatMap((z) => [-1, 1].map((s) => onSlope(s, z, 0.1, 0.26, -0.12, C.trim))),
  ...[-1, 1].map((s) => onSlope(s, roofZ, roofDepth - 0.1, 0.04, -0.03, C.dark)),
  ...SIDES.flatMap((side) => openings(side).flatMap((o) => frame(side, o))),
  // Cherdak derazalari: old va orqa peshtoqda
  ...[gableFront + 0.03, gableBack - 0.03].flatMap((z) => [-1, 1].flatMap((s): Part[] => [
    { shape: 'block', size: [0.13, ATTIC.top - ATTIC.bottom + 0.13, 0.12], at: [s * ATTIC.width / 2, atticY, z], color: C.trim },
    { shape: 'block', size: [ATTIC.width + 0.13, 0.13, 0.12], at: [0, atticY + s * (ATTIC.top - ATTIC.bottom) / 2, z], color: C.trim },
  ])),
  { shape: 'block', size: [ATTIC.width + 0.5, 0.26, 0.34], at: [0, ATTIC.bottom - 0.12, gableFront + 0.17], color: C.trim },
  // Old derazalar tagidagi gul qutilari
  ...WINDOWS.filter((w) => w.side === 'front').map((w): Part => ({
    shape: 'block', size: [w.width + 0.2, 0.2, 0.2], at: [w.at, w.bottom - 0.2, T + 0.12], color: C.trim,
  })),
  // Panjara tutqichlari
  ...[-1, 1].flatMap((s) => [PORCH.railTop, 0.14].flatMap((y): Part[] => [
    { shape: 'block', size: [2.9, 0.09, 0.1], at: [s * 2.9, y, PORCH.front - 0.1], color: C.trim },
    { shape: 'block', size: [0.1, 0.09, PORCH.front - T], at: [s * 4.35, y, (PORCH.front + T) / 2], color: C.trim },
  ])),
  // Ochiq eshik ichkarida, devorga yopishib turadi
  { shape: 'block', size: [1.5, 2.12, 0.07], at: [doorRight + 0.8, 1.08, -0.07], color: C.door },
], outsideShade, boxUv(1.6))

const upright = mergeParts([
  ...PORCH.postX.map((x): Part => ({ shape: 'block', size: [0.18, H, 0.18], at: [x, H / 2, PORCH.front - 0.1], color: C.trim })),
  ...[-1, 1].flatMap((s) => [
    ...Array.from({ length: 13 }, (_, i): Part => ({
      shape: 'block', size: [0.06, 0.7, 0.05], at: [s * (1.68 + i * 0.205), 0.5, PORCH.front - 0.1], color: C.outside,
    })),
    ...Array.from({ length: 10 }, (_, i): Part => ({
      shape: 'block', size: [0.05, 0.7, 0.06], at: [s * 4.35, 0.5, 0.35 + i * 0.205], color: C.outside,
    })),
  ]),
], wallShade, uprightUv(1.6))

const deck = mergeParts([
  { shape: 'block', size: [9, 0.14, PORCH.front - T + 0.05], at: [0, -0.06, (PORCH.front + T) / 2 + 0.02], color: C.deck, shade: 0.85 },
  { shape: 'block', size: [DOOR.width, 0.04, T + 0.1], at: [DOOR.x, 0.002, T / 2], color: C.deck, shade: 0.8 },
  { shape: 'block', size: [2.7, 0.07, 0.45], at: [0, -0.02, PORCH.front + 0.24], color: C.deck },
], () => 1, boxUv(1.6))

const details = mergeParts([
  ...SIDES.flatMap((side) => skirting(side, 0.2, 0.08, T, T + 0.04, C.stone)),
  // Mo'ri tagi tom qiyaligi bo'yicha pog'onali: ikkinchi qavat shiftidan chiqib qolmaydi.
  ...Array.from({ length: 5 }, (_, i): Part => {
    const x = CHIMNEY.x - 0.375 + i * 0.15
    const bottom = innerRoof(x) + 0.03
    return { shape: 'block', size: [0.15, CHIMNEY.top - bottom, 0.75], at: [x + 0.075, (CHIMNEY.top + bottom) / 2, CHIMNEY.z], color: C.brick }
  }),
  { shape: 'block', size: [0.88, 0.14, 0.88], at: [CHIMNEY.x, CHIMNEY.top, CHIMNEY.z], color: '#bda488' },
  ...[gableFront + 0.03, gableBack - 0.03].flatMap((z): Part[] => [
    { shape: 'block', size: [0.07, ATTIC.top - ATTIC.bottom, 0.08], at: [0, atticY, z], color: '#fff6e6' },
    { shape: 'block', size: [ATTIC.width, 0.07, 0.08], at: [0, atticY, z], color: '#fff6e6' },
  ]),
  { shape: 'block', size: [1.1, 0.75, 0.04], at: [doorRight + 0.8, 1.6, -0.11], color: C.doorDark },
  { shape: 'block', size: [1.1, 0.75, 0.04], at: [doorRight + 0.8, 0.62, -0.11], color: C.doorDark },
  { shape: 'ball', size: [0.1, 0.1, 0.1], at: [doorRight + 1.42, 1.08, -0.14], color: C.yellow },
  ...[doorLeft - 0.3, doorRight + 0.3].map((x): Part => ({
    shape: 'ball', size: [0.15, 0.2, 0.15], at: [x, 1.9, T + 0.07], color: '#fff0bd', shade: 1.2,
  })),
], wallShade)

/** Qo'shni uylar: shu geometriyaning o'zi, ichi ko'rinmasligi uchun derazasi to'q rangda. */
const HOME = [matrix([0, 0, 0])]
const NEIGHBOURS: Matrix4[] = [
  matrix([-25, -0.05, -9], [0, 0.5, 0], [0.92, 0.92, 0.92]),
  matrix([25.5, -0.05, -4], [0, -0.55, 0], [0.92, 0.92, 0.92]),
]
const ALL = [...HOME, ...NEIGHBOURS]
const darkPanes = mergeParts([
  { shape: 'block', size: [HOUSE.maxX * 2 + T, H - 0.1, HOUSE.maxZ - HOUSE.minZ + T], at: [0, H / 2, (HOUSE.minZ + HOUSE.maxZ) / 2], color: '#5e8587' },
  { shape: 'block', size: [DOOR.width, DOOR.height, 0.08], at: [0, DOOR.height / 2, T], color: C.door },
])

const inside = mergeParts([
  ...SIDES.flatMap((side) => wallLayer(side, 'inside')),
  ...SIDES.flatMap((side) => skirting(side, 0.14, 0.05, -0.02, 0, C.trimInside)),
], (...at) => indoorShade(...at) * 1.16, boxUv(1.6))

const glass = mergeParts(
  WINDOWS.map((w): Part => ({
    shape: 'block',
    size: sized(w.side, w.width, w.top - w.bottom, 0.02),
    at: onWall(w.side, w.at, (w.bottom + w.top) / 2, T / 2),
    color: '#d8f0f8',
  })),
)
const glassMaterial = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false })

/** Tashqaridan oyna to'q ko'rinadi: yuzasi faqat tashqariga qaragan, ichkaridan umuman chizilmaydi. */
const TURN: Record<Side, number> = { front: 0, back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }
const paneGeometry = new PlaneGeometry(1, 1)
const paneMaterial = new MeshBasicMaterial({ color: '#2c5557', transparent: true, opacity: 0.62, depthWrite: false })
const panes = WINDOWS.map((w) =>
  matrix(onWall(w.side, w.at, (w.bottom + w.top) / 2, T / 2 + 0.02), [0, TURN[w.side], 0], [w.width, w.top - w.bottom, 1]))

/** Cherdak oynasi tashqaridan zich, ichkaridan ochiq ko'rinadi: peshtoqning orqa yuzasi ham chizilmaydi. */
const atticMaterial = new MeshBasicMaterial({ color: '#6d9a9c' })
const atticPanes = ALL.flatMap((home) => [[gableFront + 0.02, 0], [gableBack - 0.02, Math.PI]].map(([z, turn]) =>
  home.clone().multiply(matrix([0, atticY, z!], [0, turn!, 0], [ATTIC.width, ATTIC.top - ATTIC.bottom, 1]))))

/** Chap derazadan polga tushgan quyosh nuri (old tomonni ayvon to'sadi). */
function sunPatches(): BufferGeometry {
  const vertices = openings('left').flatMap((o) => {
    const corner = (u: number, y: number) => [HOUSE.minX - (y * SUN.x) / SUN.y, 0.028, u - (y * SUN.z) / SUN.y]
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
const patchMaterial = new MeshBasicMaterial({ color: '#fff6cf', transparent: true, opacity: 0.42, depthWrite: false, side: DoubleSide })

export function House() {
  return (
    <>
      <Instances geometry={outside} material={woodMaterial} matrices={ALL} castShadow />
      <Instances geometry={upright} material={woodMaterial} matrices={ALL} castShadow />
      <Instances geometry={roof} material={shingleMaterial} matrices={ALL} castShadow />
      <Instances geometry={details} material={vertexColorMaterial} matrices={ALL} />
      <Instances geometry={darkPanes} material={vertexColorMaterial} matrices={NEIGHBOURS} />
      <mesh geometry={deck} material={deckMaterial} />
      <mesh geometry={inside} material={indoorWoodMaterial} />
      <mesh geometry={patches} material={patchMaterial} renderOrder={1} />
      <Instances geometry={paneGeometry} material={paneMaterial} matrices={panes} renderOrder={5} />
      <Instances geometry={paneGeometry} material={atticMaterial} matrices={atticPanes} />
      <mesh geometry={glass} material={glassMaterial} renderOrder={6} />
    </>
  )
}
