import type { CSSProperties, ReactNode } from "react";
import { getImageProps } from "next/image";
import gaya from "./meja.module.css";

type Hidangan =
  | "churros"
  | "es-buah"
  | "kebuli"
  | "kulit"
  | "latte"
  | "latte-daun"
  | "mandhi"
  | "mie-goreng"
  | "nasi-goreng"
  | "platter"
  | "ramen"
  | "ramen-kuah"
  | "ramen-pedas"
  | "roti-stroberi"
  | "salad"
  | "steak-bbq"
  | "steak-keju";

/**
 * Satu piring di meja. `jarak` dihitung dari tepi `sisi` dalam satuan --u (meja.module.css),
 * kecuali untuk "atas" dan "bawah": di sana ia persen lebar layar, karena piring di sisi itu
 * tidak punya tepi terdekat ke kiri maupun kanan. `y` selalu persen tinggi. Piring masuk dari
 * `sisi`-nya, menurut urutannya di daftar; yang belakangan tergeletak di atas yang duluan.
 */
export type Piring = {
  hidangan: Hidangan;
  sisi: "kiri" | "kanan" | "atas" | "bawah";
  jarak: number;
  y: number;
  garisTengah: number;
};

// Sama dengan KANVAS di scripts/lebaran-meja.py: berkasnya 1,6 kali piringnya, sisanya bayangan.
const KANVAS = 1.6;
// Sama dengan kueri di meja.module.css.
const MELEBAR = "(min-width: 640px) and (min-aspect-ratio: 1/1)";
const KOSONG = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

function letak({ sisi, jarak, y, garisTengah }: Piring, urutan: number, awalan: "" | "h") {
  const x = { kiri: `calc(${jarak} * var(--u))`, kanan: `calc(100% - ${jarak} * var(--u))`, atas: `${jarak}%`, bawah: `${jarak}%` };
  // Cukup jauh untuk mulai dari luar layar beserta bayangannya.
  const mendatar = jarak + garisTengah * 0.8;
  const tegak = garisTengah * 1.5;
  return {
    [`--${awalan}x`]: x[sisi],
    [`--${awalan}y`]: `${y}%`,
    [`--${awalan}d`]: garisTengah,
    [`--${awalan}z`]: urutan,
    [`--${awalan}gx`]: sisi === "kiri" ? -mendatar : sisi === "kanan" ? mendatar : 0,
    [`--${awalan}gy`]: sisi === "atas" ? -tegak : sisi === "bawah" ? tegak : 0,
  };
}

/**
 * Meja kayu Kalih dengan piring yang dihidangkan dari semua sisi. Seluruh geraknya CSS dan
 * sekali jalan. Dipakai hero beranda (`selayar`) dan pita pendek di /hubungi.
 */
export default function Meja({
  melebar,
  tegak,
  selayar = false,
  children,
}: {
  melebar: Piring[];
  tegak: Piring[];
  selayar?: boolean;
  children: ReactNode;
}) {
  const umum = { alt: "", sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
  const lebar = getImageProps({ ...umum, src: "/lebaran/meja-lebar-v1.webp", width: 1920, height: 1080 }).props;
  const tinggi = getImageProps({ ...umum, src: "/lebaran/meja-tegak-v1.webp", width: 828, height: 1656 }).props;
  const hidangan = [...new Set([...melebar, ...tegak].map((piring) => piring.hidangan))];

  return (
    <div className={`${selayar ? gaya.selayar : gaya.pita} relative isolate flex flex-1 flex-col overflow-hidden bg-[#8a4f22] text-white`}>
      <picture>
        <source media={MELEBAR} srcSet={lebar.srcSet} sizes="100vw" />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- alt ikut di props */}
        <img {...(selayar ? tinggi : lebar)} className={gaya.meja} />
      </picture>
      <div className={gaya.teduh} />
      {hidangan.map((nama, i) => {
        const diLebar = melebar.findIndex((piring) => piring.hidangan === nama);
        const diTegak = tegak.findIndex((piring) => piring.hidangan === nama);
        const tengah = diLebar >= 0 && /atas|bawah/.test(melebar[diLebar].sisi);
        // unoptimized: berlatar transparan, lihat jebakannya di CLAUDE.md.
        const { props } = getImageProps({
          src: `/lebaran/piring-${nama}-v1.webp`,
          alt: "",
          width: 440 * KANVAS,
          height: 440 * KANVAS,
          unoptimized: true,
          loading: "eager",
          fetchPriority: "low",
        });
        return (
          <picture key={nama}>
            {/* display: none tidak menahan unduhan, jadi piring yang tidak dipakai diberi gambar kosong. */}
            {diLebar < 0 && <source media={MELEBAR} srcSet={KOSONG} />}
            {diTegak < 0 && <source media={`not all and ${MELEBAR}`} srcSet={KOSONG} />}
            {/* eslint-disable-next-line jsx-a11y/alt-text -- alt ikut di props */}
            <img
              {...props}
              className={`${gaya.piring} ${diLebar < 0 ? gaya.bukanLebar : ""} ${diTegak < 0 ? gaya.bukanTegak : ""} ${tengah ? gaya.tengah : ""}`}
              style={
                {
                  ...(diLebar >= 0 && letak(melebar[diLebar], diLebar, "")),
                  ...(diTegak >= 0 && letak(tegak[diTegak], diTegak, "h")),
                  "--putar": `${i % 2 ? 16 : -16}deg`,
                } as CSSProperties
              }
            />
          </picture>
        );
      })}
      {/* eslint-disable-next-line @next/next/no-img-element -- transparan dan 480px: tidak ada yang bisa dioptimalkan */}
      <img src="/lebaran/bayangan-daun-v1.webp" alt="" fetchPriority="low" className={gaya.daun} />
      <div className={`${selayar ? gaya.isi : "z-[31] justify-center"} relative flex flex-1 flex-col items-center text-center`}>
        {children}
      </div>
    </div>
  );
}
