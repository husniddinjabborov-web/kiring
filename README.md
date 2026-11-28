# Kiring: sayt (landing + havola nomlari)

Sayt endi ikki qismdan iborat:

- **Sahifa** (`index.html`, `logo.svg`): `kiring.uz` yuklab olish, `nom.kiring.uz` mini ilova sahifasi.
- **Server funksiyalari** (`api/`): havola nomlarini (`kalkulyator.kiring.uz`) noyob qilib saqlaydi. Ma'lumot Neon Postgres bazasida turadi.

## Havolalar

- `kiring.uz`: faqat yuklab olish.
- `nom.kiring.uz`: mini ilova sahifasi. `nom`ni mini ilova muallifi dasturda nashr qilayotganda o'zi tanlaydi.
- `?app=nom` (sinash uchun) va `?app=egasi/repo` (havola nomi yo'q ilovalar uchun).

## Bir martalik sozlash

### 1. Neon bazasini ulash

1. Vercel'da loyihani oching: **Storage** bo'limi, **Neon** (Postgres) ni tanlab, bazani yarating va `kiring` loyihasiga ulang. Vercel `DATABASE_URL` muhit o'zgaruvchisini o'zi qo'shadi.
2. Neon konsolini oching (Storage sahifasidagi bazadan "Open in Neon"), **SQL Editor** ga `sql/schema.sql` ichidagi matnni to'liq qo'yib, **Run** bosing. Jadvallar bir marta yaratiladi.

### 2. GitHub tokeni (serverning o'zi uchun)

Server GitHub'dan faqat ochiq ma'lumot o'qiydi. Token so'rov limiti tugamasligi uchun kerak:

1. GitHub: Settings, Developer settings, Personal access tokens, **Fine-grained tokens**, Generate new token.
2. Nomi `kiring-server`, muddati (masalan 1 yil), Repository access: **Public repositories (read-only)**. Hech qanday qo'shimcha ruxsat kerak emas.
3. Tokenni Vercel'da Settings, Environment Variables bo'limiga `GITHUB_TOKEN` nomi bilan qo'shing.
4. Token muddati tugasa, sayt to'xtab qolmaydi (tokensiz ishlayveradi), faqat GitHub so'rov limiti kamayadi. Yangilab qo'yishni unutmang.

### 3. Joylash

Sayt repongizga quyidagilarni yuklang (eskilarini almashtirib): `index.html`, `logo.svg`, `package.json`, `api/` papkasi, `sql/` papkasi. Vercel o'zi qayta joylaydi va `package.json` bo'yicha kutubxonani o'rnatadi. Sozlamalar (Framework: Other) o'zgarmaydi.

### 4. Tekshirish

- `https://kiring-flax.vercel.app/api/check?slug=kalkulyator` ochilsa: `{"ok":true}` chiqishi kerak.
- `https://kiring-flax.vercel.app/api/check?slug=www` ochilsa: `{"ok":false,"reason":"reserved"}`.
- Xato bo'lsa: Vercel'da loyihaning **Logs** bo'limiga qarang. `503` odatda `DATABASE_URL` yo'qligini yoki jadval yaratilmaganini bildiradi.

## Server funksiyalari

| Manzil | Vazifasi |
|---|---|
| `GET /api/check?slug=&repo=` | Nom qoidaga mosligi va bo'shligi |
| `POST /api/claim` (`start`, `finish`) | Nomni repoga biriktirish (egalik topic orqali isbotlanadi) |
| `GET /api/resolve?slug=` | `nom.kiring.uz` ochilganda nom qaysi repoga tegishli |
| `GET /api/links?repos=a/b,c/d` | Dasturda havolani ko'rsatish uchun repolarning nomlari |

## Qoidalar

- Nom: 3-30 belgi, kichik lotin harflari, raqamlar va chiziqcha; chiziqcha boshida, oxirida yoki ketma-ket ikkita bo'lmaydi; band so'zlar (`www`, `api`, `admin`, `kiring`, `mail` va boshqalar) berilmaydi.
- Bir repoga bitta nom. Bitta GitHub egasiga 10 tagacha nom. Nomni o'zgartirish orasida kamida 5 daqiqa.
- Nom egasi ilovani do'kondan olib tashlasa (yoki repo o'chsa, yopiq bo'lsa), nom bo'shaydi va boshqa odam olishi mumkin.
- Repo nomi o'zgarsa, havola buzilmaydi (repo raqami bo'yicha topiladi).

## Egalik qanday isbotlanadi

Dastur GitHub tokenini serverga yubormaydi. Dastur serverdan bir martalik kod oladi, uni reponing topic'i sifatida yozadi (buni faqat repo egasi qila oladi), server GitHub'dagi ochiq topic ro'yxatida kodni ko'rib, nomni biriktiradi. Kod 10 daqiqa amal qiladi va bir marta ishlatiladi.

## Eslatmalar

- Bitta repo uchun bir vaqtdagi faol kodlar soni 20 tagacha cheklangan.
- Neon bepul tarifida baza harakatsizlikdan keyin uxlaydi, birinchi so'rov bir necha yuz millisekund sekinroq bo'lishi mumkin.
- Brauzer "dastur o'rnatilganmi" degan savolga ochiq javob bermaydi, shuning uchun "Dasturda ochish" tekshiruvi taxminiy: tugma bosilgach 3 soniya ichida brauzer oynasi fokusini yo'qotmasa, sahifa asosiy domenga o'tadi. Sahifada doim "Avval yuklab oling" havolasi ham turadi.