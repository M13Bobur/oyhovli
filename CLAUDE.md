# Oyhovli: juftliklar uchun sokin 3D o'yin

Foydalanuvchi bilan o'zbek tilida (lotin) gaplash. To'liq reja va baza sxemasi: `docs/REJA.md`.

## Holat

- 0-bosqich: tasdiqlandi (2026-12-29).
- 1-bosqich: qayta ishlandi (uchinchi shaxs kamerasi, joystik, yangi sahna). foydalanuvchi 2-bosqichga o'tishni tasdiqladi (2026-12-29).
- 2-bosqich: tayyor, haqiqiy Supabase'da ro'yxatdan o'tish va juftlashish ishladi (2026-12-29).
- 3-bosqich: tayyor, haqiqiy Supabase'da sherik ko'rinishi tasdiqlandi (2026-12-29). Quchoqlash va qayta ulanish bo'yicha foydalanuvchi hali xabar bermagan.
- 4-bosqich: kod tayyor, sinov serverida ikki oynada tekshirildi (2026-12-29). `0003_gul_va_xat.sql` haqiqiy Supabase'da ishga tushirilgan.
- 5-bosqich: kod tayyor (2026-12-29). Edge'da o'rnatish talablari va oflayn ochilish tekshirildi. Qolgani: foydalanuvchi joylashi (`docs/JOYLASH.md`), haqiqiy telefonda o'rnatish.
- Rejadagi bosqichlar tugadi. Yangi funksiya faqat foydalanuvchi so'rasa. Joylash keyinga surilgan.
- Uy ichi, ikkinchi qavat, sabzavotlar va rasmli tanlash qo'shildi (2026-12-29), sinov serverida ikki oynada tekshirildi. Telefonda tekshirilishi kerak.
- Hosilni yig'ish qo'shildi (2026-12-29). `0004_hosil.sql` haqiqiy Supabase'da ishga tushirilgan (2026-12-29), yig'ishning o'zi u yerda hali sinalmagan.
- Hovli va uy foydalanuvchi bergan ikki rasm bo'yicha qayta ishlandi (2026-12-29): joylashuv shu rasmlardagidek saqlanadi. Foydalanuvchi telefonida silliq ishladi (2026-12-29, aniq FPS raqami aytilmagan).
- Google va Apple bilan kirish kodi tayyor (2026-12-29), sinov serverida tekshirildi. Google haqiqiy Supabase'da yoqilgan (2026-12-29), telefonda kirish hali tasdiqlanmagan. Apple yoqilmagan (pullik).

## Buyruqlar

`npm run dev` (kompyuter va Wi-Fi, 5190-port), `npm run telefon` (build qilib, Wi-Fi orqali 5180-portda ochadi), `npm run typecheck`, `npm test`, `npm run build`.

## Ish qoidalari

- Bosqichma-bosqich ishla. Har bosqich oxirida typecheck, test va build, xatolarni tuzat. Keyin nima tayyorligi va telefonda qanday tekshirishni qisqa yoz va "davom et" ni kut.
- Ro'yxatda yo'q funksiyani so'ramasdan qo'shma.
- Supabase'da foydalanuvchi bajaradigan ishlarni oddiy qadamlar bilan tushuntir.
- Qaror va holatni shu faylda yangila.

## Qat'iy talablar

- TypeScript strict. Interfeys matnlari faqat `src/texts/uz.ts` da.
- Personajlar faqat `src/characters/registry.ts` da. Animatsiyalar: idle, walk, run, jump, sit, lie, hug, wave. Dizayn original.
- Pozitsiya faqat Broadcast orqali, ko'pi bilan 10 Hz, faqat harakatda, bazaga yozilmaydi.
- Barcha jadvallarda RLS, kanallar private. service_role / secret kalit frontendga tushmaydi.
- Fizika dvigateli va real vaqtli og'ir soyalar yo'q. DPR cheklangan, takroriy obyektlar instancing bilan.
- 30+ FPS (o'rtacha Android), birinchi yuklanish < 10 MB. Tugmalar ≥ 44px, safe-area, gorizontal ekran asosiy, vertikal ham ishlaydi.

## Qarorlar

- Nom: Oyhovli. Kunlar juftlashgan kundan (1-kun) Toshkent vaqti bo'yicha sanaladi.
- Biri juftlikdan chiqsa, umumiy ma'lumot tasdiqdan keyin ikkalasi uchun o'chadi.
- Kirish: Google va Apple (`src/net/oauth.ts`, PKCE). Tugma faqat Supabase'da yoqilgan usulga chiqadi (`/auth/v1/settings`). Bittasi yoqilsa, email faqat eski akkauntlarga kirish uchun qoladi. Emaili bir xil bo'lsa, Supabase eski akkauntning o'zini ochadi. Sozlash: `docs/KIRISH.md`.
- Email tasdiqlash o'chiq, parolni email orqali tiklash yo'q. Hamma Google'ga o'tgach Supabase'da Email usuli o'chiriladi.
- Versiyalar aniq qotiriladi (`docs/REJA.md`, 1-bo'lim). React 19.4 ga R3F qo'llamaguncha o'tilmaydi.
- Boshqaruv: chapda suzuvchi joystik (10% o'lik zona, oz surilsa yurish, ko'p surilsa yugurish), o'ng yarmida kamera, pastda o'ngda sakrash va harakat tugmasi. Kompyuterda WASD, Shift, Space, E, sichqonchani bosib sudrash, g'ildirak. Bosib yurish va yo'l topish yo'q.
- Kirish `src/input/input.ts` da jamlanadi; blur, pagehide va pointercancel hammasini nolga qaytaradi.
- Kamera (`src/game/orbit.ts`): personaj orqasida, to'siqda darhol yaqinlashadi, xonada qisqaroq, yugurganda sekin orqaga o'tadi, juda yaqinda personaj xiralashadi.
- To'qnashuv (`src/game/collision.ts`): doira va to'g'ri to'rtburchaklar, sirg'anish bilan. To'siq ustiga chiqib bo'lmaydi, `base` va `over` uning qaysi balandlikda to'sishini bildiradi. Kamera uchun alohida `CAMERA_BLOCKERS` (tom, shift, daraxt shoxlari). Yangi narsa qo'shilsa, `src/world/layout.ts` ga yoziladi va testlar kamera ichiga kirmasligini tekshiradi.
- Uy ikki qavatli: ikkinchi qavat poli `UPPER` (3.1 m), oyoq ostidagi pol `floorAt(x, z, y)`, zina fizikada silliq qiyalik. Joylashuv `LOFT`, `STAIRS`, `LOFT_FURNITURE`, `LOFT_WALLS` da (`src/world/layout.ts`). O'rindiqda `floor` bor; to'qnashuv, quchoqlash va o'tirish faqat bir qavatda ishlaydi. Yangi mebel qo'shilsa, testlar ikkala qavatda ham yo'l ochiqligini tekshiradi.
- Ustma-ust qo'yilgan bloklarning yuzasi bir tekislikda bo'lmasin (lippillaydi): kamida 2 sm farq qoldiriladi.
- Uy ichi uslubi: iliq yog'och devor (`indoorWoodMaterial`), to'q to'sinlar, moviy-yashil, qizil va xantal rang matolar.
- Karavotda (2-qavat) "O'tirish" bosilsa yotadi (`Seat.lying`), ikkalasi yonma-yon sig'adi; birinchi qavatdagi divanda faqat o'tiradi. Foydalanuvchi karavotni ham "divan" deydi.
- Sherik ham to'siq (`keepApart`, `BODY` sozlamasi): markazlar 0.66 m dan yaqinlashmaydi, kechikish tufayli ustma-ust tushsa ikkala telefon o'zini yumshoq chekintiradi, tik turgan odam turtilsa sekin yo'l beradi. Quchoqda va sherik o'rindiqda o'tirganda o'chadi. Band o'rindiqqa o'tirib bo'lmaydi.
- Harakat FPS'ga bog'liq emas: aniq integrallash, 1/60 s dan katta qadam bo'linadi.
- Animatsiya: model `AnimationState` (nom, tezlik, vy) oladi, idle/walk/run ni o'zi aralashtiradi. Qadam uzunligi `src/game/gait.ts` da, tovon sirpanmaydi. GLB'da ham shu shartnoma ishlatiladi.
- Tarmoq uchun holat: `playerSnapshots` (`src/game/snapshot.ts`), sekundiga ko'pi bilan 5 marta va faqat o'zgarganda.
- Sahna: qimirlamaydigan qismlar `mergeParts` bilan birlashtirilgan, takroriy narsalar `Instances`. Yorug'lik rangga singdirilgan (`Shade`), xona `bakedMaterial` bilan. Soya: yerdagi yumshoq dog'.
- Kadrda o'zgaradigan holat `motion` va `orbit` obyektlarida (`src/stores/player.ts`), React state'da emas.
- Gorizontal ekran asosiy, vertikal ham ishlaydi. To'liq ekran tugmasi iPhone'da (brauzerlari qo'llamaydi) bosh ekranga qo'shish yo'riqnomasini ochadi, ikonkadan ochilganda ko'rinmaydi.
- Ekranlar `src/stores/session.ts` dagi `stage` bo'yicha almashadi (`src/App.tsx`). Juftlashguncha faqat taklif ekrani ko'rinadi. three.js faqat profil va o'yin ekranida yuklanadi: `App`, `session`, `net` dan `characters/` yoki `scene/` import qilinmaydi.
- PWA: `vite.config.ts` da vite-plugin-pwa. Faqat o'yin fayllari keshlanadi, Supabase javoblari emas. Yangi versiya ilova yopilib ochilganda almashadi, o'yin o'rtasida yangilanmaydi. Ikonka manbasi `public/icon.svg`, PNG'lar undan chizilgan.
- Qizimasligi uchun kadr chastotasini o'yin o'zi boshqaradi (`src/scene/FrameLoop.tsx`, `src/game/pace.ts`, Canvas `frameloop="never"`): harakatda ~60 (90 Hz ekranda 45), hech narsa o'zgarmasa yoki oyna ochiq bo'lsa ~30. Yangi harakatlanadigan narsa kamera, o'yinchi yoki sherik joyini o'zgartirmasa, `watch` ga qo'shiladi.
- Chizish tartibi `src/world/order.ts` da: yaqin narsalar oldin, maysa va osmon oxirida. Personaj bo'laklari `mergePieces` bilan qismlarga birlashtirilgan (10 ta buyruq). Hovliga sochilgan narsalar `Scattered` bilan to'rt bo'lakda.
- Sahna: ikkala personaj ko'ringanda ~72 chizish buyrug'i, ~136 ming uchburchak (chegara: 80 va 180 ming). Tiniqlik `src/game/quality.ts` da: DPR 2 dan boshlanadi, 2.25 gacha oshadi, FPS 40 dan tushsa pasayadi; foydasi bo'lmasa (iPhone quvvat tejash rejimi 30 FPS) qaytariladi; oxirgi chora: o't, buta va o'rmon daraxtlarining yarmi (`lite`).
- Teksturalar (`src/world/textures.ts`) telefonda canvas'da chiziladi, rasm yuklanmaydi. Umumiy materiallar `src/world/materials.ts` da, o'simliklar `src/world/plants.ts` da.
- Quyosh soyasi: `bakeGroundShade` sahna ochilganda `castShadow` belgili narsalarni yerga bir marta chizadi, real vaqtli soya emas. Yangi katta narsaga `castShadow` qo'yiladi; ustiga soya tushadigan yer materiali `onGround` orqali. Yo'nalish `src/world/sun.ts` da.
- Qo'shni uylar uyning o'z geometriyasi, faqat nusxasi. Oyna tashqaridan to'q, ichkaridan shaffof.
- 12 ta ekish joyi uchta baland egatda (egat boshiga 4 ta, o'rtada), raqamlari o'zgarmagan: baza o'zgarishsiz. Egatlarda faqat o'yinchilar ekkan narsa turadi, tayyor ekin qo'yilmaydi.
- Joylash: Cloudflare Pages, `dist` qo'lda yuklanadi, sarlavhalar `public/_headers` da.
- FPS va joriy tiniqlik (masalan `60 FPS · 2.25x`, jim turganda 30 FPS to'g'ri) faqat manzilga `?fps` qo'shilganda ko'rinadi.
- Baza: `supabase/migrations`. Har jadvalda RLS va aniq `grant`; standart ruxsatlarga tayanilmaydi. Yozish `security definer` funksiyalar orqali, faqat profil yaratish to'g'ridan-to'g'ri. Qo'llangan migratsiya o'zgartirilmaydi, yangi fayl qo'shiladi.
- RLS testlari `supabase/tests` da haqiqiy Postgres (PGlite) ustida `npm test` bilan yuradi. Yangi jadvalga test shart.
- Jonli kanal: `src/net/room.ts` (ulanish, 1–15 s oraliqda qayta ulanish), `src/stores/partner.ts` (onlayn holat, quchoqlash). Kanal `couple:<id>`, ruxsat `realtime.messages` siyosatida. Uzilganda kanal butunlay yopilib, yangisi ochiladi.
- Sherik `src/game/interpolation.ts` orqali 280 ms kechikish bilan chiziladi. Tarmoqdan kelgan har qiymat `parseSample` / `parseSpot` bilan tekshiriladi.
- Quchoqlash: 1.5 m ichida so'rov, 10 s javob, 5 s quchoq. Joyni rozi bo'lgan tomon hisoblaydi (`hugSpots`), harakat qilinsa ikkalasida ham tugaydi.
- Juftlik tugasa baza `couple_ended` signalini yuboradi, ma'lumotsiz.
- Taklif kodini server qayta ko'rsatmaydi (faqat hash), kod yaratgan qurilmaning localStorage'ida turadi. Taklif kutilayotganda holat 5 soniyada bir tekshiriladi.
- Supabase xatolari `src/net/api.ts` da `uz.errors` kalitiga aylantiriladi, `error.code` bo'yicha.
- Juftlik `accept_invite` ichida yaratiladi; 2 kishi chegarasi baza cheklovi bilan ta'minlanadi.
- Gul o'sishi vaqt belgilaridan hisoblanadi (`src/game/growth.ts` va `water_flower`), cron yo'q. Suvi 20 soatdan kam qolsa sug'orish taklif qilinadi.
- Ekin turlari (gul va sabzavot) faqat `src/world/species.ts` da (three.js'siz ma'lumot), modellari `src/world/speciesModels.ts` da, tanlash oynasidagi rasmlar shu modellardan bir marta chiziladi (`src/world/thumbnails.ts`), joylari `PLOTS` (`src/world/layout.ts`). Ekish va sug'orish harakat tugmasida: gulzor yonida o'tirish o'rniga shu chiqadi.
- Yig'ish: faqat pishgan sabzavot (`harvest_flower`), ikkalasi ham yig'a oladi, joy darhol bo'shaydi. Yetilish vaqti (48 soat) bazada va `src/game/growth.ts` da bir xil bo'lishi shart. Gullar yig'ilmaydi, hosil sanalmaydi.
- Baza `garden_changed` va `letters_changed` signalini ma'lumotsiz yuboradi; telefon ro'yxatni qayta o'qiydi, qayta ulanganda ham.
- Xat: 1–1000 belgi, kuniga 100 tagacha. O'chirish va tahrirlash yo'q. Oynada ko'ringan xat o'qilgan hisoblanadi. Ko'rinishi suhbat kabi: yangisi pastda, yozuv maydoni pastda, yuborilgach klaviatura ochiq qoladi (`data-keep-focus`), ketmagan xat maydonga qaytadi.
- Modal oynalar `src/ui/Dialog.tsx` orqali: ochilganda maydon tanlanmaydi (klaviatura o'zi chiqmasin), klaviatura ochilsa oyna ko'rinadigan joyga sig'adi (Android'da `interactive-widget=resizes-content`, iPhone'da `visualViewport`), yopilganda va forma yuborilganda fokus olinadi, aks holda iPhone klaviatura paneli o'yin ustida qoladi.
- iPhone brauzerida to'liq ekran yo'q: o'yin "Bosh ekranga qo'shish" orqali to'liq ekranda ochiladi.
- Pozitsiya standart 5 Hz: bepul tarifda butun loyihaga sekundiga 100 xabar.
