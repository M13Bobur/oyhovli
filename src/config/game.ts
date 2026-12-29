/** Tasvir tiniqligi: 2 dan boshlanadi, telefon ulgursa oshadi, ulgurmasa pasayadi (src/game/quality.ts). */
export const QUALITY = {
  steps: [1, 1.5, 2],
  startDpr: 2,
  maxDpr: 2.25,
  /** Bitta o'lchov oynasi; boshidagi `warmup` tasi hisobga olinmaydi. */
  windowMs: 2000,
  warmup: 2,
  slowFps: 40,
  fastFps: 55,
  /** Tiniqlik aybdor bo'lmasa, shundan past tezlikkina sekin hisoblanadi. */
  steadyFps: 26,
  /** Pasaytirish foydali deb topilishi uchun tezlik shuncha marta oshishi kerak. */
  gain: 1.15,
} as const

/** Kadr chastotasi (src/game/pace.ts). Qizishni kamaytiradi: jim turganda ish ikki baravar oz. */
export const PACE = {
  activeFps: 60,
  calmFps: 30,
  /** Harakat tugagach shuncha vaqt to'liq tezlikda qoladi. */
  tailMs: 500,
  /** Sekundiga shundan oz siljish (metr yoki radian) harakat emas. */
  stillSpeed: 0.05,
} as const

/** Model birligidan metrga: personaj bo'yi. */
export const CHARACTER_SCALE = 1.15

/** Sherikka holat yuborish chastotasi, sekundiga. */
export const SYNC = {
  rate: 5,
  /** Sherik shuncha kechikish bilan chiziladi, notekis kelgan xabarlar shu vaqtda tekislanadi. */
  delayMs: 280,
  /** Bundan uzoqqa siljish sirg'anib emas, darhol ko'chadi. */
  snapDistance: 4,
} as const

export const HUG = {
  /** So'rash mumkin bo'lgan masofa va so'rov bekor bo'ladigan masofa. */
  reach: 1.5,
  keep: 2.2,
  /** Quchoqlaganda oradagi masofa. */
  gap: 0.66,
  answerMs: 10_000,
  seconds: 5,
} as const

/** Ikki personaj bir-birining ichidan o'tmaydi. */
export const BODY = {
  /** Markazlar orasidagi eng kichik masofa; quchoqdagi masofa bilan bir xil. */
  gap: HUG.gap,
  /** Tik turgan odam shu masofada sekin yo'l beradi: eshikda turib qolsa, sherigi qamalib qolmaydi. */
  yieldGap: 0.74,
  yieldSpeed: 0.9,
  /** Tarmoq kechikishi tufayli ustma-ust tushib qolsa, ajralish tezligi. */
  separateSpeed: 4.5,
} as const

export const MOVE = {
  walkSpeed: 1.6,
  runSpeed: 3.8,
  /** Joystik shu ulushgacha surilsa yurish, undan ko'p bo'lsa yugurishga o'tadi. */
  walkPush: 0.7,
  /** Tezlikka intilish tezkorligi, 1/s. */
  acceleration: 9,
  deceleration: 13,
  turnSharpness: 11,
  gravity: 18,
  /** Taxminan 0.69 m balandlik. */
  jumpSpeed: 5,
  /** Havoda yo'nalishni o'zgartirish sustroq. */
  airControl: 0.3,
  radius: 0.3,
  /** Boshgacha balandlik: yuqori qavatdagi narsa shundan pastda bo'lsa to'sadi. */
  height: 1.4,
  /** Bitta hisob qadami, soniya. Radiusdan ancha kichik siljish beradi. */
  maxStep: 1 / 60,
} as const

export const CAMERA = {
  /** Qarash nuqtasining yerdan balandligi: yelkadan biroz yuqori. */
  focusHeight: 1.2,
  /** Yotganda qarash nuqtasi shuncha pasayadi. */
  lyingDrop: 0.5,
  lyingPitch: 0.4,
  lyingTurn: 9,
  startPitch: 0.07,
  minPitch: -0.2,
  maxPitch: 1.15,
  startDistance: 4,
  minDistance: 1.7,
  maxDistance: 7.5,
  indoorScale: 0.72,
  /** Kamera atrofidagi bo'sh joy; yaqin kesish tekisligidan katta bo'lishi shart. */
  radius: 0.2,
  minHeight: 0.25,
  followSharpness: 14,
  easeOutSharpness: 3.5,
  /** 1 piksel sudrashga radian, sezgirlik 1 bo'lganda. */
  radiansPerPixel: 0.0052,
  /** Yugurganda orqaga qaytish tezligi va qo'l olingandan keyingi kutish. */
  driftRate: 0.7,
  driftDelay: 0.8,
  driftMinSpeed: 2.2,
  /** Shu masofadan yaqinda personaj xiralasha boshlaydi va butunlay yo'qoladi. */
  fadeStart: 1.25,
  fadeEnd: 0.65,
  fovLandscape: 60,
  fovPortrait: 66,
} as const

export const JOYSTICK = { radiusPx: 56, deadZone: 0.1 } as const
