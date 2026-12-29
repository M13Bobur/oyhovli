import { create } from 'zustand'
import { flowerState, type Flower } from '../game/growth'
import { nearestPlot } from '../game/plot'
import * as api from '../net/api'
import { coalesce } from '../net/coalesce'
import type { SpeciesId } from '../world/species'
import { motion, usePlayer } from './player'

const TICK_MS = 20_000

interface GardenState {
  loaded: boolean
  flowers: readonly Flower[]
  /** Server vaqti, ms. Vaqti-vaqti bilan yangilanadi: o'sish shundan hisoblanadi. */
  now: number
  /** Yonida turgan gul joyi. */
  target: number | null
  /** O'simlik turi tanlanayotgan joy. */
  picking: number | null
  busy: boolean
  error: api.ErrorKey | null
}

const EMPTY: GardenState = {
  loaded: false, flowers: [], now: Date.now(), target: null, picking: null, busy: false, error: null,
}

export const useGarden = create<GardenState>()(() => EMPTY)
const { getState, setState } = useGarden

/** Server soati − telefon soati. */
let clockOffset = 0
let session = 0
const serverTime = () => Date.now() + clockOffset

export const loadGarden = coalesce(async () => {
  const mine = session
  try {
    const { flowers, clockOffset: offset } = await api.loadGarden()
    if (mine !== session) return
    clockOffset = offset
    setState({ flowers, now: serverTime(), loaded: true })
  } catch (error) {
    console.warn('Gullar yangilanmadi', error)
  }
})

export type GardenAction = 'plant' | 'water'

/** Hozir shu joyda nima qilish mumkin. */
export function gardenAction({ loaded, target, flowers, now }: GardenState): GardenAction | null {
  if (!loaded || target === null) return null
  const flower = flowers.find((f) => f.plot === target)
  if (!flower) return 'plant'
  return flowerState(flower, now).thirsty ? 'water' : null
}

async function act(task: () => Promise<void>): Promise<void> {
  if (getState().busy) return
  const mine = session
  setState({ busy: true, error: null })
  try {
    await task()
    await loadGarden()
  } catch (error) {
    if (mine === session) setState({ error: error instanceof api.AppError ? error.key : 'unknown' })
  } finally {
    if (mine === session) setState({ busy: false })
  }
}

/** Harakat tugmasi gul yonida shuni bajaradi. Qiladigan ish bo'lmasa `false`. */
export function runGardenAction(): boolean {
  const state = getState()
  const action = gardenAction(state)
  if (action === 'plant') setState({ picking: state.target, error: null })
  else if (action === 'water') {
    const flower = state.flowers.find((f) => f.plot === state.target)
    if (flower) void act(() => api.waterFlower(flower.id))
  }
  return action !== null
}

export const closePicker = (): void => setState({ picking: null })

export function plant(species: SpeciesId): void {
  const { picking } = getState()
  if (picking === null) return
  setState({ picking: null })
  void act(() => api.plantFlower(picking, species))
}

export function updateTarget(): void {
  const target = usePlayer.getState().sitting ? null : nearestPlot(motion.x, motion.z)
  if (target !== getState().target) setState({ target, error: null })
}

export function openGarden(): () => void {
  session++
  void loadGarden()
  const timer = setInterval(() => setState({ now: serverTime() }), TICK_MS)
  return () => {
    session++
    clearInterval(timer)
    setState(EMPTY)
  }
}
