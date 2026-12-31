import Image from "next/image";
import type { TempatRamadhan } from "@/lib/ramadhan";

/**
 * Isi kartu satu tempat: foto, nama, keterangan, dan bohlam yang menggantung di sudutnya. Kartu
 * yang tidak menyala digelapkan, jadi memilih tempat terasa seperti menyalakan lampunya.
 * Dipakai pilihan di form dan daftar tempat saat reservasi tertutup.
 */
export default function KartuTempat({ tempat, nyala }: { tempat: TempatRamadhan; nyala: boolean }) {
  return (
    <>
      <Image
        src={tempat.src}
        alt={tempat.alt}
        fill
        sizes="(min-width: 768px) 50vw, 100vw"
        className={`object-cover transition-[filter] duration-500 motion-reduce:transition-none ${tempat.posisi ?? ""} ${nyala ? "brightness-90" : "brightness-[0.52] saturate-[0.65] group-hover:brightness-75"}`}
      />
      <span className="absolute inset-0 bg-linear-to-t from-malam via-malam/60 via-30% to-transparent to-65%" />
      <span
        aria-hidden="true"
        className={`absolute -top-16 right-0 size-52 translate-x-1/4 rounded-full bg-radial from-lampu/60 to-transparent to-70% transition-opacity duration-500 motion-reduce:transition-none ${nyala ? "" : "opacity-0"}`}
      />
      <svg viewBox="0 0 20 58" aria-hidden="true" className="absolute right-6 top-0 h-[58px] w-5">
        <path d="M10 0V22" stroke="#050d0a" strokeWidth="2" />
        <rect x="5.5" y="20" width="9" height="13" rx="2" fill="#050d0a" />
        <path
          d="M6 32c-7 9-5 20 4 20s11-11 4-20z"
          className={`transition-colors duration-500 motion-reduce:transition-none ${nyala ? "fill-[#fff3d6]" : "fill-krem/25"}`}
        />
      </svg>
      <span className="absolute inset-x-0 bottom-0 block p-5 md:p-6">
        <span className="block font-display text-2xl font-bold leading-tight tracking-tight text-krem lg:text-3xl">
          {tempat.nama}
        </span>
        {/* Tetap ada untuk pembaca layar di kartu yang belum dipilih. */}
        <span className={nyala ? "mt-2 block max-w-sm text-krem/90" : "sr-only"}>{tempat.teks}</span>
      </span>
    </>
  );
}
