import { flowerState } from '../game/growth'
import { useGarden } from '../stores/garden'
import { uz } from '../texts/uz'
import { flowerId, FLOWERS } from '../world/flowers'

/** Yonida turgan gulning holati. */
export function GardenHint() {
  const { loaded, target, flowers, now, error } = useGarden()
  if (!loaded || target === null) return null
  const flower = flowers.find((f) => f.plot === target)
  let text: string = uz.garden.empty
  if (flower) {
    const { stage, wetHours, dry } = flowerState(flower, now)
    const name = uz.flowers[FLOWERS[flowerId(flower.species)].nameKey]
    text = `${name}, ${uz.garden.stages[stage]}. ${dry ? uz.garden.dry : uz.garden.wet(wetHours)}`
  }
  return <output className="chip garden-hint">{error ? uz.errors[error] : text}</output>
}
