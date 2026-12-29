import { closePicker, plant, useGarden } from '../stores/garden'
import { uz } from '../texts/uz'
import { SPECIES, SPECIES_IDS } from '../world/species'
import { thumbnails } from '../world/thumbnails'
import { Dialog } from './Dialog'

export function PlantPicker() {
  const picking = useGarden((s) => s.picking)
  if (picking === null) return null
  return (
    <Dialog title={uz.garden.pick} onClose={closePicker}>
      <div className="plant-picker">
        {(['flower', 'vegetable'] as const).map((kind) => (
          <section key={kind}>
            <h3>{uz.garden.kinds[kind]}</h3>
            <div className="plant-grid">
              {SPECIES_IDS.filter((id) => SPECIES[id].kind === kind).map((id) => (
                <button key={id} type="button" onClick={() => plant(id)}>
                  <img src={thumbnails[id]} alt="" width={64} height={64} />
                  {uz.plants[id]}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <button type="button" className="link" onClick={closePicker}>{uz.common.cancel}</button>
    </Dialog>
  )
}
