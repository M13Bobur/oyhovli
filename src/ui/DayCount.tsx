import { dayNumber } from '../game/growth'
import { useGarden } from '../stores/garden'
import { useSession } from '../stores/session'
import { uz } from '../texts/uz'

export function DayCount() {
  const startedOn = useSession((s) => s.couple?.startedOn)
  const now = useGarden((s) => s.now)
  if (!startedOn) return null
  return <output className="chip">{uz.days(dayNumber(startedOn, now))}</output>
}
