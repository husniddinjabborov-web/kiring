# Kiring: landing sahifa

Bitta `index.html` bir nechta sahifa koʻrsatadi:

- `kiring.uz`: faqat yuklab olish.
- `egasi--repo.kiring.uz`: **aniq havola**, har doim bitta mini ilovani ochadi (logotip, nom, tavsif, "Dasturda ochish" tugmasi). Masalan `husniddinjabborov-web--api-test.kiring.uz`.
- `repo.kiring.uz`: qisqa havola. Shu nomdagi ilova bitta boʻlsa, uni ochadi. Bir xil nomli bir nechta repo boʻlsa, roʻyxat chiqaradi va har biri uchun aniq havola beradi (hech biri jimgina boshqasining oʻrniga ochilmaydi).
- `?app=egasi/repo` yoki `?app=repo`: xuddi shu, sinash uchun va nomida `_` yoki `.` boʻlgan repolar uchun.

Aniq havolada `egasi` va `repo` orasida ikkita chiziqcha (`--`) turadi: GitHub foydalanuvchi nomida ketma-ket ikkita chiziqcha boʻlmaydi, shuning uchun chegara aniq. Bu bitta yorliq (nuqtasiz), shuning uchun `*.kiring.uz` wildcard domeni uni qoplaydi.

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
- Aniq havola faqat kichik lotin harflari, raqamlar va chiziqchadan iborat nomlar uchun va butun yorliq (`egasi--repo`) 63 belgidan oshmasa ishlaydi. Boshqa holatda dastur `?app=egasi/repo` shaklini beradi.
- `www`, `api`, `admin` subdomenlari mini ilova sifatida ishlatilmaydi.
- Brauzer "dastur oʻrnatilganmi" degan savolga ochiq javob bermaydi, shuning uchun tekshiruv taxminiy: tugma bosilgach 3 soniya ichida brauzer oynasi fokusini yoʻqotmasa, sahifa asosiy domenga oʻtadi. Sahifada doim "Avval yuklab oling" havolasi ham turadi.
- GitHub qidiruvi tokensiz daqiqasiga 10 ta soʻrov bilan cheklangan (har tashrif buyuruvchi uchun alohida), oddiy foydalanishga yetadi.