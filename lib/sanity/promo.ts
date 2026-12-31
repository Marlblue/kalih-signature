import type { Image } from "sanity";
import { tanggalWib } from "@/lib/musim";
import { sanityClient } from "./client";

/** Dibuang app/api/revalidate bersama tag artikel. */
export const PROMO_TAG = "promo";

export type Promo = {
  _id: string;
  judul: string;
  gambar: Image & { alt?: string };
  lebar: number;
  tinggi: number;
  tautan?: string;
};

/**
 * Flyer yang masa tampilnya mencakup hari ini (WIB), yang terbaru lebih dulu.
 *
 * Tanggalnya jadi parameter query, bukan `now()` di GROQ: now() memakai UTC, sehingga flyer
 * baru hilang jam 7 pagi, dan hasilnya tetap tersimpan di cache Next dengan kunci yang sama.
 */
export async function getPromoAktif(): Promise<Promo[]> {
  return sanityClient.fetch<Promo[]>(
    `*[_type == "promo" && mulai <= $hariIni && selesai >= $hariIni && defined(gambar.asset)]
      | order(mulai desc, _createdAt desc) [0...6] {
        _id, judul, gambar, tautan,
        "lebar": gambar.asset->metadata.dimensions.width,
        "tinggi": gambar.asset->metadata.dimensions.height
      }`,
    { hariIni: tanggalWib() },
    { next: { tags: [PROMO_TAG], revalidate: 60 } }
  );
}
