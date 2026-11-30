import Image from "next/image";

const HIGHLIGHTS = [
  { icon: "location_on", label: "Tegal" },
  { icon: "schedule", label: "30 Menit Privat" },
  { icon: "group", label: "Kuota Terbatas" },
];

// Diambil dari poster. Daftarnya sengaja lebih pendek daripada CATEGORIES di
// LegalClinicForm: yang di sini cuma gambaran awal supaya pengunjung tahu
// masalahnya termasuk atau tidak, pilihan resminya tetap yang di form.
const TOPICS = ["Tanah", "Waris", "Bisnis Perdata", "Pidana", "Lainnya"];

export default function LegalClinicHero() {
  return (
    // Dulu data-reveal, padahal section ini yang paling atas di halamannya:
    // ScrollReveal baru berjalan setelah hidrasi, jadi seluruh isi layar pertama
    // (judul, poster, tombol daftar) tetap opacity 0 sampai JavaScript selesai
    // diunduh. Sekarang memakai pola kepala halaman yang berjalan dari CSS saja:
    // kartunya sudah terlihat sejak frame pertama dan cuma bergeser, isi kolom
    // kanannya memudar menyusul. Aturannya di komentar .hero-settle di
    // globals.css.
    <section className="px-gutter max-w-container-max mx-auto pt-24 sm:pt-32 pb-12 sm:pb-16">
      <div className="hero-settle bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-10 md:p-16 border border-outline-variant shadow-2xl shadow-primary/5">
        {/* Judul lamanya "FREE PRIVATE LEGAL CONSULTATION BERSAMA YAYASAN
            INDONESIA SALAM JAYA": 68 karakter kapital yang di layar 375px pecah
            jadi lima baris, dan hampir seluruhnya bahasa Inggris. Ini h1 yang
            ikut dibaca mesin pencari, sementara yang dicari orang di sini
            "konsultasi hukum gratis". Nama yayasannya turun jadi baris kedua:
            tetap tampil, tapi tidak lagi mendesak kata kuncinya. */}
        <div className="text-center mb-10 sm:mb-14">
          <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-bold text-primary tracking-tight leading-tight text-balance">
            Gratis Konsultasi Permasalahan Hukum
          </h1>
          <p className="mt-3 text-xs sm:text-sm font-bold uppercase tracking-widest text-secondary">
            Bersama Yayasan Indonesia Salam Jaya
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 md:gap-16 items-center">
          {/* 108/125 itu rasio berkasnya persis (1080x1250), dan tanpa scale:
              seluruh teks acaranya ikut tercetak di dalam gambar, jadi potongan
              sekecil apa pun langsung memakan barisnya. Versi sebelumnya berupa
              pas foto narasumber, dan di sana kotak persegi plus scale-[1.25]
              aman karena yang terpotong cuma latarnya. */}
          <div className="relative aspect-[108/125] w-full max-w-sm mx-auto md:max-w-none rounded-2xl overflow-hidden border-4 border-primary/10 shadow-lg">
            <Image
              src="/legal-clinic/legal-clinic-poster-v2.webp"
              // Panjang karena seluruh isi posternya berupa teks di dalam
              // bitmap: tanpa ini pembaca layar dan mesin pencari tidak dapat
              // apa pun dari section ini selain judulnya.
              alt="Poster Legal Clinic Kalih Signature: gratis konsultasi permasalahan hukum bersama pakar dan praktisi hukum berpengalaman lebih dari 30 tahun, sesi privat 30 menit, kuota terbatas, satu kali setiap bulan."
              fill
              priority
              // Di bawah md lebarnya dikunci max-w-sm (384px); di atas itu
              // kolomnya separuh container 1280px dikurangi padding kartu,
              // jadi tidak pernah lebih dari ~560px.
              sizes="(max-width: 768px) 384px, 560px"
              className="object-cover"
            />
          </div>

          <div
            className="hero-enter flex flex-col items-start text-left gap-6"
            style={{ animationDelay: "120ms" }}
          >
            <div>
              <h2 className="font-display text-base sm:text-2xl md:text-3xl font-bold text-primary uppercase tracking-wide leading-tight mb-2">
                Pakar &amp; Praktisi Hukum
              </h2>
              <p className="text-secondary text-base sm:text-lg">
                Berpengalaman lebih dari 30 tahun
              </p>
            </div>

            <div className="space-y-4 text-on-surface/80 leading-relaxed">
              <p>
                Kalih Signature menghadirkan pakar dan praktisi hukum yang lebih dari 30 tahun
                berkiprah sebagai akademisi, advokat, dan hakim.
              </p>
              {/* Di mobile poster dan teks ini menumpuk, jadi keduanya terbaca
                  berurutan dan pengulangannya terasa. Yang disembunyikan yang
                  ini karena isinya (sesi sebulan sekali) sudah tercetak di
                  poster sebagai "1x Setiap Bulan". */}
              <p className="hidden sm:block">
                Konsultasikan permasalahan hukum Anda secara langsung, privat, dan terarah dalam
                sesi yang hanya dibuka satu kali setiap bulan.
              </p>
            </div>

            {/* Alasan yang sama dengan paragraf di atas, tapi lebih kentara:
                kelima pill ini kata per kata sama dengan baris "Tanah, Waris,
                Bisnis Perdata, Pidana, Lainnya" di dalam posternya. Di desktop
                keduanya bersebelahan dan terbaca sebagai ringkasan yang bisa
                dipindai mesin pencari, di mobile cuma jadi ulangan. */}
            <div className="hidden sm:block w-full">
              <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-3">
                Bidang yang bisa dikonsultasikan
              </p>
              <ul className="flex flex-wrap gap-2">
                {TOPICS.map((topic) => (
                  <li
                    key={topic}
                    className="bg-primary/10 text-primary text-xs sm:text-sm font-medium px-3 py-1.5 rounded-full"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-3 py-5 border-y border-outline-variant w-full">
              {HIGHLIGHTS.map((highlight) => (
                <div key={highlight.label} className="flex items-center gap-2 text-secondary">
                  <span className="material-symbols-outlined text-primary text-lg">
                    {highlight.icon}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-widest">
                    {highlight.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Poster di sebelah kiri punya QR dan tombol "Daftar Sekarang"
                sendiri, tapi keduanya cuma gambar. Tautan ini yang membawa
                pengunjung ke formulirnya di bawah. */}
            <a
              href="#daftar"
              className="inline-block bg-primary text-on-primary px-8 py-4 rounded-2xl text-xs font-bold uppercase tracking-widest transition-transform hover:scale-105 active:scale-95"
            >
              Daftar Sekarang
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
