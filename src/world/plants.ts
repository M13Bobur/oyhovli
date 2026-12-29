import { PlaneGeometry, type BufferGeometry, type Matrix4 } from 'three'
import { matrix, mergeCards, mergeParts, type Card, type Part, type Vec3 } from './geometry'
import { BORDERS, TREES, YARD_ITEMS as Y, type Rect } from './layout'
import { seeded } from './random'

/** Toj: barg kartalari bir nechta ellipsoid ustiga sochiladi. */
function crown(blobs: readonly (readonly [Vec3, number])[], perBlob: number, size: number, seed: number): BufferGeometry {
  const random = seeded(seed)
  const cards: Card[] = blobs.flatMap(([at, radius]) =>
    Array.from({ length: perBlob }, (_, i): Card => {
      const up = 1 - (2 * (i + 0.5)) / perBlob
      const around = i * 2.4 + random()
      const flat = Math.sqrt(1 - up * up)
      const dir: Vec3 = [Math.cos(around) * flat, up, Math.sin(around) * flat]
      const reach = radius * (0.62 + random() * 0.3)
      // Pastki va ichki barglar to'qroq.
      const light = Math.round(118 + 90 * ((up + 1) / 2) + random() * 36)
      return {
        at: [at[0] + dir[0] * reach, at[1] + dir[1] * reach * 0.85, at[2] + dir[2] * reach],
        size: size * (0.85 + random() * 0.4),
        facing: [dir[0] + (random() - 0.5) * 1.5, dir[1] + 0.35, dir[2] + (random() - 0.5) * 1.5],
        spin: random() * 6.3,
        color: `rgb(${Math.round(light * 0.96)},${light},${Math.round(light * 0.72)})`,
      }
    }))
  const middle = blobs.reduce<Vec3>((sum, [at]) => [sum[0] + at[0], sum[1] + at[1], sum[2] + at[2]], [0, 0, 0])
  return mergeCards(cards, [middle[0] / blobs.length, middle[1] / blobs.length - 0.3, middle[2] / blobs.length])
}

const BARK = '#7a5a40'
const branch = (at: Vec3, rot: Vec3, length: number, thick: number): Part => ({ shape: 'cone', size: [thick, length, thick], at, rot, color: BARK })

/** Olma daraxti, o'lchami 1 bo'lganda bo'yi ~3 m. */
export const appleTrunk = mergeParts([
  { shape: 'cone', size: [0.24, 3, 0.24], at: [0, 1.45, 0], color: BARK },
  branch([0.28, 1.75, 0.05], [0, 0, -0.75], 1.1, 0.12),
  branch([-0.26, 1.7, 0.1], [0.3, 0, 0.8], 1.1, 0.12),
  branch([0, 1.8, -0.26], [-0.8, 0, 0], 1, 0.11),
])
export const appleCrown = crown([[[0.05, 2.65, 0], 0.55], [[0.75, 2.15, 0.2], 0.48], [[-0.72, 2.25, 0.25], 0.5], [[0.1, 2.05, -0.72], 0.46], [[-0.1, 1.95, 0.7], 0.4]], 10, 0.74, 4)
export const apples = mergeParts(Array.from({ length: 16 }, (_, i): Part => {
  const a = i * 2.4
  const up = 1.75 + ((i * 7) % 16) * 0.065
  const r = 0.95 - Math.abs(up - 2.1) * 0.5
  return { shape: 'blob', size: [0.12, 0.12, 0.12], at: [Math.cos(a) * r, up, Math.sin(a) * r], color: '#e2331f' }
}))
export const appleSpots: Matrix4[] = TREES.map((t, i) => matrix([t.x, -0.03, t.z], [0, i * 1.7, 0], [t.size, t.size, t.size]))

/** O'rmon daraxti: baland tana, siyrakroq toj. */
export const forestTrunk = mergeParts([
  { shape: 'cone', size: [0.42, 5.4, 0.42], at: [0, 2.6, 0], color: '#6d5340' },
  branch([0.5, 3.1, 0], [0, 0, -0.8], 1.7, 0.16),
  branch([-0.45, 3.4, 0.2], [0.3, 0, 0.8], 1.6, 0.15),
])
export const forestCrown = crown([[[0.1, 5.6, 0], 1.05], [[1.15, 4.3, 0.3], 0.95], [[-1.1, 4.7, 0.4], 0.95], [[0.2, 4.1, -1.15], 0.9], [[-0.4, 3.3, 0.9], 0.7]], 9, 1.55, 12)

/** Gul butasi tagi. */
export const shrub = crown([[[0, 0.3, 0], 0.5]], 9, 0.62, 31)

export const billboard = new PlaneGeometry(1, 1)
billboard.getAttribute('uv').array.forEach((v, i, all) => { if (i % 2 === 0) all[i] = v * 0.5 })

/** Lavanda: uchta kesishgan karta. */
export const lavender = (() => {
  const planes = mergeCards([0, 1, 2].map((i): Card => ({
    at: [0, 0.36, 0], size: 0.78, facing: [Math.sin(i * 1.05), 0, Math.cos(i * 1.05)], spin: 0, color: '#ffffff',
  })), [0, -1, 0])
  const uv = planes.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + uv.getX(i) * 0.5)
  return planes
})()

const WHITE = ['#ffffff', '#fbf6ec']
const BLUSH = ['#f9cdd6', '#fbe3e4', '#f3aebf']
const BLUE = ['#bccbf6', '#cfc4f3', '#a9bbf0']
const PINK = ['#ee6fa0', '#f493b6', '#d94c86']
const RED = ['#ee4a38', '#f2604a', '#d93227']

interface Heads { spots: Matrix4[]; colors: string[] }
export const shrubs: Matrix4[] = []
export const cores: Matrix4[] = []
export const coreColors: string[] = []
export const heads: Heads = { spots: [], colors: [] }
export const lavenders: Matrix4[] = []

const random = seeded(63)
const core = (at: Vec3, size: Vec3, color: string) => {
  cores.push(matrix(at, [0, random() * 6.3, 0], size))
  coreColors.push(color)
}
const head = (x: number, y: number, z: number, size: number, palette: readonly string[]) => {
  heads.spots.push(matrix([x, y, z], [0, 0, 0], [size, size, size]))
  heads.colors.push(palette[Math.floor(random() * palette.length)] ?? '#ffffff')
}

/** Gulli buta: to'q barg ustida dumaloq gul boshlari. */
function flowering(x: number, z: number, r: number, palette: readonly string[], y = 0, count = 8) {
  shrubs.push(matrix([x, y - 0.03, z], [0, random() * 6.3, 0], [r / 0.5, r / 0.5, r / 0.5]))
  core([x, y + r * 0.45, z], [r * 1.5, r * 1.25, r * 1.5], '#76905f')
  for (let i = 0; i < count; i++) {
    const up = 0.25 + 0.75 * ((i + 0.5) / count)
    const a = i * 2.4 + random() * 0.6
    const flat = Math.sqrt(1 - up * up)
    head(x + Math.cos(a) * flat * r * 1.05, y + r * (0.25 + up * 0.95), z + Math.sin(a) * flat * r * 1.05, r * (0.5 + random() * 0.18), palette)
  }
}

const boxwood = (x: number, z: number, size: number, y = 0) => core([x, y + size * 0.46, z], [size, size, size], '#d9f09a')
const lavenderAt = (x: number, z: number, size = 1) =>
  lavenders.push(matrix([x, -0.03, z], [0, random() * 6.3, 0], [size, size, size]))

function border(r: Rect, palettes: readonly (readonly string[])[], step = 0.88) {
  const alongX = r.w > r.d
  const count = Math.round((alongX ? r.w : r.d) / step)
  for (let i = 0; i < count; i++) {
    const t = ((i + 0.5) / count - 0.5) * (alongX ? r.w : r.d)
    const wobble = (random() - 0.5) * 0.25
    // Bir rang ketma-ket bir nechta butada takrorlanadi.
    const palette = palettes[Math.floor(i / 2) % palettes.length] ?? WHITE
    flowering(r.x + (alongX ? t : wobble), r.z + (alongX ? wobble : t), 0.44 + random() * 0.14, palette)
  }
}

border(BORDERS.right, [WHITE, BLUSH, BLUE, RED, BLUSH, BLUE, WHITE, PINK])
border(BORDERS.left, [BLUE, RED, WHITE, BLUE, PINK, BLUSH, WHITE], 1)
border(BORDERS.back, [WHITE, BLUSH, BLUE, WHITE], 1)
border(BORDERS.houseSide, [BLUE, PINK, BLUE, BLUSH, WHITE], 0.8)

const mixed = (r: Rect, items: readonly (readonly string[] | 'lavender')[]) =>
  items.forEach((item, i) => {
    const x = r.x + ((i + 0.5) / items.length - 0.5) * (r.w - 0.2)
    if (item !== 'lavender') return flowering(x, r.z, 0.4, item)
    for (const [dx, dz] of [[-0.16, 0.1], [0.18, 0.14], [0, -0.16]] as const) lavenderAt(x + dx, r.z + dz)
  })
mixed(BORDERS.lawn, [PINK, BLUSH, WHITE, 'lavender', 'lavender'])
mixed(BORDERS.island, [RED, RED, 'lavender'])

for (const s of [-1, 1]) {
  const { z } = BORDERS.porchLeft
  boxwood(s * 1.95, z, 0.56)
  for (const x of [2.5, 2.85, 3.2]) lavenderAt(s * x, z + (x === 2.85 ? 0.12 : -0.05), 0.85)
  boxwood(s * 3.65, z, 0.5)
  lavenderAt(s * 4.1, z, 0.85)
}

/** Loy tuvaklar: joyi va kengligi. */
export const POTS: readonly { x: number; z: number; size: number }[] = [
  { x: Y.junctionPots.x + 0.5, z: Y.junctionPots.z, size: 0.55 },
  { x: Y.patioPots.x, z: Y.patioPots.z - 0.4, size: 0.5 },
  { x: Y.patioPots.x, z: Y.patioPots.z + 0.4, size: 0.42 },
  { x: 3.2, z: 0.75, size: 0.48 },
]
flowering(POTS[0]!.x, POTS[0]!.z, 0.36, RED, 0.42, 10)
flowering(POTS[1]!.x, POTS[1]!.z, 0.33, PINK, 0.38, 9)
boxwood(POTS[2]!.x, POTS[2]!.z, 0.55, 0.3)
flowering(POTS[3]!.x, POTS[3]!.z, 0.33, BLUSH, 0.38, 9)
boxwood(Y.junctionPots.x - 0.45, Y.junctionPots.z, 0.86)

// Deraza qutilaridagi gullar
const boxOfFlowers = (x: number, y: number, z: number, width: number) => {
  const n = Math.round(width / 0.17)
  for (let i = 0; i < n; i++) {
    const at = x + ((i + 0.5) / n - 0.5) * width
    if (i % 2 === 0) core([at, y - 0.02, z], [0.3, 0.2, 0.24], '#8fae6c')
    head(at, y + 0.06 + random() * 0.07, z + 0.05 + random() * 0.05, 0.2 + random() * 0.05, [WHITE, BLUSH, PINK][i % 3]!)
  }
}
boxOfFlowers(0, 4.24, 2.62, 1.9)
for (const x of [-2.75, 2.75]) boxOfFlowers(x, 0.9, 0.34, 1.4)

// Sabzavotlar egatlarning orqa qatorida: pomidor, salat, karam
export const tomatoLeaves: Matrix4[] = []
/** Salat va karam. */
export const greens: Matrix4[] = []
export const greenColors: string[] = []
const tomatoParts: Part[] = []
for (let i = 0; i < 7; i++) {
  const x = Y.vegBack.x + (i - 3) * 0.52
  const z = Y.vegBack.z - 0.32
  for (const y of [0.35, 0.72]) tomatoLeaves.push(matrix([x, y, z], [0, i * 1.3 + y, 0], [0.62, 0.7, 0.5]))
  tomatoParts.push({ shape: 'block', size: [0.03, 1.2, 0.03], at: [x, 0.8, z], color: '#b98a55' })
  for (let n = 0; n < 5; n++) {
    tomatoParts.push({
      shape: 'blob', size: [0.1, 0.1, 0.1],
      at: [x + Math.sin(n * 2.2 + i) * 0.2, 0.5 + n * 0.13, z + 0.2 + (n % 2) * 0.05], color: n === 3 ? '#f08a3a' : '#e23a22',
    })
  }
}
export const tomatoes = mergeParts(tomatoParts)
for (let i = 0; i < 9; i++) {
  greens.push(matrix([Y.vegMiddle.x + (i - 4) * 0.4, 0.27, Y.vegMiddle.z - 0.33], [0, i * 1.9, 0], [0.34, 0.36, 0.34]))
  greenColors.push('#efffa0')
  greens.push(matrix([Y.vegFront.x + (i - 4) * 0.4, 0.26, Y.vegFront.z - 0.33], [0, i * 2.3, 0], [0.38, 0.3, 0.38]))
  greenColors.push(i % 3 === 1 ? '#d99ab4' : '#c9e8d0')
}
