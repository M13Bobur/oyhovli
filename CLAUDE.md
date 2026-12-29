# Oyhovli: juftliklar uchun sokin 3D o'yin

Foydalanuvchi bilan o'zbek tilida (lotin) gaplash. To'liq reja va baza sxemasi: `docs/REJA.md`.

## Holat

- 0-bosqich: tasdiqlandi (2026-12-29).
- 1-bosqich qayta ishlanmoqda: uchinchi shaxs kamerasi va joystik (2-bosqich boshlanmaydi).
  - A qadam (kamera, joystik, to'qnashuv): tayyor, foydalanuvchi telefonda sinashi va tasdig'i kutilmoqda.
  - B qadam (tasdiqdan keyin): run/jump animatsiyalari, sakrash va harakat tugmalari, yangi sahna, to'liq ekran, 5 Hz snapshot, hujjatlardagi eski kamera/boshqaruv qarorlarini almashtirish.
- Quyidagi "Yo'l topish" va `mover` qarorlari eskirgan, B qadamda almashtiriladi.

## Buyruqlar

`npm run dev`, `npm run telefon` (build qilib, Wi-Fi orqali 5180-portda ochadi), `npm run typecheck`, `npm test`, `npm run build`.

## Ish qoidalari

- Bosqichma-bosqich ishla. Har bosqich oxirida typecheck, test va build, xatolarni tuzat. Keyin nima tayyorligi va telefonda qanday tekshirishni qisqa yoz va "davom et" ni kut.
- Ro'yxatda yo'q funksiyani so'ramasdan qo'shma.
- Supabase'da foydalanuvchi bajaradigan ishlarni oddiy qadamlar bilan tushuntir.
- Qaror va holatni shu faylda yangila.

## Qat'iy talablar

- TypeScript strict. Interfeys matnlari faqat `src/texts/uz.ts` da.
- Personajlar faqat `src/characters/registry.ts` da. Animatsiyalar: idle, walk, sit, hug, wave. Dizayn original.
- Pozitsiya faqat Broadcast orqali, ko'pi bilan 10 Hz, faqat harakatda, bazaga yozilmaydi.
- Barcha jadvallarda RLS, kanallar private. service_role / secret kalit frontendga tushmaydi.
- Fizika dvigateli va real vaqtli og'ir soyalar yo'q. DPR cheklangan, takroriy obyektlar instancing bilan.
- 30+ FPS (o'rtacha Android), birinchi yuklanish < 10 MB. Tugmalar ≥ 44px, safe-area, vertikal ekran.

## Qarorlar

- Nom: Oyhovli. Kunlar juftlashgan kundan (1-kun) Toshkent vaqti bo'yicha sanaladi.
- Biri juftlikdan chiqsa, umumiy ma'lumot tasdiqdan keyin ikkalasi uchun o'chadi.
- 1-versiyada email tasdiqlash o'chiq, parolni email orqali tiklash yo'q.
- Versiyalar aniq qotiriladi (`docs/REJA.md`, 1-bo'lim). React 19.4 ga R3F qo'llamaguncha o'tilmaydi.
- Yo'l topish: to'r ustida A*, ko'rish chizig'i aniq hisoblanadi, fizikasiz. To'siqlar `src/world/layout.ts` da.
- Uy va hovli bitta birlashtirilgan geometriya (`mergeParts`), takroriy narsalar `Instances`. Soya: yerdagi yumshoq dog'.
- Kadrda o'zgaradigan pozitsiya `mover` obyektida (`src/stores/player.ts`), React state'da emas.
- `TestPanel` vaqtinchalik: personaj tanlash 2-bosqichda ro'yxatdan o'tishga ko'chadi, panel olib tashlanadi.
- Juftlik `accept_invite` ichida yaratiladi; 2 kishi chegarasi baza cheklovi bilan ta'minlanadi.
- Gul o'sishi vaqt belgilaridan hisoblanadi, cron yo'q.
- Pozitsiya standart 5 Hz: bepul tarifda butun loyihaga sekundiga 100 xabar.
