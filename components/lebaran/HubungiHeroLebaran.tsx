import Meja, { type Piring } from "./Meja";
import type { Musim } from "@/lib/musim";

const MELEBAR: Piring[] = [
  { hidangan: "ramen", sisi: "kiri", jarak: 70, y: 26, garisTengah: 190 },
  { hidangan: "mie-goreng", sisi: "kanan", jarak: 60, y: 22, garisTengah: 190 },
  { hidangan: "latte", sisi: "kiri", jarak: 215, y: 14, garisTengah: 90 },
  { hidangan: "ramen-pedas", sisi: "kanan", jarak: 175, y: 82, garisTengah: 170 },
  { hidangan: "mandhi", sisi: "kiri", jarak: 170, y: 84, garisTengah: 190 },
];

const TEGAK: Piring[] = [
  { hidangan: "ramen", sisi: "kiri", jarak: 10, y: 24, garisTengah: 130 },
  { hidangan: "mie-goreng", sisi: "kanan", jarak: 8, y: 22, garisTengah: 130 },
  { hidangan: "ramen-pedas", sisi: "kanan", jarak: 22, y: 92, garisTengah: 120 },
  { hidangan: "mandhi", sisi: "kiri", jarak: 20, y: 94, garisTengah: 130 },
];

/**
 * Kepala /hubungi selama Lebaran: meja yang sama dengan beranda, dipotong jadi pita. Pendek
 * karena tautan pertama harus tetap terlihat di layar pertama ponsel, dan lebih cepat selesai
 * karena pengunjung dari bio datang untuk tautannya. Lingkaran logo tidak ikut: navbar di
 * atasnya sudah memuat logo.
 */
export default function HubungiHeroLebaran({ musim: { hijriah, lebaran } }: { musim: Musim }) {
  return (
    <header className="mb-6 pt-16 text-center sm:pt-24 short:pt-16">
      <Meja melebar={MELEBAR} tegak={TEGAK}>
        <h1 className="font-display font-bold tracking-tight text-[#fff8ea]">
          <span className="block text-[2.75rem] leading-[0.95] tracking-[-0.035em] sm:text-6xl lg:text-7xl very-short:text-5xl">
            Selamat <br />
            Idulfitri<span className="sr-only"> {hijriah} H</span>
          </span>{" "}
          <span className="mt-3 block text-base sm:text-lg very-short:mt-2 very-short:text-sm">Kalih Signature</span>
        </h1>
      </Meja>
      <p className="hero-settle mx-auto mt-5 max-w-xl px-gutter text-secondary text-pretty">
        Mohon maaf lahir dan batin dari keluarga besar Kalih Signature.
        {lebaran.kabarJam && ` ${lebaran.kabarJam}`}
      </p>
    </header>
  );
}
