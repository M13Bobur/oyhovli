import { closePicker, plant, useGarden } from '../stores/garden'
import { uz } from '../texts/uz'
import { FLOWER_IDS, FLOWERS } from '../world/flowers'
import { Dialog } from './Dialog'

export function FlowerPicker() {
  const picking = useGarden((s) => s.picking)
  if (picking === null) return null
  return (
    <Dialog title={uz.garden.pick} onClose={closePicker}>
      <div className="flower-grid">
        {FLOWER_IDS.map((id) => (
          <button key={id} type="button" onClick={() => plant(id)}>
            <span className="swatch" style={{ background: FLOWERS[id].color }} aria-hidden="true" />
            {uz.flowers[FLOWERS[id].nameKey]}
          </button>
        ))}
      </div>
      <button type="button" className="link" onClick={closePicker}>{uz.common.cancel}</button>
    </Dialog>
  )
}
