import { create } from 'zustand'
import { HUG } from '../config/game'
import { inWay } from '../game/collision'
import { hugSpots, parseSpot, type Spot } from '../game/hug'
import { createRemoteTrack, parseSample } from '../game/interpolation'
import { isGrounded } from '../game/movement'
import { playerSnapshots } from '../game/snapshot'
import { openRoom, type Room } from '../net/room'
import { OBSTACLES } from '../world/layout'
import { loadGarden } from './garden'
import { loadLetters } from './letters'
import { motion, usePlayer } from './player'
import { refresh } from './session'

/** Uzilib darhol qaytgan ulanishda sherik yo'qolib-paydo bo'lmasligi uchun. */
const LEAVE_GRACE_MS = 3000

type Hug =
  | { phase: 'none' }
  /** Men so'radim, javob kutyapman. */
  | { phase: 'asking' }
  /** Sherik so'radi. */
  | { phase: 'asked' }
  | { phase: 'hugging'; spot: Spot }

interface PartnerState {
  /** O'zimning jonli ulanishim. */
  linked: boolean
  online: boolean
  /** Quchoqlash masofasida va oyoqda turibdi. */
  near: boolean
  hug: Hug
}

const EMPTY: PartnerState = { linked: false, online: false, near: false, hug: { phase: 'none' } }
const NONE: Hug = { phase: 'none' }

export const usePartner = create<PartnerState>()(() => EMPTY)
const { getState, setState } = usePartner

/** Sherikning tarmoqdan kelgan harakati va ekranda chizilgan oxirgi joyi. */
export const partnerTrack = createRemoteTrack()
export const partnerPose = {
  x: 0,
  y: 0,
  z: 0,
  visible: false,
  /** Yo'lni to'sadi. O'rindiqda o'tirganda mebelning o'zi to'siq, quchoqda esa joy aniq belgilangan. */
  solid: false,
  /** O'tirgan yoki yotgan bo'lsa, band qilgan o'rindig'i. */
  sitter: null as { x: number; z: number } | null,
}

let room: Room | null = null
let hugTimer: ReturnType<typeof setTimeout> | undefined

function setHug(hug: Hug, ms?: number, onTimeout: () => void = () => setHug(NONE)) {
  clearTimeout(hugTimer)
  setState({ hug })
  if (ms !== undefined) hugTimer = setTimeout(onTimeout, ms)
}

const canHug = () => !usePlayer.getState().sitting && isGrounded(motion) && partnerPose.visible

export function askHug(): void {
  if (getState().hug.phase !== 'none' || !getState().near || !canHug()) return
  room?.send('hug_request')
  setHug({ phase: 'asking' }, HUG.answerMs, cancelHug)
}

export function acceptHug(): void {
  if (getState().hug.phase === 'none' || getState().hug.phase === 'hugging') return
  const spots = canHug() ? hugSpots(motion, partnerPose, OBSTACLES.filter((c) => inWay(c, motion.y))) : null
  if (!spots) return declineHug()
  room?.send('hug_accept', spots.b)
  setHug({ phase: 'hugging', spot: spots.a }, HUG.seconds * 1000)
}

export function declineHug(): void {
  room?.send('hug_decline')
  setHug(NONE)
}

/** So'rovni qaytarib oladi yoki quchoqni ikkalasi uchun tugatadi. */
export function cancelHug(): void {
  if (getState().hug.phase === 'none') return
  room?.send('hug_cancel')
  setHug(NONE)
}

/** Sahna har kadrda chaqiradi; holat faqat o'zgarganda yangilanadi. */
export function updateNearness(distance: number, ready: boolean): void {
  const { near, hug } = getState()
  const next = ready && distance <= (near ? HUG.reach + 0.15 : HUG.reach)
  if (next !== near) setState({ near: next })
  if ((hug.phase === 'asking' || hug.phase === 'asked') && (!ready || distance > HUG.keep)) cancelHug()
}

function onHugMessage(event: string, payload: Record<string, unknown>, iAnswerFirst: boolean) {
  const { phase } = getState().hug
  switch (event) {
    case 'hug_request':
      if (phase === 'none') setHug({ phase: 'asked' }, HUG.answerMs)
      // Ikkalasi bir vaqtda so'radi: bittasi javob beradi, ikkinchisi shu javobni oladi.
      else if (phase === 'asking' && iAnswerFirst) acceptHug()
      break
    case 'hug_accept': {
      const spot = phase === 'asking' && canHug() ? parseSpot(payload, motion) : null
      if (spot) setHug({ phase: 'hugging', spot }, HUG.seconds * 1000)
      else room?.send('hug_cancel')
      break
    }
    case 'hug_decline':
      if (phase === 'asking') setHug(NONE)
      break
    case 'hug_cancel':
      setHug(NONE)
      break
  }
}

export function joinHouse(coupleId: string, meId: string, partnerId: string): () => void {
  let leaveTimer: ReturnType<typeof setTimeout> | undefined

  const setOnline = (online: boolean) => {
    clearTimeout(leaveTimer)
    leaveTimer = undefined
    if (getState().online === online) return
    if (!online) {
      partnerTrack.clear()
      setHug(NONE)
    }
    setState({ online })
  }

  const sendMove = (target: Room | null) => {
    const { latest } = playerSnapshots
    if (latest) target?.send('move', { ...latest, t: Date.now(), from: meId })
  }

  const opened = openRoom({
    topic: `couple:${coupleId}`,
    userId: meId,
    onLink: (linked) => {
      setState({ linked })
      if (!linked) return
      // Uzilgan paytdagi signallar yo'qolgan bo'lishi mumkin.
      void loadGarden()
      void loadLetters()
    },
    onPresence: (ids) => {
      if (ids.has(partnerId)) setOnline(true)
      else if (getState().online) leaveTimer ??= setTimeout(() => setOnline(false), LEAVE_GRACE_MS)
    },
    onJoin: (id) => {
      if (id === partnerId) sendMove(opened)
    },
    onMessage: (event, payload) => {
      if (event === 'couple_ended') return void refresh()
      if (event === 'garden_changed') return void loadGarden()
      if (event === 'letters_changed') return void loadLetters()
      // O'z akkauntimning ikkinchi oynasi ham shu kanalda bo'lishi mumkin.
      if (payload['from'] !== partnerId) return
      if (event === 'move') {
        const sample = parseSample(payload)
        if (sample) partnerTrack.push(sample, Date.now())
      } else onHugMessage(event, payload, meId < partnerId)
    },
  })
  room = {
    send: (event, payload) => opened.send(event, { ...payload, from: meId }),
    close: opened.close,
  }
  const unsubscribe = playerSnapshots.subscribe(() => sendMove(opened))

  return () => {
    unsubscribe()
    clearTimeout(leaveTimer)
    clearTimeout(hugTimer)
    opened.close()
    room = null
    partnerTrack.clear()
    partnerPose.visible = partnerPose.solid = false
    partnerPose.sitter = null
    setState(EMPTY)
  }
}
