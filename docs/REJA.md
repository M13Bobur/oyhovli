# Reja: juftliklar uchun sokin 3D o'yin

Tasdiqlangan: 2026-12-29. Joriy holat `CLAUDE.md` da.

## 1. Versiyalar

2026-12-29 da npm'dan olindi. `npm install --package-lock-only --strict-peer-deps` xatosiz o'tdi, ya'ni peer talablar mos. Haqiqiy build 1-bosqichda tekshiriladi.

| Paket | Versiya |
|---|---|
| react, react-dom | 19.3.1 |
| three, @types/three | 0.188.0 |
| @react-three/fiber | 9.8.2 (React 19.0–19.3 talab qiladi) |
| @react-three/drei | 10.7.9 |
| zustand | 5.1.1 |
| @supabase/supabase-js | 2.121.0 (Node 22+) |
| vite | 8.4.6 |
| @vitejs/plugin-react | 6.4.0 |
| vite-plugin-pwa | 2.0.0 |
| typescript | 7.1.2 |
| vitest (faqat ishlab chiqishda) | 5.1.2 |
| @electric-sql/pglite (faqat testda) | 0.6.4 |

- Versiyalar `package.json` da aniq qotiriladi. React 19.4 ga R3F qo'llamaguncha o'tilmaydi.
- `npm audit`: 4 ta o'rtacha ogohlantirish, hammasi vite-plugin-pwa → workbox-build → glob/minimatch zanjirida. Bu faqat build vositasi, brauzerga tushmaydi. 5-bosqichda qayta tekshirildi: o'zgarmagan, `npm audit --omit=dev` 0 ta.
- drei'dan `StatsGl` import qilinmaydi: u three'ning ikkinchi nusxasini (0.170) olib keladi.

## 2. Papkalar

```
oyin/
  CLAUDE.md                 qarorlar va holat
  .env.example              VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY
  docs/
    REJA.md
    SUPABASE.md             siz bajaradigan qadamlar (2-bosqich)
    JOYLASH.md              joylash yo'riqnomasi (5-bosqich)
  supabase/
    migrations/             SQL fayllar, SQL Editor'da tartib bilan ishga tushiriladi
    tests/                  RLS tekshiruv skriptlari
  public/                   ikonkalar, keyinroq models/*.glb
  src/
    main.tsx, App.tsx
    texts/uz.ts             barcha interfeys matnlari
    config/game.ts          tezlik, masofa, chastota kabi sozlamalar
    characters/
      registry.ts           personajlar ro'yxati (yagona joy)
      types.ts              CharacterDef, AnimationName
      CharacterView.tsx     registry bo'yicha modelni chizadi
      models/               Bunny.tsx, Fox.tsx (low-poly)
    world/
      layout.ts             devor, mebel, eshik, gul joylari (ma'lumot)
      House.tsx, Interior.tsx, Yard.tsx, Scenery.tsx, Sky.tsx
    game/                   React'siz sof mantiq, test qilinadi
      movement.ts           tezlanish, sakrash
      collision.ts          to'siqlar va kamera yo'li
      orbit.ts              kamera
      gait.ts, seat.ts      qadam uzunligi, o'tirish
      snapshot.ts           sherikka yuboriladigan holat, 5 Hz
      interpolation.ts      sherik harakati (3-bosqich)
      growth.ts, hug.ts     gul bosqichi, quchoqlash (3-4-bosqich)
    input/                  joystik, klaviatura va sichqoncha uchun umumiy kirish
    scene/                  GameCanvas, CameraRig, LocalPlayer, PartnerPlayer (3-bosqich)
    screens/                kirish, profil, juftlashish, o'yin
    net/                    config, supabase, api, invite; channel, serverTime (3-4-bosqich)
    stores/                 session, player, partner, garden, letters
    ui/                     tugmalar, joystik, akkaunt oynasi, keyin xatlar
```

## 3. Asosiy yechimlar

**Personajlar.** Registry yozuvi: `id`, nom kaliti, model komponenti (keyin GLB manzili), balandlik, animatsiyalar xaritasi. O'yin mantig'i faqat `idle, walk, run, jump, sit, hug, wave` nomlarini biladi. Baza `character_id` ning faqat formatini tekshiradi, shuning uchun yangi personajga migratsiya kerak emas. Noma'lum id kelsa, standart personaj chiziladi.

**Harakat.** Joystik kamera yo'nalishiga nisbatan boshqaradi: yurish, yugurish, sakrash. Tezlanish, sekinlashish va gravitatsiya bor. Personaj oddiy to'siqlar bo'ylab sirg'anadi, fizika dvigateli yo'q.

**Kamera.** Uchinchi shaxs, yelkadan biroz yuqorida. 360° aylanadi, zoom qilinadi, devor va mebelga kirmaydi, xonada yaqinlashadi.

**Uy.** To'liq devorlar, eshik, derazalar, shift va tom. Hovli uyni o'rab turadi, atrofida uzoq manzara va osmon.

**Unumdorlik.** DPR 1–2.5, telefon kuchiga moslashadi. Soya o'rniga yerdagi yumshoq dog'. O't, panjara, gullar instancing bilan. Har kadrdagi pozitsiya React state'ga emas, ref'ga yoziladi. Maqsad: birinchi yuklanish 2 MB dan kam (talab 10 MB).

## 4. Baza sxemasi

Barcha jadvallarda RLS yoqiladi. `anon` hech narsa ko'rmaydi.

### profiles
| Ustun | Turi | Izoh |
|---|---|---|
| id | uuid PK | auth.users ga bog'liq, cascade |
| display_name | text | 1–24 belgi |
| character_id | text | `^[a-z0-9_]{1,32}$` |
| created_at | timestamptz | |

### couples
| Ustun | Turi | Izoh |
|---|---|---|
| id | uuid PK | |
| started_on | date | kunlar hisobi shundan |
| created_at | timestamptz | |

### couple_members
| Ustun | Turi | Izoh |
|---|---|---|
| couple_id | uuid | couples, cascade |
| slot | smallint | faqat 1 yoki 2 |
| user_id | uuid UNIQUE | profiles, cascade |

PK `(couple_id, slot)`. Slot 1 yoki 2 bo'lgani uchun uchinchi odam baza darajasida sig'maydi, `user_id` UNIQUE bo'lgani uchun bir kishi ikki juftlikda bo'lolmaydi.

### invites
| Ustun | Turi | Izoh |
|---|---|---|
| id | uuid PK | |
| inviter_id | uuid | profiles, cascade |
| code_hash | bytea UNIQUE | kodning o'zi saqlanmaydi |
| expires_at | timestamptz | 24 soat |
| used_at | timestamptz null | |
| created_at | timestamptz | |

### invite_attempts
`user_id`, `attempted_at`. Kodni taxmin qilishga qarshi: soatiga 10 urinish. Mijozga ko'rinmaydi.

### flowers
| Ustun | Turi | Izoh |
|---|---|---|
| id | uuid PK | |
| couple_id | uuid | couples, cascade |
| plot_index | smallint | 0–11, `(couple_id, plot_index)` UNIQUE |
| species | text | formati tekshiriladi |
| planted_by | uuid null | akkaunt o'chsa null |
| planted_at | timestamptz | |
| grown_seconds | integer | oxirgi sug'orishgacha yig'ilgan o'sish |
| watered_at | timestamptz | |
| wet_until | timestamptz | watered_at + 24 soat |

O'sish = `grown_seconds + (min(hozir, wet_until) − watered_at)`. Nam paytda o'sadi, qurisa to'xtab turadi, lekin so'lmaydi. Hech qanday cron kerak emas, oflaynda ham hisob to'g'ri chiqadi. Bosqichlar: urug' 0, nihol 6 soat, g'uncha 24 soat, gul 48 soat. Ekish birinchi sug'orish hisoblanadi. Mijoz server vaqti bilan farqni o'lchab, ko'rinishni o'zi hisoblaydi.

### letters
| Ustun | Turi | Izoh |
|---|---|---|
| id | uuid PK | |
| couple_id | uuid | couples, cascade |
| author_id | uuid | |
| body | text | 1–1000 belgi |
| created_at | timestamptz | |
| read_at | timestamptz null | |

### Ruxsatlar
| Jadval | O'qish | Yozish |
|---|---|---|
| profiles | o'zi va sherigi | faqat o'zi yaratadi |
| couples, couple_members | shu juftlik | faqat server funksiyasi |
| invites | hech kim | faqat server funksiyasi |
| invite_attempts | hech kim | faqat server funksiyasi |
| flowers, letters | shu juftlik | faqat server funksiyasi |

### Server funksiyalari
| Funksiya | Vazifasi |
|---|---|
| `create_invite()` | Eski kodni bekor qiladi, yangi 8 belgili kodni bir marta qaytaradi |
| `accept_invite(code)` | Kod qatorini qulflaydi; muddat, ishlatilgani, o'z kodi va ikkalasining bo'shligini tekshiradi; juftlikni yaratadi. Hammasi bitta tranzaksiyada. Xato holatda exception emas, status qaytaradi, aks holda urinishlar hisobi ham bekor bo'lib qoladi |
| `leave_couple()` | Juftlikni yakunlaydi |
| `delete_my_account()` | Juftlikni yakunlab, foydalanuvchini `auth.users` dan o'chiradi. service_role kaliti kerak bo'lmaydi |
| `plant_flower(plot, species)`, `water_flower(id)` | Server vaqti bilan |
| `send_letter(body)`, `mark_letters_read(ids)` | Muallif serverda aniqlanadi; faqat qabul qiluvchi "o'qildi" qiladi |
| `server_now()` | Vaqt farqi uchun |

Funksiyalar `security definer`, `search_path` bo'sh, faqat `authenticated` uchun ochiq. Taklif havolasida kod `#` dan keyin turadi, shuning uchun hosting loglariga tushmaydi.

## 5. Real vaqt

- Bitta private kanal: `couple:<couple_id>`. `realtime.messages` dagi RLS faqat shu juftlik a'zosiga ruxsat beradi. Dashboard'da "Allow public access" o'chiriladi.
- **Broadcast (mijozdan):** `move`, `stop`, `hug_request`, `hug_accept`, `hug_decline`, `hug_cancel`.
- **Broadcast (bazadan):** `garden_changed`, `letters_changed`, `couple_ended`. Faqat signal yuboriladi, xat matni emas, chunki Supabase bu xabarlarni 72 soat saqlaydi.
- **Presence:** faqat onlayn/oflayn.
- **Silliqlik:** sherik taxminan 280 ms kechikish bilan ikki nuqta orasida interpolatsiya qilinadi. Katta uzilishda joyiga ko'chiriladi.
- **Qayta ulanish:** kutish vaqti ortib boradi (1 s dan 15 s gacha), sahifa ko'ringanda yoki internet qaytganda darhol. Ulangach gullar, xatlar va pozitsiya yangilanadi.
- **Quchoqlash:** 1.5 m ichida so'rov, 10 soniya javob kutiladi. Rozi bo'lsa, ikkalasi yuzma-yuz turib `hug` o'ynaydi.
- Ruxsat ulanish davomida keshlanadi: juftlikdan chiqqan odam tokeni tugaguncha eski kanalda qolishi mumkin. Eski kanalga endi hech narsa yuborilmaydi va yangi juftlik yangi id oladi, shuning uchun ma'lumot sizmaydi.

## 6. Supabase bepul tarif cheklovlari

- **Sekundiga 100 xabar, butun loyiha uchun.** Bitta yuborish 2 xabar (yuboruvchi + sherik). 10 Hz da ikkalasi yurgan juftlik sekundiga 40 xabar sarflaydi, ya'ni bir vaqtda 2 juftlik sig'adi. Shuning uchun standart 5 Hz (5 juftlik), 10 Hz yuqori chegara bo'lib qoladi.
- **Oyiga 2 million xabar.** 5 Hz da jami taxminan 55 soat sof yurish.
- **Bir vaqtda 200 ulanish.**
- **Email.** O'rnatilgan pochta faqat loyiha jamoasi manzillariga, soatiga 2 ta xat yuboradi. Oddiy foydalanuvchiga tasdiqlash xati bormaydi.
- **7 kun faollik kam bo'lsa, loyiha to'xtatiladi.** Dashboard'dan qayta yoqiladi.

## 7. Bosqichlar va tayyorlik mezoni

| Bosqich | Tayyor bo'ldi deganda |
|---|---|
| 1 | Telefonda joystik bilan yuriladi, yuguriladi, sakraladi; kamera devorga kirmaydi; 7 animatsiya ko'rinadi |
| 2 | Ikki akkaunt kod yoki havola orqali juftlashadi, uchinchisi kira olmaydi, RLS testlari o'tadi, chiqish va o'chirish ishlaydi |
| 3 | Ikki telefonda harakat silliq, onlayn holati to'g'ri, internet uzilib qaytsa ulanadi, quchoqlash ishlaydi |
| 4 | Gul oflaynda ham o'sadi, xat sherikka yetadi, kunlar to'g'ri sanaladi |
| 5 | Telefonga o'rnatiladi, 30+ FPS, hajm talab ichida, joylash yo'riqnomasi tayyor |

Har bosqich oxirida typecheck, test va build bajariladi.

## 8. Hal qilingan savollar

1. Nom: Oyhovli.
2. Kunlar juftlashgan kundan sanaladi.
3. Biri chiqsa, umumiy gul va xatlar ikkalasi uchun o'chadi.
4. Kirish Google va Apple bilan (`docs/KIRISH.md`). Email tasdiqlash 1-versiyada o'chiq, parolni email orqali tiklash yo'q.

## 9. Men qabul qilgan standartlar

- Kun Toshkent vaqti bo'yicha almashadi, juftlashgan kun 1-kun.
- Personajni har kim erkin tanlaydi, ikkalasi bir xil tanlashi ham mumkin.
- Juftlashmaguncha faqat taklif ekrani ko'rinadi.
- 12 ta ekish joyi, gul yoki sabzavot. Pishgan sabzavot yig'iladi va joyi bo'shaydi (`harvest_flower`). Gullar bezak bo'lib qoladi, ularni olib tashlash yo'q.
