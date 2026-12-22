# CROWD AI’ni Vercel’ga ko‘chirish hisoboti

**Holat, 2026-yil 22-dekabr.** Vercel Preview ishlayapti. PostgreSQL sxemasi va Supabase orqali kirish funksiyasi kodga qo‘shilgan. Yangi Supabase loyihasini ulash hamda Preview’da akkaunt, kabinet va admin jarayonlarini haqiqiy foydalanuvchilar bilan sinash qolgan.

| Resurs | Manzil |
| --- | --- |
| Vercel Preview | [CROWD AI’ni ochish](https://crowd-lgkjhjt79-umarxon7887.vercel.app/) |
| GitHub branch | [`vercel-migration`](https://github.com/champ2207/crowd-ai/tree/vercel-migration) |
| Sinovdan o‘tgan kod | `d60f881` |
| Baza sxemasi | [PostgreSQL migratsiyasi](supabase/migrations/20261222000000_crowd.sql) |
| Sozlash yo‘riqnomasi | [README](README.md#manba-kodini-ishga-tushirish) |

## Bajarilgan ishlar

| Ish | Natija |
| --- | --- |
| Alohida branch ochish | Migratsiya `vercel-migration` branchida bajarildi va GitHub’ga yuborildi. |
| Vercel’ga moslashtirish | Ishga tushirish va build buyruqlari Next.js’ga o‘tkazildi. Bosh sahifa va TypeScript API Vercel’da ishlaydi. |
| PostgreSQL’ga moslashtirish | Cloudflare D1 so‘rovlari PostgreSQL uchun moslashtirildi. Ilova jadvallarini `crowd` sxemasida yaratadigan migratsiya qo‘shildi. |
| Kirish interfeysi | ChatGPT orqali kirish o‘rniga Supabase Auth’ning emailga bir martalik kod yuborish oqimi ulandi. Kabinet va admin sahifalari serverda tekshirilgan sessiyadan foydalanadi. |
| Preview’ga joylash | Tuzatilgan build Vercel Preview’ga chiqarildi. Vercel birinchi deployni avtomatik Production deb belgilagan edi. Ushbu deploy va uning avtomatik manzillari olib tashlandi. Vercel’da faqat Preview deploylari qolgani tekshirildi. |

## Sinov natijalari

| Sinov | Natija |
| --- | --- |
| Preview’da rasm tahlili | Sintetik namuna rasmida model 23 kishini aniqladi. |
| Preview’da video tahlili | Namuna video tahlil qilindi. `crowd-ai-video.csv` va `crowd-ai-video.json` fayllari yuklandi. |
| Preview’da kirish formasi | Email formasi ochildi. Tasdiqlash kodi maydoni boshlang‘ich holatda yashirilgan. |
| Preview API | `/api/public` va `/api/me` HTTP 200 qaytardi. Mehmon uchun `/api/admin` HTTP 401 qaytardi. `/api/health` va `/api/auth/request` Supabase ulanmagani sababli HTTP 503 qaytardi. |
| Lokal avtomatik sinovlar | PostgreSQL dvigatelida 38 ta API shartnomasi tekshiruvi o‘tdi. Video tahlili va model algoritmlarining mavjud sinovlari ham o‘tdi. Auth va OpenAI chaqiruvlari testda taqlid qilindi. |

## Qolgan ishlar

1. **Yangi Supabase loyihasini yaratish.** Vercel Marketplace bepul tarifda resurs yaratishni rad etdi. Bevosita Supabase orqali davom etish uchun akkauntning CLI tasdiqlash bosqichi qolgan.
2. **Bazani va email orqali kirishni sozlash.** PostgreSQL migratsiyasini yangi bazaga qo‘llash. Vercel Preview’ga Supabase URL’i, publishable kalit, PostgreSQL ulanish satri va admin emailini kiritish. Supabase email shablonlarini bir martalik kod jo‘natishga moslash.
3. **Sozlangan Preview’ni qayta joylash.** `/api/health` HTTP 200 qaytarishini va emailga tasdiqlash kodi kelishini tekshirish.
4. **To‘liq ish jarayonini sinash.** Operator email orqali kiradi, profil yaratadi, tashkilot uchun ariza beradi va namuna tahlilini kabinetga saqlaydi. Admin alohida akkaunt orqali tashkilot va obuna arizasini ko‘rib chiqadi. Operator natija va qaror holatini kabinetda ko‘radi.
5. **OpenAI yordamchisini tekshirish.** Agar Preview’da yordamchi kerak bo‘lsa, serverga `OPENAI_API_KEY` va model sozlamalarini kiritish hamda hisobot yaratishni haqiqiy API orqali sinash.

Agar eski tizimda haqiqiy foydalanuvchilar yoki hisobotlar bo‘lsa, ularni ko‘chirishdan oldin D1 yozuvlarini inventarizatsiya qilish va eski foydalanuvchi identifikatorlarini yangi Supabase akkauntlariga bog‘lash kerak.
