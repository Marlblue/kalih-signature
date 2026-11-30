import { Fragment, type CSSProperties } from "react";
import HeroImage from "@/components/ui/HeroImage";
import { WHATSAPP_RESERVATION_URL } from "@/lib/constants";

const HEADLINE = "Selalu Ada Alasan ke Kalih Signature.";

// Jarak antar huruf pada efek ketik judul. Dipakai untuk menghitung jeda tiap
// huruf, dan harus sama dengan durasi kursor di .typewriter-char::after
// (app/globals.css) supaya kursornya hilang tepat saat huruf berikutnya tampil.
const TYPE_SPEED_MS = 50;

// Judul dipecah per kata dulu, bukan langsung per huruf, supaya tiap kata bisa
// dibungkus whitespace-nowrap: kursornya inline-block, dan browser boleh
// berganti baris di sekitar kotak inline-block, jadi tanpa pembungkus itu
// kalimatnya bisa patah di tengah kata. Indeks huruf pertama tiap kata dihitung
// sekali di sini karena jeda tiap huruf memakai posisinya di seluruh kalimat,
// bukan di katanya sendiri. Ditambah satu untuk spasi yang memisahkannya.
const HEADLINE_WORDS = HEADLINE.split(" ").map((word, index, words) => ({
  word,
  start: words.slice(0, index).reduce((offset, previous) => offset + previous.length + 1, 0),
}));

function TypedChar({ char, index }: { char: string; index: number }) {
  return (
    <span
      className="typewriter-char"
      style={{ "--type-delay": `${index * TYPE_SPEED_MS}ms` } as CSSProperties}
    >
      {char}
    </span>
  );
}

export default function Hero() {
  return (
    // Setinggi layar di semua ukuran, termasuk ponsel: yang terlihat saat
    // halaman dibuka cuma hero, sama seperti di desktop. Sebelumnya ponsel
    // dikecualikan (min-h-screen hanya dari sm:), jadi section berikutnya
    // sudah menyembul di bawah badge sebelum pengunjung sempat menggulir.
    //
    // svh, bukan screen (100vh) atau dvh. Di browser ponsel 100vh dihitung
    // seolah bilah alamat sedang tersembunyi, sehingga saat halaman baru dibuka
    // (bilahnya justru sedang tampil) deretan badge di bawah terdorong keluar
    // layar. dvh mengikuti bilah itu naik-turun, artinya tinggi hero berubah
    // setiap kali pengunjung mulai menggulir dan semua isi di bawahnya ikut
    // bergeser. svh tetap: selalu setinggi layar yang terlihat dengan bilah
    // tampil, dan tidak berubah lagi sesudahnya.
    <section
      id="top"
      className="relative flex min-h-svh items-center justify-center pt-24 pb-16 sm:pt-24 sm:pb-10"
    >
      <div className="absolute inset-0 z-0 overflow-hidden">
        {/* Akhiran -v2 dipasang untuk membuang entri cache lama. Proxy hosting
            menyimpan respons /_next/image setahun tanpa Vary, dan untuk berkas
            ini dua lebar di antaranya tersangkut sebagai JPEG dari konfigurasi
            format yang sudah lama diganti: 58 KB di w=1080, padahal optimizer
            hari ini mengeluarkan WebP sekitar 40 KB untuk lebar yang sama.
            Lebar 1080 itu yang dipilih ponsel Android DPR 3, jadi yang membayar
            selisihnya justru gambar LCP di perangkat yang paling lambat.
            Mengganti nama satu-satunya cara memaksa semua lapisan cache
            mengambil ulang, sama seperti wordmark. */}
        <HeroImage
          src="/images-hero/hero-v2.webp"
          alt="Kalih Signature"
          sizes="100vw"
          fetchPriority="high"
        />
        <div className="absolute inset-0 hero-gradient" />
      </div>
      {/* Isi hero masuk berurutan dari atas ke bawah, bukan sekaligus. Judul
          tidak diberi kelas animasi karena efek ketiknya sudah jadi gerakannya
          sendiri. Paragraf cuma bergeser tanpa memudar supaya ada teks yang
          terlihat sejak frame pertama; alasannya, dan angka FCP yang turun waktu
          paragraf ini ikut dipudarkan, ada di komentar .hero-settle di
          globals.css.

          Jedanya ditulis inline karena nilainya berbeda tiap elemen: Tailwind
          harus melihat nama kelas yang utuh saat memindai berkas, jadi kelas yang
          dirakit dari variabel tidak akan pernah ikut ter-generate. Totalnya
          sengaja berhenti di bawah satu detik: lebih lama dari itu, tombol
          reservasi (alasan utama halaman ini ada) baru bisa diklik setelah
          pengunjung menunggu animasinya selesai.

          Kelas short: dan very-short: merapatkan isi hero di layar yang pendek
          (varian tinggi layar, lihat globals.css). Tanpanya min-h-svh cuma ikut
          memanjang melewati layar: di laptop 1366x657 judul text-7xl menempel ke
          nav dan badge terdorong ke bawah, di HP landscape tombol reservasi tidak
          terlihat sama sekali. Badge disembunyikan di very-short karena hanya
          itu yang bisa dikorbankan tanpa kehilangan isi utamanya.

          text-balance di judul supaya di desktop tidak menyisakan "Signature."
          sendirian di baris kedua. */}
      <div className="relative z-10 min-w-0 w-full text-center text-white px-gutter max-w-5xl">
        <h1 className="font-display text-4xl sm:text-5xl md:text-7xl short:md:text-6xl very-short:text-3xl font-bold mb-5 sm:mb-8 short:mb-4 text-balance leading-[1.15] md:leading-[1.1] tracking-tight">
          {/* Seluruh kalimat dirender dari server, satu span per huruf, dan yang
              memunculkannya satu per satu adalah animation-delay (lihat
              .typewriter-char di globals.css). Huruf yang belum gilirannya tetap
              menempati tempatnya, jadi tinggi judul dan titik pergantian
              barisnya tidak berubah selama animasi berjalan: enam dari 15 layout
              shift di audit Lighthouse sebelumnya berasal dari judul ini.

              Sebelumnya hurufnya ditambahkan setTimeout di komponen klien.
              Efeknya baru mulai setelah bundel JS selesai diunduh dan hidrasi
              jalan, sementara paragraf, tombol, dan badge di bawahnya
              animasinya CSS dan mulai sejak paint pertama. Di jaringan lambat
              urutannya jadi terbalik: ketiganya sudah selesai bergerak
              sementara judulnya masih kosong satu sampai dua detik. Terlihat
              di refresh pertama dengan throttling Fast 4G, tidak terlihat sama
              sekali di localhost tanpa throttling.

              aria-hidden karena versi utuh yang dibacakan screen reader ada di
              span sr-only di bawah: dipecah per huruf, kalimatnya akan dieja. */}
          <span aria-hidden="true">
            {HEADLINE_WORDS.map(({ word, start }, index) => (
              <Fragment key={start}>
                {/* Spasinya sengaja di luar pembungkus nowrap: di situlah
                    satu-satunya tempat barisnya boleh berganti. */}
                {index > 0 && <TypedChar char=" " index={start - 1} />}
                <span className="whitespace-nowrap">
                  {[...word].map((char, offset) => (
                    <TypedChar key={offset} char={char} index={start + offset} />
                  ))}
                </span>
              </Fragment>
            ))}
          </span>
          {/* Teks utuh untuk screen reader dan mesin pencari */}
          <span className="sr-only">{HEADLINE}</span>
        </h1>
        <p className="hero-settle text-base sm:text-lg md:text-xl very-short:text-sm mb-8 sm:mb-12 short:mb-6 max-w-3xl mx-auto opacity-90 leading-relaxed font-light">
          Nikmati coffee berkualitas, menu favorit keluarga, working space nyaman, meeting room profesional, rooftop, area outdoor rindang, kids area, dan venue event di café  favorit di Tegal.
        </p>
        <div
          className="hero-enter flex flex-col sm:flex-row justify-center gap-4 sm:gap-6 mb-10 sm:mb-16 short:mb-8"
          style={{ animationDelay: "120ms" }}
        >
          <a
            href={WHATSAPP_RESERVATION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-primary text-white px-10 py-4 rounded-full font-bold hover:shadow-2xl hover:scale-105 transition-all active:scale-95"
          >
            Reservasi Sekarang
          </a>
          <a
            href="#menu"
            className="border border-white/40 backdrop-blur-md text-white px-10 py-4 rounded-full font-bold hover:bg-white/10 transition-all active:scale-95"
          >
            Menu Kalih
          </a>
        </div>
        {/* w-fit + mx-auto, bukan justify-center: barisnya menyusut selebar isinya
            lalu ditengahkan selama muat, tapi begitu di layar sempit isinya
            melebihi lebar layar, max-w-full membuatnya kembali penuh dan bisa
            di-scroll dari kiri. justify-center pada kontainer overflow akan
            memotong badge pertama dan membuatnya tak terjangkau. */}
        <div
          className="hero-enter flex w-fit max-w-full mx-auto flex-nowrap sm:flex-wrap justify-start sm:justify-center gap-1 sm:gap-4 mb-8 very-short:hidden overflow-x-auto no-scrollbar min-w-0"
          style={{ animationDelay: "240ms" }}
        >
          <div className="flex shrink-0 items-center gap-1 sm:gap-2 bg-white/10 backdrop-blur-md px-2 py-1 sm:px-4 sm:py-2 rounded-full border border-white/20">
            <span className="material-symbols-outlined text-yellow-400 fill-1 text-xs sm:text-xl">star</span>
            <span className="text-[10px] sm:text-sm font-medium whitespace-nowrap">
              <span className="sm:hidden">4.8 Rating</span>
              <span className="hidden sm:inline">4.8 Google Rating</span>
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2 bg-white/10 backdrop-blur-md px-2 py-1 sm:px-4 sm:py-2 rounded-full border border-white/20">
            <span className="material-symbols-outlined text-xs sm:text-xl">wifi</span>
            <span className="text-[10px] sm:text-sm font-medium whitespace-nowrap">
              <span className="sm:hidden">Free WiFi</span>
              <span className="hidden sm:inline">Free High-Speed WiFi</span>
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2 bg-white/10 backdrop-blur-md px-2 py-1 sm:px-4 sm:py-2 rounded-full border border-white/20">
            <span className="material-symbols-outlined text-xs sm:text-xl">family_restroom</span>
            <span className="text-[10px] sm:text-sm font-medium whitespace-nowrap">Family Friendly</span>
          </div>
        </div>
      </div>
    </section>
  );
}
