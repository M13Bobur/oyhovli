# Internetga joylash va telefonga o'rnatish

Joylangach o'yin `https://` manzilda ochiladi, bitta Wi-Fi ham, kompyuteringiz yoniq turishi ham kerak bo'lmaydi. Telefonga ilova qilib o'rnatish ham faqat `https://` da ishlaydi: Wi-Fi manzilida (`http://192.168...`) o'rnatib bo'lmaydi.

Yo'riqnoma Cloudflare Pages uchun: bepul tarifi bor, dastur o'rnatish shart emas.

## 1. Tayyorlash

1. Supabase'da uchala SQL fayl ishga tushirilgan bo'lsin ([SUPABASE.md](SUPABASE.md), 2-qadam).
2. Loyiha papkasida:

   ```powershell
   npm run build
   ```

   `dist` papkasi yangilanadi. Supabase manzili va publishable kalit `.env` dan shu paytda uning ichiga yoziladi. Publishable kalit ochiq bo'lishi normal: ma'lumotni bazadagi qoidalar himoya qiladi.

## 2. Joylash

1. <https://dash.cloudflare.com/sign-up> da akkaunt oching.
2. **Workers & Pages** bo'limini oching.
3. **Create application** > **Get started** > **Drag and drop your files** ni tanlang.
4. Loyiha nomini kiriting, masalan `oyhovli`. Nom band bo'lsa, manzilga bir nechta belgi qo'shiladi.
5. **`dist` papkasining o'zini** tashlang (butun loyihani emas: unda `.env` bor) va joylashni tasdiqlang.
6. Manzil `https://<nom>.pages.dev` ko'rinishida bo'ladi. Uni telefonda oching.

Tugma nomlari vaqt o'tib o'zgarishi mumkin. Rasmiy hujjat: <https://developers.cloudflare.com/pages/get-started/direct-upload/>

Yangi manzilda qayta kirish kerak: brauzer kirishni har manzil uchun alohida eslab qoladi. Akkaunt, juftlik, gullar va xatlar joyida qoladi.

## 3. Telefonga o'rnatish

- **Android (Chrome):** manzilni oching, ⋮ menyudan **Ilovani o'rnatish** yoki **Bosh ekranga qo'shish** ni tanlang.
- **iPhone (Safari):** **Ulashish** tugmasi, keyin **Bosh ekranga qo'shish**. Ochilgan ilovada yana bir marta kirish so'ralishi mumkin.

Taklif havolasi ilovada emas, brauzerda ochilishi mumkin. Shunda brauzerda qo'shiling yoki kodni ilovada qo'lda kiriting.

## 4. Yangi versiyani chiqarish

1. `npm run build`.
2. Cloudflare'da loyihani oching, yangi deployment yarating va `dist` papkasini qayta tashlang.
3. Telefonda ilovani butunlay yoping va oching. Birinchi ochilishda yangi versiya orqa fonda yuklanadi, keyingi ochilishda ishlaydi. O'yin o'rtasida sahifa o'zi yangilanmaydi.

Yangi SQL fayl bo'lsa, avval uni Supabase'da ishga tushiring, keyin joylang.

## 5. Bilib qo'ying

- Manzilni bilgan har kim akkaunt ocha oladi, lekin faqat o'z juftligini ko'radi.
- Supabase bepul loyihasi 7 kun kam ishlatilsa to'xtatiladi. O'yin ochilmay qolsa, Supabase boshqaruv panelida uni qayta yoqing.
- Internetsiz ilova ochiladi, lekin uyga kirish uchun internet kerak.
- Tezlikni o'lchash: manzil oxiriga `/?fps` qo'shing.
