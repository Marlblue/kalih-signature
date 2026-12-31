import Image from "next/image";
import HeroImage from "@/components/ui/HeroImage";

/**
 * Bohlam di foto rooftop, [x, y, jari-jari] dalam piksel berkas aslinya (1506x1044), diurutkan
 * dari tiang kiri ke kanan supaya nyalanya merambat sepanjang kabel. Kalau fotonya diganti,
 * daftar ini harus diukur ulang. Dibaca juga oleh scripts/ramadhan-magrib.py, jadi bentuk
 * [x, y, r]-nya jangan diubah.
 */
const BOHLAM: [number, number, number][] = [
  [59, 301, 9], [276, 348, 8], [473, 359, 7], [632, 450, 4], [644, 449, 4], [652, 439, 4],
  [660, 384, 6], [682, 383, 6], [691, 369, 6], [664, 420, 5], [740, 278, 8], [800, 151, 10],
  [714, 464, 4], [795, 471, 4], [795, 489, 4], [872, 480, 3], [845, 410, 6], [1011, 423, 6],
  [1009, 489, 3], [1041, 502, 3], [1068, 493, 3], [1097, 493, 3], [1125, 498, 3], [1140, 421, 6],
  [1162, 482, 4], [1171, 499, 3], [1206, 470, 4], [1218, 499, 3], [1252, 411, 6], [1252, 453, 5],
  [1262, 496, 3], [1307, 427, 5], [1307, 490, 3], [1341, 491, 3], [1356, 393, 6],
];

// Di ponsel fotonya cuma menempati bagian atas hero dan dipotong kiri-kanannya, jadi lebarnya
// mengikuti tinggi layar. Angka ponselnya sengaja di bawah ukuran tampil (sekitar 81vh): layar
// DPR 3 jadi mengambil varian 1080 (di bawah separuh berat berkas aslinya), dan ini gambar LCP.
const UKURAN = "(orientation: portrait) and (min-width: 640px) 60vh, (orientation: portrait) 38vh, 100vw";

/**
 * Rooftop Kalih yang meredup ke magrib, lalu lampunya menyala satu per satu.
 *
 * Tiga foto dari sudut yang sama persis ditumpuk: sore (aslinya), magrib dengan lampu mati, dan
 * cahaya hangat yang jatuh ke lantai dan tembok. Dua yang terakhir dibuat
 * scripts/ramadhan-magrib.py. CSS-nya cuma memudarkan; versi sebelumnya mewarnai foto sore dengan
 * mix-blend-multiply dan hasilnya filter ungu-merah yang rata, termasuk di tembok putih.
 *
 * SVG-nya memakai ukuran foto sebagai viewBox dengan "xMaxYMid slice", yang memotong persis
 * seperti object-cover + object-right, jadi tiap cahaya tetap menempel di bohlamnya di semua
 * ukuran layar. Kanan, karena di ponsel bagian itulah yang memuat meja, pohon, dan lampunya.
 * Gerakan mengendap HeroImage tidak dipakai: foto yang membesar sendiri akan lepas dari
 * dua lapis di atasnya. Keadaan akhirnya diam: tidak ada kelip yang berjalan terus.
 */
export default function RooftopSenja({ judul }: { judul: React.ReactNode }) {
  return (
    // Mulai di bawah navbar (tingginya di components/Navbar.tsx), yang menutupi puncak hero.
    <div className="absolute inset-x-0 bottom-0 top-16 isolate overflow-hidden sm:top-24 short:top-16 portrait:bottom-auto portrait:h-[66svh]">
      <HeroImage
        src="/images-gallery/a.2.2.webp"
        alt="Rooftop Kalih Signature dengan rumput, bangku kayu, dan rangkaian lampu gantung"
        sizes={UKURAN}
        fetchPriority="high"
        animasi="object-right"
      />
      <HeroImage
        src="/ramadhan/rooftop-magrib-v1.webp"
        alt=""
        sizes={UKURAN}
        susulan
        animasi="object-right senja-turun"
      />
      <Image
        src="/ramadhan/rooftop-cahaya-v1.webp"
        alt=""
        fill
        loading="eager"
        // Isinya gradasi halus, jadi satu varian kecil cukup untuk semua layar.
        sizes="384px"
        className="cahaya-lampu object-cover object-right mix-blend-screen"
      />
      {/* Kaki hero lebur ke warna malam halaman di bawahnya, sekaligus alas paragraf dan tombol. */}
      <div className="absolute inset-0 bg-linear-to-t from-malam via-malam/45 via-35% to-transparent to-65% portrait:via-malam/30 portrait:via-25% portrait:to-50%" />
      {/* Langit di belakang judul, yang ke arah cakrawala makin terang. */}
      <div className="absolute inset-0 bg-linear-to-b from-malam/15 via-malam/25 via-45% to-transparent to-75%" />
      {/* Hanya untuk foto sore, yang langitnya hampir putih: judulnya harus terbaca sejak frame
          pertama. Memudar bersama sorenya, jadi foto magribnya tidak ikut mati. */}
      <div className="tabir-sore absolute inset-0 bg-malam/65" />
      <svg
        viewBox="0 0 1506 1044"
        preserveAspectRatio="xMaxYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="cahaya-bohlam">
            <stop offset="0" stopColor="#fffaf0" />
            <stop offset="0.12" stopColor="#ffe9b8" stopOpacity="0.96" />
            <stop offset="0.22" stopColor="#ffc66e" stopOpacity="0.42" />
            <stop offset="0.48" stopColor="#ffa544" stopOpacity="0.13" />
            <stop offset="1" stopColor="#ff9d2e" stopOpacity="0" />
          </radialGradient>
        </defs>
        {BOHLAM.map(([x, y, r], index) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={r * 6.5}
            fill="url(#cahaya-bohlam)"
            className="lampu-nyala"
            style={{ animationDelay: `${1500 + index * 45}ms` }}
          />
        ))}
      </svg>
      {/* Di depan kabelnya. Versi yang menggantungkan judul di belakang kabel sudah dicoba: kabel
          utamanya melintang tepat di tengah huruf dan terbaca sebagai coretan. */}
      <div className="absolute inset-x-0 top-0 pt-[min(7vw,5svh)] very-short:pt-3">{judul}</div>
    </div>
  );
}
