import type { uz } from '../texts/uz'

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
