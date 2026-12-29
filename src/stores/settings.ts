import { create } from 'zustand'

const KEY = 'oyhovli.sensitivity'
export const SENSITIVITY = { min: 0.4, max: 2.5, step: 0.1, initial: 1 } as const

function load(): number {
  try {
    const value = Number(localStorage.getItem(KEY))
    return value >= SENSITIVITY.min && value <= SENSITIVITY.max ? value : SENSITIVITY.initial
  } catch {
    return SENSITIVITY.initial
  }
}

interface SettingsState {
  sensitivity: number
  setSensitivity(value: number): void
}

export const useSettings = create<SettingsState>()((set) => ({
  sensitivity: load(),
  setSensitivity: (sensitivity) => {
    set({ sensitivity })
    try {
      localStorage.setItem(KEY, String(sensitivity))
    } catch {
      // Maxfiy rejimda saqlab bo'lmasligi mumkin, o'yin davom etadi.
    }
  },
}))
