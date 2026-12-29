# Oyhovli: juftliklar uchun sokin 3D o'yin

Foydalanuvchi bilan o'zbek tilida (lotin) gaplash. To'liq reja va baza sxemasi: `docs/REJA.md`.

## Holat

- 0-bosqich: tasdiqlandi (2026-12-29).
- 1-bosqich: qayta ishlandi (uchinchi shaxs kamerasi, joystik, yangi sahna). A va B qadam tayyor, foydalanuvchi telefonda sinashi kutilmoqda. Haqiqiy telefonda FPS hali tasdiqlanmagan.
- Keyingi: foydalanuvchi "davom et" desa, 2-bosqich (Supabase, ro'yxatdan o'tish, juftlik kodi, RLS).

## Buyruqlar

`npm run dev`, `npm run telefon` (build qilib, Wi-Fi orqali 5180-portda ochadi), `npm run typecheck`, `npm test`, `npm run build`.

## Ish qoidalari

- Bosqichma-bosqich ishla. Har bosqich oxirida typecheck, test va build, xatolarni tuzat. Keyin nima tayyorligi va telefonda qanday tekshirishni qisqa yoz va "davom et" ni kut.
- Ro'yxatda yo'q funksiyani so'ramasdan qo'shma.
- Supabase'da foydalanuvchi bajaradigan ishlarni oddiy qadamlar bilan tushuntir.
- Qaror va holatni shu faylda yangila.

## Qat'iy talablar

- TypeScript strict. Interfeys matnlari faqat `src/texts/uz.ts` da.
- Personajlar faqat `src/characters/registry.ts` da. Animatsiyalar: idle, walk, run, jump, sit, hug, wave. Dizayn original.
- Pozitsiya faqat Broadcast orqali, ko'pi bilan 10 Hz, faqat harakatda, bazaga yozilmaydi.
- Barcha jadvallarda RLS, kanallar private. service_role / secret kalit frontendga tushmaydi.
- Fizika dvigateli va real vaqtli og'ir soyalar yo'q. DPR cheklangan, takroriy obyektlar instancing bilan.
- 30+ FPS (o'rtacha Android), birinchi yuklanish < 10 MB. Tugmalar ≥ 44px, safe-area, gorizontal ekran asosiy, vertikal ham ishlaydi.

## Qarorlar

- Nom: Oyhovli. Kunlar juftlashgan kundan (1-kun) Toshkent vaqti bo'yicha sanaladi.
- Biri juftlikdan chiqsa, umumiy ma'lumot tasdiqdan keyin ikkalasi uchun o'chadi.
- 1-versiyada email tasdiqlash o'chiq, parolni email orqali tiklash yo'q.
- Versiyalar aniq qotiriladi (`docs/REJA.md`, 1-bo'lim). React 19.4 ga R3F qo'llamaguncha o'tilmaydi.
- Boshqaruv: chapda suzuvchi joystik (10% o'lik zona, oz surilsa yurish, ko'p surilsa yugurish), o'ng yarmida kamera, pastda o'ngda sakrash va harakat tugmasi. Kompyuterda WASD, Shift, Space, E, sichqonchani bosib sudrash, g'ildirak. Bosib yurish va yo'l topish yo'q.
- Kirish `src/input/input.ts` da jamlanadi; blur, pagehide va pointercancel hammasini nolga qaytaradi.
- Kamera (`src/game/orbit.ts`): personaj orqasida, to'siqda darhol yaqinlashadi, xonada qisqaroq, yugurganda sekin orqaga o'tadi, juda yaqinda personaj xiralashadi.
- To'qnashuv (`src/game/collision.ts`): doira va to'g'ri to'rtburchaklar, sirg'anish bilan. To'siqlar istalgan balandlikda to'sadi, ustiga chiqib bo'lmaydi. Kamera uchun alohida `CAMERA_BLOCKERS` (tom, shift, daraxt shoxlari). Yangi narsa qo'shilsa, `src/world/layout.ts` ga yoziladi va testlar kamera ichiga kirmasligini tekshiradi.
- Harakat FPS'ga bog'liq emas: aniq integrallash, 1/60 s dan katta qadam bo'linadi.
- Animatsiya: model `AnimationState` (nom, tezlik, vy) oladi, idle/walk/run ni o'zi aralashtiradi. Qadam uzunligi `src/game/gait.ts` da, tovon sirpanmaydi. GLB'da ham shu shartnoma ishlatiladi.
- Tarmoq uchun holat: `playerSnapshots` (`src/game/snapshot.ts`), sekundiga ko'pi bilan 5 marta va faqat o'zgarganda.
- Sahna: qimirlamaydigan qismlar `mergeParts` bilan birlashtirilgan, takroriy narsalar `Instances`. Yorug'lik rangga singdirilgan (`Shade`), xona `bakedMaterial` bilan. Soya: yerdagi yumshoq dog'.
- Kadrda o'zgaradigan holat `motion` va `orbit` obyektlarida (`src/stores/player.ts`), React state'da emas.
- Gorizontal ekran asosiy, vertikal ham ishlaydi. To'liq ekran tugmasi brauzer qo'llamasa ko'rinmaydi.
- `TestPanel` vaqtinchalik: personaj tanlash 2-bosqichda ro'yxatdan o'tishga ko'chadi, panel olib tashlanadi.
- Juftlik `accept_invite` ichida yaratiladi; 2 kishi chegarasi baza cheklovi bilan ta'minlanadi.
- Gul o'sishi vaqt belgilaridan hisoblanadi, cron yo'q.
- Pozitsiya standart 5 Hz: bepul tarifda butun loyihaga sekundiga 100 xabar.
