import { flowerState } from '../game/growth'
import { useGarden } from '../stores/garden'
import { uz } from '../texts/uz'
import { SPECIES, speciesId } from '../world/species'

/** Yonida turgan o'simlikning holati. */
export function GardenHint() {
  const { loaded, target, flowers, now, error } = useGarden()
  if (!loaded || target === null) return null
  const flower = flowers.find((f) => f.plot === target)
  let text: string = uz.garden.empty
  if (flower) {
    const { stage, wetHours, dry } = flowerState(flower, now)
    const id = speciesId(flower.species)
    text = `${uz.plants[id]}, ${uz.garden.stages[SPECIES[id].kind][stage]}. ${dry ? uz.garden.dry : uz.garden.wet(wetHours)}`
  }
  return <output className="chip garden-hint">{error ? uz.errors[error] : text}</output>
}
