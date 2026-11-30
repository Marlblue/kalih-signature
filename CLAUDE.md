# Catatan untuk Claude

Baca [README.md](README.md) dulu untuk peta kode, alur form, dan cara deploy-nya. Berkas
ini hanya memuat hal yang khusus berlaku saat mengedit repo ini.

## Next.js versi ini bukan yang kamu hafal

Versi ini punya breaking change: API, konvensi, dan struktur berkas bisa berbeda dari data
latihanmu. Baca panduan yang relevan di `node_modules/next/dist/docs/` sebelum menulis kode
Next apa pun. Perhatikan catatan deprecation.

## Gaya kode

- **Komentar menjelaskan _kenapa_, bukan _apa_.** Ini konvensi paling kuat di repo ini.
  Hampir setiap keputusan yang tidak jelas dari kodenya punya komentar berisi alasan,
  alternatif yang ditolak, dan sering juga versi sebelumnya yang gagal. Contoh terbaiknya:
  [`next.config.ts`](next.config.ts), [`lib/forms/rate-limit.ts`](lib/forms/rate-limit.ts),
  [`lib/sanity/queries.ts`](lib/sanity/queries.ts),
  [`components/DeferredIconFont.tsx`](components/DeferredIconFont.tsx). Ikuti kepadatan
  yang sama. Jangan menambah komentar yang cuma mengulang kodenya.
- Bahasa Indonesia untuk teks yang dilihat pengunjung dan untuk komentar.
- Tidak ada `any`. Lint dan typecheck ikut jadi gerbang CI.
- Kelas Tailwind untuk isian form dikumpulkan di
  [`components/ui/formStyles.ts`](components/ui/formStyles.ts). Jangan menyalin rangkaian
  kelasnya ke komponen baru: sebelumnya rangkaian yang sama disalin belasan kali, dan satu
  penyesuaian gaya berarti menyunting semuanya satu per satu.

## Gaya tulisan

Berlaku untuk semua yang kamu tulis di repo ini: komentar kode, pesan commit, dokumen,
teks yang dilihat pengunjung, dan jawaban di terminal.

- **Tanpa emoji dan emotikon.** Termasuk di judul bagian, daftar poin, dan pesan commit.
  Kalau butuh penanda status di keluaran skrip, pakai kata (`OK`, `GAGAL`, `LEWAT`) atau
  tanda ASCII biasa seperti `->`.
- **Jangan pakai tanda pisah panjang (em dash).** Hampir selalu ada tanda baca yang lebih
  tepat, dan memilihnya memaksa kalimatnya jadi lebih jelas:
  - titik dua, kalau bagian berikutnya menjelaskan atau merinci yang sebelumnya
  - koma, kalau cuma sisipan pendek
  - tanda kurung, kalau isinya keterangan sampingan
  - titik, kalau sebenarnya itu memang dua kalimat

Catatan penting soal aturan em dash: berbeda dengan repo sdbi, di sini em dash **belum**
dibersihkan. Masih ada sekitar 120 di komentar `app/`, `components/`, `lib/`, dan
`scripts/`, ditambah belasan di README. Aturan di atas berlaku untuk tulisan baru. Jangan
menyapu bersih yang lama sebagai pekerjaan sampingan: itu diff besar yang mengubur
perubahan sebenarnya. Kerjakan hanya kalau memang diminta khusus.

## Sebelum menyatakan selesai

```bash
pnpm lint && pnpm typecheck && pnpm test
```

Ketiganya dijalankan ulang di setiap pull request lewat
[`.github/workflows/ci.yml`](.github/workflows/ci.yml), jadi kegagalan di sini artinya
perubahan itu belum siap. Kalau yang disentuh menyangkut halaman atau data Sanity,
jalankan `pnpm build` juga: sebagian besar rute di-prerender saat build, dan kesalahan
query baru muncul di sana.

## Jebakan

- **Repo ini publik.** Semua yang di-commit terbaca siapa pun, termasuk setelah dihapus,
  begitu juga log Actions dan artifact. Nama orang yang minta tidak ditampilkan, alamat
  email, isi form pengunjung, dan nilai rahasia tidak boleh masuk ke berkas mana pun,
  termasuk tes dan komentar. Repo ini dibuat ulang dengan riwayat baru justru karena
  riwayat lamanya memuat nama narasumber Legal Clinic. Rinciannya di README, bagian
  Repo publik.
- **Halaman baru harus dibuat di dalam `app/(site)/`, bukan langsung di `app/`.** Navbar,
  footer, GTM, dan JSON-LD ada di `app/(site)/layout.tsx`, sementara `app/layout.tsx`
  tinggal kerangka `<html>`/`<body>`. Rute yang dibuat sejajar dengan grup itu tetap bisa
  dibuka, tapi tampil telanjang tanpa navbar dan footer, dan tidak ada error apa pun yang
  memberitahu. Pemisahan ini ada karena `/studio` sempat tampil dengan navbar Kalih menimpa
  panel atas Sanity Studio: layout akar tidak bisa dilewati, jadi satu-satunya cara
  mengeluarkan studio dari kerangka situs adalah memindahkan halaman situsnya ke grup lain.
  `app/not-found.tsx` wajib tetap di akar (cuma berkas itu yang dipakai Next untuk URL yang
  tidak cocok dengan rute mana pun), jadi ia memanggil `<SiteShell />` sendiri.
- **Jangan menambah `loading.tsx` di `app/(site)/`.** Di Next versi ini berkas itu
  membuat HTML setiap halaman berisi spinner dulu, footer di bawahnya, lalu seluruh isi
  halaman menyusul setelah footer dan dipindahkan oleh skrip. Di jaringan lambat
  pengunjung melihat spinner plus footer, lalu isinya mendorong footer turun (CLS 0,400
  di halaman depan). PageSpeed tidak menangkapnya karena simulasinya menganggap seluruh
  HTML datang sekaligus: ujinya pakai Lighthouse `--throttling-method=devtools`.
  Dihapus 19 September 2026.
- **Kepala halaman baru pakai `.hero-settle` / `.hero-enter`, bukan `data-reveal`.**
  `data-reveal` menunggu JavaScript, jadi section paling atas yang memakainya kosong
  sampai hidrasi. Judul wajib `.hero-settle` (tanpa pudar): kalau semua teks di layar
  pertama mulai dari opacity 0, FCP simulasi PageSpeed ikut menunggu gambar dan skor
  mobile turun sekitar 10 poin. Aturan lengkapnya di komentar `.hero-settle` di
  [`app/globals.css`](app/globals.css).
- **Ikon Material Symbols harus didaftarkan.** Font-nya di-subset ke daftar `ICON_NAMES`
  di [`components/DeferredIconFont.tsx`](components/DeferredIconFont.tsx). Memakai nama
  ikon baru tanpa menambahkannya di sana (urut abjad, karena API-nya menolak daftar yang
  tidak terurut) membuat ikonnya tidak pernah muncul. Tidak ada error apa pun.
- **Query kartu artikel tidak boleh menarik `content`.** Pakai `ARTICLE_CARD_PROJECTION`
  untuk semua daftar; `ARTICLE_PROJECTION` yang lengkap hanya untuk halaman artikel.
  Tipenya sudah dipisah (`SanityArticleCard` dan `SanityArticle`) supaya TypeScript yang
  menahan, tapi projection GROQ-nya tetap bisa salah pilih.
- **Aturan validasi server adalah gerbang yang sebenarnya.** Atribut `required` dan
  `maxLength` di komponen hanya kenyamanan pengunjung: siapa pun bisa POST langsung ke
  endpoint-nya. Mengubah batas di form berarti mengubahnya juga di `app/api/*/route.ts`,
  dan sebaliknya.
- **Route form baru wajib membaca body lewat `readFormSubmission()`**, bukan
  `request.formData()` langsung. Gerbang ukuran body, asal permintaan, dan pagu per-IP ada
  di dalamnya, dan ketiganya harus jalan sebelum satu byte body ditampung: `formData()`
  polos menerima berapa pun byte yang dikirim, di dalam satu proses Node yang melayani
  seluruh situs. Lihat [`lib/forms/handler.ts`](lib/forms/handler.ts).
- **Isian nomor telepon pakai [`<PhoneField />`](components/ui/PhoneField.tsx), dan yang
  terkirim adalah input tersembunyi di dalamnya.** Input yang terlihat sengaja tidak punya
  `name` supaya nilainya tidak ikut terkirim tanpa awalan `+62`. Menambahkan `name="phone"`
  di sana membuat FormData membawa dua nilai untuk satu field, dan yang terbaca server
  belum tentu yang berprefix. Pemanggilnya tidak perlu menyimpan state apa pun.
- **Kunci `RULES_BY_FORM_TYPE` di [`app/api/pesan/route.ts`](app/api/pesan/route.ts) harus
  sama persis dengan `FORM_TYPES` di
  [`scripts/apps-script/pesan-form.gs`](scripts/apps-script/pesan-form.gs).** Jenis form
  baru yang cuma ditambahkan di satu sisi akan ditolak dengan `unknown form type`.
- **Berkas `.gs` tidak ikut di-build dan tidak ikut ter-deploy.** Perubahannya harus
  ditempel ulang ke editor Apps Script, lalu Deploy > Manage deployments > Version: New
  version. Selama itu belum dilakukan, isi berkas di `scripts/apps-script/` tidak berlaku
  apa-apa. Jangan pernah menulis shared secret atau alamat email di dalamnya: berkas itu
  ikut ter-commit. Tempatnya di Script Properties.
- **`openWhatsApp()` harus dipanggil sebelum `await` apa pun** di handler submit. Browser
  hanya mengizinkan `window.open` selama masih dalam rangkaian langsung sebuah klik, jadi
  memanggilnya setelah menunggu respons server akan diblokir popup blocker.
- **AVIF sengaja dimatikan** di [`next.config.ts`](next.config.ts): encoder AVIF di server
  produksi merusak alpha, sehingga logo transparan tampil sebagai kotak hitam. Kalau itu
  terjadi lagi, naikkan akhiran versi berkas wordmark (sekarang `-v4`) supaya semua lapisan cache
  wajib mengambil ulang. Mematikan format saja tidak cukup: URL `/_next/image` tidak ikut
  berubah dan responsnya disimpan setahun tanpa `Vary`.
- **Logo dan gambar transparan lain dipasang dengan `unoptimized`.** Optimizer memberi
  JPEG ke klien yang Accept-nya tanpa `image/webp`, lalu proxy hosting menyajikan JPEG
  berlatar hitam itu ke semua pengunjung (logo v3 kena ini, 19 September 2026). Perkecil
  berkasnya ke ukuran tampil terbesar di layar DPR 3 sebelum ditaruh di `/public`.
- **Mengganti gambar di `/public` harus lewat nama baru, bukan menimpa isinya.** Nama
  berkas di sana tidak membawa hash isi, sementara `next.config.ts` mengirim
  `max-age=31536000, immutable` untuk semuanya. Menimpa `menu-kalih-3.webp` di tempat
  berarti pengunjung yang pernah membukanya tetap melihat gambar lama sampai setahun ke
  depan, dan tidak ada cara memaksa mereka menyegarkannya. Akhiran versi seperti pada
  wordmark (`-v3`) berlaku untuk semua berkas di sana, bukan cuma logo: ganti namanya,
  lalu perbarui rujukannya di komponen.
- **Env dirawat satu per satu, bukan dalam satu secret.** Env runtime (URL Apps Script,
  `FORMS_SHARED_SECRET`, `OPS_ALERT_WEBHOOK_URL`, `SANITY_REVALIDATE_SECRET`) diisi di Setup
  Node.js App cPanel; `NEXT_PUBLIC_*` di repository Variables GitHub (dibaca saat build).
  Menambah env var berarti memperbarui `.env.example` dan salah satu dari dua tempat itu.
- **Rate limit form disimpan di memori proses** dan ikut ter-reset tiap deploy. Cukup untuk
  meredam banjir submit dari satu sumber, bukan lapisan keamanan tunggal.
- **`/hubungi/legal-clinic` berulang kali dicabut lalu ditayangkan lagi** atas permintaan
  klien. Sejak 4 September 2026 programnya tayang. Kalau diminta dicabut lagi, yang
  disentuh cuma empat tempat: metadata `robots` di halamannya sendiri, entri rutenya di
  [`app/sitemap.ts`](app/sitemap.ts), `<LegalClinicTeaser />` di
  [`app/(site)/page.tsx`](<app/(site)/page.tsx>),
  dan kartunya di [`components/HubungiQuickActions.tsx`](components/HubungiQuickActions.tsx).
  Komponen di `components/` jangan ikut dihapus, karena tinggal dipasang balik.
- **Narasumber Legal Clinic tidak boleh ditampilkan namanya maupun fotonya.** Posternya
  sendiri cuma menyebut "pakar dan praktisi hukum berpengalaman lebih dari 30 tahun".
  Versi lama halaman ini memuat nama lengkap plus gelar di judul, Hero, dan teaser; itu
  sudah dicabut atas permintaan yang bersangkutan, jadi jangan dikembalikan.
- **Jawaban FAQ di [`components/FAQ.tsx`](components/FAQ.tsx) ikut disiarkan sebagai
  `FAQPage` JSON-LD.** Isinya sudah dikonfirmasi klien (3 September 2026), jadi jangan
  disunting begitu saja: mengubah jawaban di sana berarti mengubah jawaban resmi Kalih
  Signature di hasil pencarian, bukan cuma teks di halaman. Beberapa klaim di situ tidak
  punya sumber di komponen lain (walk-in, playground edukatif, menu anak, WiFi
  "dedicated", jam rooftop), jadi konfirmasi ulang ke klien sebelum mengubahnya.
