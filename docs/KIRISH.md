# Google va Apple bilan kirishni yoqish

Kod tayyor. Kirish usuli Supabase'da yoqilgan zahoti tugmasi o'yinda o'zi paydo bo'ladi, build qilish shart emas.

> **Client Secret** va `.p8` faylni faqat Supabase sahifasiga kiriting. `.env` ga yozmang, chatga yubormang.

## 1. Google (bepul, taxminan 10 daqiqa)

### Google tomonda

1. <https://console.cloud.google.com> ga Gmail bilan kiring, yangi loyiha oching: `Oyhovli`.
2. <https://console.cloud.google.com/auth/overview> da **Get started** ni bosing. Ilova nomi `Oyhovli`, email o'zingizniki, Audience: **External**.
3. **Audience** bo'limida **Publish app** ni bosing. Aks holda faqat qo'lda qo'shilgan odamlar kira oladi.
4. **Clients > Create client** ni bosing, turi: **Web application**.
5. **Authorized redirect URIs** ga Supabase bergan manzilni qo'ying. U Supabase'da **Authentication > Sign In / Providers > Google** ichida **Callback URL** deb turadi (`https://....supabase.co/auth/v1/callback`).
6. Chiqqan **Client ID** va **Client Secret** ni oching.

### Supabase tomonda

1. [Authentication > Sign In / Providers > Google](https://supabase.com/dashboard/project/_/auth/providers?provider=Google) ni oching.
2. Client ID va Client Secret ni qo'ying, **Enable** ni yoqing, saqlang.
3. [Authentication > URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration) da:
   - **Site URL**: `http://192.168.1.35:5190`
   - **Redirect URLs** ga qo'shing: `http://localhost:5190/**`

Supabase `192.168...` ko'rinishidagi manzilga faqat u **Site URL** bo'lsa qaytaradi, Redirect URLs ro'yxatida bunday manzil ishlamaydi. Kompyuterning IP manzili o'zgarsa yoki o'yin internetga joylansa, Site URL ham almashtiriladi.

## 2. Apple (pullik)

Apple bu xizmatni faqat Apple Developer Program a'zolariga beradi: yiliga 99 dollar. A'zolik bo'lsa:

1. <https://developer.apple.com/account/resources/identifiers> da App ID, keyin **Services ID** yarating, unda **Sign in with Apple** ni yoqing. Return URL: Supabase'dagi o'sha Callback URL.
2. **Keys** bo'limida Sign in with Apple uchun kalit yarating va `.p8` faylni saqlang.
3. Shu kalitdan Secret Key yasab, Supabase'dagi **Apple** bo'limiga Services ID bilan birga qo'ying: <https://supabase.com/docs/guides/auth/social-sign-in/auth-apple>.
4. Secret Key 6 oyda eskiradi va yangilanishi kerak, aks holda Apple bilan kirish to'xtaydi.

iPhone egalari Google bilan ham bemalol kira oladi.

## 3. Eski akkauntlar

- Google'dagi email eski akkauntniki bilan **bir xil** bo'lsa, o'sha akkaunt ochiladi: juftlik, o'simliklar va xatlar joyida qoladi.
- Email **boshqa** bo'lsa, yangi bo'sh akkaunt ochiladi. Eskisiga "Eski akkauntim bor" orqali parol bilan kiriladi.

## 4. Oxirida emailni o'chirish

Ikkalangiz ham Google bilan kirib, hammasi joyidaligini ko'rgach, Supabase'da **Email** usulini o'chiring. Email tasdiqlanmagani uchun hozir begona odam birovning emaili bilan oldindan akkaunt ochib qo'yishi mumkin, egasi keyin Google bilan kirsa, o'sha akkauntga tushadi. O'chirilgach email havolasi o'yindan ham yo'qoladi.
