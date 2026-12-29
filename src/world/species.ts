import type { uz } from '../texts/uz'
import type { Stage } from '../game/growth'
import { mergeParts, type Part } from './geometry'
import type { BufferGeometry } from 'three'

/** Ekiladigan gul va sabzavotlar. Kalit bazada `species` bo'lib saqlanadi, shuning uchun o'zgartirilmaydi. */
export const SPECIES = {
  tulip: { kind: 'flower', color: '#ee8f97' },
  daisy: { kind: 'flower', color: '#ffffff' },
  sunflower: { kind: 'flower', color: '#f8cd63' },
  lavender: { kind: 'flower', color: '#b9a2e0' },
  tomato: { kind: 'vegetable', color: '#e5402b' },
  carrot: { kind: 'vegetable', color: '#f08a35' },
  cabbage: { kind: 'vegetable', color: '#a9d57c' },
  pumpkin: { kind: 'vegetable', color: '#ee8a2c' },
} as const satisfies { [K in keyof typeof uz.plants]: { kind: 'flower' | 'vegetable'; color: string } }

export type SpeciesId = keyof typeof SPECIES
export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[]
export const speciesId = (species: string): SpeciesId => (Object.hasOwn(SPECIES, species) ? (species as SpeciesId) : 'tulip')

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

/** Sabzavot bargi: markazdan yon tomonga egilgan tuplam. */
const rosette = (count: number, radius: number, y: number, size: Part['size'], tilt: number, color: string): Part[] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + y * 9
    return {
      shape: 'blob', size, at: [Math.cos(a) * radius, y, Math.sin(a) * radius],
      rot: [0, -a, tilt], color, shade: 0.88 + (i % 3) * 0.08,
    }
  })
const fruit = (x: number, y: number, z: number, size: number, color: string): Part =>
  ({ shape: 'ball', size: [size, size * 0.9, size], at: [x, y, z], color, shade: 1 })

const TOMATO_AT = [[0.13, 0.3, 0.1], [-0.13, 0.36, 0.1], [0.02, 0.5, 0.15], [0.14, 0.55, -0.06], [-0.13, 0.58, -0.05], [-0.03, 0.27, -0.15]] as const
const tomato = (color: string, size: number): Part[] => [
  { shape: 'block', size: [0.03, 0.82, 0.03], at: [0, 0.41, -0.02], color: '#b98a55', shade: 1 },
  stem(0.6),
  ...rosette(5, 0.12, 0.2, [0.26, 0.09, 0.17], -0.3, '#5fa345'),
  ...rosette(5, 0.11, 0.42, [0.25, 0.09, 0.16], 0.2, '#6db350'),
  ...rosette(4, 0.07, 0.64, [0.2, 0.08, 0.14], 0.5, '#7cc05c'),
  ...TOMATO_AT.map(([x, y, z]) => fruit(x, y, z, size, color)),
]
const carrot = (grown: number): Part[] => [
  // Ildizning yelkasi tuproqdan chiqib turadi, qolgani yer ostida.
  { shape: 'cone', size: [0.17 * grown, 0.46 * grown, 0.17 * grown], at: [0, -0.12 * grown, 0], rot: [Math.PI, 0, 0], color: SPECIES.carrot.color, shade: 1 },
  { shape: 'ball', size: [0.17 * grown, 0.09 * grown, 0.17 * grown], at: [0, 0.11 * grown, 0], color: '#f59a48', shade: 1 },
  ...rosette(6, 0.09, 0.28 * grown, [0.07, 0.36 * grown, 0.05], -0.45, '#67ad4a'),
  ...rosette(3, 0.03, 0.34 * grown, [0.06, 0.4 * grown, 0.05], -0.12, '#86c765'),
]
const cabbage = (grown: number): Part[] => [
  ...rosette(6, 0.19 * grown, 0.08, [0.3 * grown, 0.07, 0.26 * grown], 0.35, '#6fae5c'),
  ...rosette(5, 0.13 * grown, 0.14 * grown, [0.25 * grown, 0.07, 0.24 * grown], 0.85, '#8cc471'),
  { shape: 'ball', size: [0.29 * grown, 0.27 * grown, 0.29 * grown], at: [0, 0.16 * grown, 0], color: '#bfe293', shade: 1 },
]
const pumpkin = (grown: number, color: string): Part[] => [
  ...Array.from({ length: 7 }, (_, i): Part => {
    const a = (i / 7) * Math.PI * 2
    return {
      shape: 'ball', size: [0.2 * grown, 0.3 * grown, 0.17 * grown],
      at: [Math.cos(a) * 0.1 * grown, 0.15 * grown, Math.sin(a) * 0.1 * grown], rot: [0, -a, 0], color, shade: 0.94 + (i % 2) * 0.06,
    }
  }),
  { shape: 'tube', size: [0.05, 0.12, 0.05], at: [0, 0.3 * grown + 0.03, 0], rot: [0, 0, 0.25], color: '#7b8a3e', shade: 1 },
  ...rosette(4, 0.25, 0.09, [0.26, 0.06, 0.24], 0.25, '#5f9f48'),
]

type VegetableId = { [K in SpeciesId]: (typeof SPECIES)[K]['kind'] extends 'vegetable' ? K : never }[SpeciesId]
type FlowerId = Exclude<SpeciesId, VegetableId>
/** Hosili hali pishmagan sabzavot. */
const unripe: Record<VegetableId, Part[]> = {
  tomato: tomato('#a9c95a', 0.08),
  carrot: carrot(0.65),
  cabbage: cabbage(0.6),
  pumpkin: pumpkin(0.6, '#a8b84a'),
}

const bud = (id: FlowerId): Part[] => {
  const h = id === 'sunflower' ? 0.5 : 0.36
  return [
    stem(h), ...leaves(0.12, 0.22),
    { shape: 'blob', size: [0.12, 0.17, 0.12], at: [0, h + 0.05, 0], color: SPECIES[id].color, shade: 0.95 },
    { shape: 'blob', size: [0.13, 0.1, 0.13], at: [0, h, 0], color: GREEN, shade: 1 },
  ]
}

const bloom: Record<SpeciesId, Part[]> = {
  tomato: tomato(SPECIES.tomato.color, 0.12),
  carrot: carrot(1),
  cabbage: cabbage(1),
  pumpkin: pumpkin(1.15, SPECIES.pumpkin.color),
  tulip: [
    stem(0.42), ...leaves(0.13, 0.28),
    ...petals(5, 0.055, 0.52, [0.13, 0.24, 0.13], SPECIES.tulip.color),
    { shape: 'blob', size: [0.13, 0.2, 0.13], at: [0, 0.51, 0], color: '#f7b2b4', shade: 1 },
  ],
  daisy: [
    stem(0.4), ...leaves(0.12, 0.22),
    ...petals(8, 0.13, 0.42, [0.17, 0.05, 0.1], SPECIES.daisy.color),
    { shape: 'blob', size: [0.15, 0.1, 0.15], at: [0, 0.44, 0], color: '#f9d06a', shade: 1 },
  ],
  sunflower: [
    stem(0.66, 0.05), ...leaves(0.2, 0.3), ...leaves(0.4, 0.22),
    ...petals(10, 0.18, 0.69, [0.2, 0.05, 0.1], SPECIES.sunflower.color),
    { shape: 'blob', size: [0.27, 0.1, 0.27], at: [0, 0.71, 0], color: '#99694a', shade: 1 },
  ],
  lavender: [-0.1, 0, 0.1].flatMap((x, i): Part[] => [
    { shape: 'tube', size: [0.025, 0.36, 0.025], at: [x, 0.18, (i % 2) * 0.08], color: GREEN, shade: 1 },
    ...[0, 1, 2, 3].map((n): Part => ({
      shape: 'blob', size: [0.1 - n * 0.015, 0.08, 0.1 - n * 0.015], at: [x, 0.34 + n * 0.065, (i % 2) * 0.08],
      color: SPECIES.lavender.color, shade: 1 - (n % 2) * 0.08,
    })),
  ]),
}

const budOf = (id: SpeciesId): Part[] => (id in unripe ? unripe[id as VegetableId] : bud(id as FlowerId))

const cache = new Map<string, BufferGeometry>()

/** Bir xil tur va bosqichdagi o'simliklar bitta geometriyani ishlatadi. */
export function speciesGeometry(species: string, stage: Stage): { key: string; geometry: BufferGeometry } {
  const id = speciesId(species)
  const key = stage === 'bud' || stage === 'bloom' ? `${stage}:${id}` : stage
  let geometry = cache.get(key)
  if (!geometry) {
    geometry = mergeParts(stage === 'seed' ? seed : stage === 'sprout' ? sprout : stage === 'bud' ? budOf(id) : bloom[id])
    cache.set(key, geometry)
  }
  return { key, geometry }
}
