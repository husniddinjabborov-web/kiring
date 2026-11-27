# Kiring: landing sahifa

Bitta `index.html` ikki xil sahifa koʻrsatadi:

- `kiring.uz`: faqat yuklab olish.
- `nomi.kiring.uz`: mini ilova sahifasi (logotip, nom, tavsif va "Dasturda ochish" tugmasi). `nomi` — GitHub repo nomi (kichik harflarda).

Fayllar: `index.html`, `logo.svg` (sayt logotipi va favicon). Ikkalasi bir papkada turishi kerak.

## 1. Sozlash (index.html ichida, `<script>` boshida)

- `DOWNLOAD_URL`: exe oʻrnatuvchi turgan havola, masalan `https://github.com/EGASI/REPO/releases/latest`. Boʻsh qolsa, tugma "tez orada" deb turadi.
- `ROOT`: asosiy domen (`kiring.uz`).

## 2. Mahalliy sinash

Faylni brauzerda oching:

- Asosiy sahifa: `index.html`
- Mini ilova sahifasi: `index.html?app=repo-nomi` (masalan `?app=api-test`)
- "Dastur topilmadi" xabari: `index.html?from=app`

## 3. Vercel

1. Papkani GitHub repoga yuklang va Vercel’da shu repodan loyiha yarating (build sozlamasi shart emas, bu oddiy statik sayt).
2. Settings, Domains boʻlimida ikkita domen qoʻshing: `kiring.uz` va `*.kiring.uz`.
3. Wildcard uchun domenning nameserver’larini Ahost panelida Vercel’nikiga almashtiring: `ns1.vercel-dns.com` va `ns2.vercel-dns.com`. Tarqalishi bir necha soatdan bir sutkagacha vaqt olishi mumkin.

## Eslatmalar

- Mini ilova sahifada koʻrinishi uchun uning GitHub repo’sida `mini-app-host-store` topic’i va `kiring.json` boʻlishi kerak (dastur doʻkoni ham shunday topadi).
- Logotip `kiring.json` dagi `icon` maydonidan olinadi (repo ichidagi rasm). Brauzer koʻrsata oladigan turlar ishlaydi (PNG, JPG, WebP, GIF, SVG). Rasm yuklanmasa, bosh harfli katak chiqadi.
- Ikki xil muallifda bir xil repo nomi boʻlsa, yulduzi koʻproq boʻlgani olinadi. `www`, `api`, `admin` subdomenlari mini ilova sifatida ishlatilmaydi.
- Brauzer "dastur oʻrnatilganmi" degan savolga ochiq javob bermaydi, shuning uchun tekshiruv taxminiy: tugma bosilgach 3 soniya ichida brauzer oynasi fokusini yoʻqotmasa, sahifa asosiy domenga oʻtadi. Sahifada doim "Avval yuklab oling" havolasi ham turadi.
- GitHub qidiruvi tokensiz daqiqasiga 10 ta soʻrov bilan cheklangan (har tashrif buyuruvchi uchun alohida), oddiy foydalanishga yetadi.
