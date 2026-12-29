# Supabase'ni ulash (2-bosqich)

Taxminan 10 daqiqa. Hammasi bepul tarifda.

## 1. Loyiha ochish

1. <https://supabase.com/dashboard> ga kiring va **New project** ni bosing.
2. Nom: `oyhovli`. Database password: **Generate** ni bosing va parolni o'zingizda saqlang. O'yinga u kerak emas.
3. Region: foydalanuvchilarga yaqinini tanlang, masalan Frankfurt.
4. "Automatically expose new tables" degan belgi ko'rinsa, **o'chiq** qoldiring. Kerakli ruxsatlar SQL faylda yozilgan.
5. Loyiha tayyor bo'lguncha 1-2 daqiqa kuting.

## 2. Jadvallarni yaratish

1. Chap menyuda **SQL Editor** ni oching, yangi so'rov yarating.
2. [`supabase/migrations/0001_juftlik.sql`](../supabase/migrations/0001_juftlik.sql) faylining **hammasini** nusxalab qo'ying va **Run** ni bosing.
3. "Success" chiqishi kerak. Xato chiqsa, hech narsa o'zgarmagan bo'ladi: xato matnini menga yuboring. Faylni ikkinchi marta ishga tushirsangiz "already exists" chiqadi, bu normal.

4. Xuddi shu yo'l bilan [`supabase/migrations/0002_jonli_kanal.sql`](../supabase/migrations/0002_jonli_kanal.sql) ni ham ishga tushiring. Usiz sherigingiz ko'rinmaydi, yuqorida "Ulanmoqda…" yozuvi turadi.
5. Keyin [`supabase/migrations/0003_gul_va_xat.sql`](../supabase/migrations/0003_gul_va_xat.sql) ni ham ishga tushiring. Usiz gul ekib va xat yuborib bo'lmaydi.
6. Keyin [`supabase/migrations/0004_hosil.sql`](../supabase/migrations/0004_hosil.sql) ni ishga tushiring. Usiz pishgan sabzavotni yig'ib bo'lmaydi.

## 3. Kirish sozlamalari

1. [Authentication > Providers > Email](https://supabase.com/dashboard/project/_/auth/providers?provider=Email) ni oching.
2. **Confirm email** ni o'chiring. Bepul tarifdagi pochta oddiy foydalanuvchilarga xat yubormaydi, yoqiq qolsa hech kim ro'yxatdan o'ta olmaydi.
   Buning ma'nosi: odam o'ziniki bo'lmagan email bilan ham akkaunt ocha oladi.
3. Parolning eng kam uzunligini **8** qiling va saqlang.

4. [Realtime > Settings](https://supabase.com/dashboard/project/_/realtime/settings) da **Allow public access to channels** ni o'chiring. Shunda faqat yopiq kanallar ishlaydi.

## 4. Kalitlarni o'yinga berish

1. Loyihada yuqoridagi **Connect** tugmasini bosing. U yerda loyiha manzili (`https://....supabase.co`) va **publishable** kalit (`sb_publishable_...`) turadi. Kalit [Settings > API Keys](https://supabase.com/dashboard/project/_/settings/api-keys/) da ham bor.
2. Loyiha papkasida `.env.example` dan nusxa olib, `.env` deb nomlang:

   ```powershell
   Copy-Item .env.example .env
   ```

3. `.env` ichiga ikkala qiymatni yozing.

> **Hech qachon** `sb_secret_...` yoki `service_role` kalitini qo'ymang va uni hech kimga, menga ham yubormang. U barcha himoyani chetlab o'tadi. Adashib qo'yilsa, o'yin ulanmaydi va ogohlantiradi.

`.env` git'ga tushmaydi.

## 5. Ishga tushirish

`.env` faqat build paytida o'qiladi, shuning uchun qayta build qilish kerak. Telefon serveri ishlab turgan bo'lsa, `npm run build` yetarli, aks holda:

```powershell
npm run telefon
```

## Himoya yoqilganini tekshirish

SQL Editor'da:

```sql
select relname, relrowsecurity from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r';
```

Beshta jadvalning hammasida `true` turishi kerak.

## Bilib qo'ying

- Loyiha bir hafta ishlatilmasa, Supabase uni to'xtatib qo'yadi. Dashboard'dan qayta yoqiladi, ma'lumot saqlanadi.
- Parolni unutgan odam uni o'zi tiklay olmaydi.
