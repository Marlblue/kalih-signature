import Link from "next/link";
import Meja, { type Piring } from "./Meja";
import gaya from "./meja.module.css";
import { WHATSAPP_RESERVATION_URL } from "@/lib/constants";
import type { Musim } from "@/lib/musim";

const RESERVASI_URL = `${WHATSAPP_RESERVATION_URL}&text=${encodeURIComponent(
  "Halo Kalih Signature, saya mau reservasi tempat untuk kumpul Lebaran."
)}`;

// Urutannya berselang antar sisi supaya mejanya terisi merata, bukan satu sisi dulu.
const MELEBAR: Piring[] = [
  { hidangan: "ramen", sisi: "kiri", jarak: 150, y: 23, garisTengah: 370 },
  { hidangan: "latte", sisi: "kanan", jarak: 467, y: 16.5, garisTengah: 190 },
  { hidangan: "ramen-kuah", sisi: "bawah", jarak: 53, y: 105, garisTengah: 330 },
  { hidangan: "mie-goreng", sisi: "kanan", jarak: 315, y: 50, garisTengah: 400 },
  { hidangan: "nasi-goreng", sisi: "atas", jarak: 39, y: 4, garisTengah: 300 },
  { hidangan: "kulit", sisi: "kiri", jarak: 22, y: 72, garisTengah: 310 },
  { hidangan: "steak-bbq", sisi: "kanan", jarak: 245, y: 10.5, garisTengah: 350 },
  { hidangan: "mandhi", sisi: "kiri", jarak: 300, y: 57, garisTengah: 400 },
  { hidangan: "churros", sisi: "bawah", jarak: 70.6, y: 98, garisTengah: 330 },
  { hidangan: "salad", sisi: "kiri", jarak: 470, y: 14.3, garisTengah: 300 },
  { hidangan: "es-buah", sisi: "kanan", jarak: 37, y: 27.5, garisTengah: 290 },
  { hidangan: "latte-daun", sisi: "kiri", jarak: 476, y: 94, garisTengah: 190 },
  { hidangan: "roti-stroberi", sisi: "atas", jarak: 60.4, y: 2, garisTengah: 320 },
  { hidangan: "platter", sisi: "kanan", jarak: 10, y: 61.5, garisTengah: 270 },
  { hidangan: "kebuli", sisi: "bawah", jarak: 36.2, y: 105, garisTengah: 300 },
  { hidangan: "steak-keju", sisi: "kiri", jarak: 268, y: 95.5, garisTengah: 350 },
  { hidangan: "ramen-pedas", sisi: "kanan", jarak: 185, y: 88, garisTengah: 370 },
];

const TEGAK: Piring[] = [
  { hidangan: "salad", sisi: "atas", jarak: 50.6, y: 11.8, garisTengah: 145 },
  { hidangan: "ramen", sisi: "kiri", jarak: 55, y: 16.6, garisTengah: 190 },
  { hidangan: "latte", sisi: "kanan", jarak: 110, y: 23.4, garisTengah: 75 },
  { hidangan: "kebuli", sisi: "kiri", jarak: 15, y: 78.8, garisTengah: 125 },
  { hidangan: "mandhi", sisi: "kanan", jarak: 57, y: 14.8, garisTengah: 200 },
  { hidangan: "steak-bbq", sisi: "bawah", jarak: 53.8, y: 98.3, garisTengah: 165 },
  { hidangan: "mie-goreng", sisi: "kiri", jarak: 75, y: 93.6, garisTengah: 200 },
  { hidangan: "ramen-pedas", sisi: "kanan", jarak: 55, y: 90, garisTengah: 195 },
];

/**
 * Menggantikan Hero beranda selama Lebaran (lib/musim.ts): meja Kalih yang dihidangkan sampai
 * penuh. Judulnya sudah terbaca sejak frame pertama dan tidak ikut bergerak: yang bergerak
 * cukup piringnya, dan judul yang mulai dari opacity 0 memundurkan FCP (lihat .hero-settle di
 * globals.css).
 */
export default function HeroLebaran({ musim: { hijriah, lebaran } }: { musim: Musim }) {
  return (
    <section id="top" className="relative flex min-h-svh flex-col">
      <Meja selayar melebar={MELEBAR} tegak={TEGAK}>
        <h1 className={`${gaya.judul} font-display font-bold leading-[0.92] tracking-[-0.035em] text-[#fff8ea]`}>
          Selamat <br className="very-short:hidden" />
          Idulfitri<span className="sr-only"> {hijriah} H</span>
        </h1>
        <p
          className={`${gaya.kalimat} hero-settle mt-5 text-balance lg:mt-7 lg:text-lg short:mt-3 very-short:text-sm`}
        >
          Mohon maaf lahir dan batin dari keluarga besar Kalih Signature.
          {lebaran.kabarJam && ` ${lebaran.kabarJam}`}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3 lg:mt-7 lg:gap-4 short:mt-4 short:gap-2.5 very-short:mt-3">
          <a
            href={RESERVASI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-white px-7 py-3.5 font-bold text-primary transition-transform hover:scale-105 active:scale-95 short:py-2.5 very-short:px-5 very-short:py-2 very-short:text-sm"
          >
            Reservasi Kumpul Lebaran
          </a>
          <Link
            href="/menu"
            className="rounded-full border border-white/60 px-7 py-3.5 font-bold transition-colors hover:bg-white/10 short:py-2.5 very-short:px-5 very-short:py-2 very-short:text-sm"
          >
            Menu Kalih
          </Link>
        </div>
      </Meja>
    </section>
  );
}
