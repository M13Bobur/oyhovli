import type { uz } from '../texts/uz'
import type { Stage } from '../game/growth'
import { mergeParts, type Part } from './geometry'
import type { BufferGeometry } from 'three'

/** Gul turlari shu yerda. Kalit bazada `species` bo'lib saqlanadi. */
export const FLOWERS = {
  tulip: { nameKey: 'tulip', color: '#ee8f97' },
  daisy: { nameKey: 'daisy', color: '#ffffff' },
  sunflower: { nameKey: 'sunflower', color: '#f8cd63' },
  lavender: { nameKey: 'lavender', color: '#b9a2e0' },
} as const satisfies Record<string, { nameKey: keyof typeof uz.flowers; color: string }>

export type FlowerId = keyof typeof FLOWERS
export const FLOWER_IDS = Object.keys(FLOWERS) as FlowerId[]
export const flowerId = (species: string): FlowerId => (Object.hasOwn(FLOWERS, species) ? (species as FlowerId) : 'tulip')

const GREEN = '#86c073'
const LEAF = '#9ad184'

const stem = (h: number, thick = 0.035): Part => ({ shape: 'tube', size: [thick, h, thick], at: [0, h / 2, 0], color: GREEN, shade: 1 })
const leaves = (y: number, size: number): Part[] => [-1, 1].map((s) => ({
  shape: 'blob', size: [size, size * 0.28, size * 0.5], at: [s * size * 0.45, y, 0], rot: [0, 0, s * 0.6], color: LEAF, shade: 1,
}))
const petals = (count: number, radius: number, y: number, size: Part['size'], color: string): Part[] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    return { shape: 'blob', size, at: [Math.cos(a) * radius, y, Math.sin(a) * radius], rot: [0, -a, 0], color, shade: 1 }
  })

const seed: Part[] = [
  { shape: 'blob', size: [0.26, 0.12, 0.26], at: [0, 0.02, 0], color: '#8d664b', shade: 1 },
  { shape: 'blob', size: [0.05, 0.08, 0.05], at: [0, 0.09, 0], color: LEAF, shade: 1 },
]
const sprout: Part[] = [stem(0.18), ...leaves(0.17, 0.17)]

const bud = (id: FlowerId): Part[] => {
  const h = id === 'sunflower' ? 0.5 : 0.36
  return [
    stem(h), ...leaves(0.12, 0.22),
    { shape: 'blob', size: [0.12, 0.17, 0.12], at: [0, h + 0.05, 0], color: FLOWERS[id].color, shade: 0.95 },
    { shape: 'blob', size: [0.13, 0.1, 0.13], at: [0, h, 0], color: GREEN, shade: 1 },
  ]
}

const bloom: Record<FlowerId, Part[]> = {
  tulip: [
    stem(0.42), ...leaves(0.13, 0.28),
    ...petals(5, 0.055, 0.52, [0.13, 0.24, 0.13], FLOWERS.tulip.color),
    { shape: 'blob', size: [0.13, 0.2, 0.13], at: [0, 0.51, 0], color: '#f7b2b4', shade: 1 },
  ],
  daisy: [
    stem(0.4), ...leaves(0.12, 0.22),
    ...petals(8, 0.13, 0.42, [0.17, 0.05, 0.1], FLOWERS.daisy.color),
    { shape: 'blob', size: [0.15, 0.1, 0.15], at: [0, 0.44, 0], color: '#f9d06a', shade: 1 },
  ],
  sunflower: [
    stem(0.66, 0.05), ...leaves(0.2, 0.3), ...leaves(0.4, 0.22),
    ...petals(10, 0.18, 0.69, [0.2, 0.05, 0.1], FLOWERS.sunflower.color),
    { shape: 'blob', size: [0.27, 0.1, 0.27], at: [0, 0.71, 0], color: '#99694a', shade: 1 },
  ],
  lavender: [-0.1, 0, 0.1].flatMap((x, i): Part[] => [
    { shape: 'tube', size: [0.025, 0.36, 0.025], at: [x, 0.18, (i % 2) * 0.08], color: GREEN, shade: 1 },
    ...[0, 1, 2, 3].map((n): Part => ({
      shape: 'blob', size: [0.1 - n * 0.015, 0.08, 0.1 - n * 0.015], at: [x, 0.34 + n * 0.065, (i % 2) * 0.08],
      color: FLOWERS.lavender.color, shade: 1 - (n % 2) * 0.08,
    })),
  ]),
}

const cache = new Map<string, BufferGeometry>()

/** Bir xil tur va bosqichdagi gullar bitta geometriyani ishlatadi. */
export function flowerGeometry(species: string, stage: Stage): { key: string; geometry: BufferGeometry } {
  const id = flowerId(species)
  const key = stage === 'bud' || stage === 'bloom' ? `${stage}:${id}` : stage
  let geometry = cache.get(key)
  if (!geometry) {
    geometry = mergeParts(stage === 'seed' ? seed : stage === 'sprout' ? sprout : stage === 'bud' ? bud(id) : bloom[id])
    cache.set(key, geometry)
  }
  return { key, geometry }
}
