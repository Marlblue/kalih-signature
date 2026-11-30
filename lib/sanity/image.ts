import { createImageUrlBuilder } from "@sanity/image-url";
import type { Image } from "sanity";
import { SANITY_DATASET, SANITY_PROJECT_ID } from "./env";
import type { SanityArticleCover } from "./types";

const builder = createImageUrlBuilder({ projectId: SANITY_PROJECT_ID, dataset: SANITY_DATASET });

/**
 * URL gambar Sanity, dipakai sebagai *sumber* untuk <Image> dari next/image —
 * bukan sebagai URL final yang dikirim ke browser.
 *
 * Jangan menambahkan `unoptimized` pada <Image> yang memakai helper ini.
 * Flag itu pernah dipasang untuk menghemat kuota image optimization Vercel
 * (commit a10f373); sejak situsnya pindah ke DomaiNesia kuota itu tidak ada
 * lagi, sementara ongkosnya tetap dibayar: `unoptimized` mematikan pembuatan
 * srcset, sehingga prop `sizes` di komponen-komponen artikel jadi tidak
 * berguna dan pengunjung ponsel ikut mengunduh gambar ukuran desktop —
 * terukur 155 KB untuk gambar sampul artikel, padahal versi 640px-nya 39 KB.
 *
 * Ukuran yang diminta di sini cukup ukuran terbesar yang mungkin ditampilkan;
 * next/image menurunkannya ke lebar-lebar di next.config.ts (deviceSizes), dan
 * pemotongannya dikerjakan CDN Sanity lewat loader di components/ui/SanityImage.tsx.
 */
export function urlFor(source: Image) {
  return builder.image(source).auto("format").quality(75);
}

/**
 * Sumber `<Image>` untuk sampul artikel, atau null kalau dokumennya memang tidak
 * punya sampul.
 *
 * Dikumpulkan di sini karena sampulnya dirender di lima tempat (halaman artikel,
 * "Artikel Lainnya", grid /artikel, blok featured, dan blok artikel di homepage),
 * dan tiap tempat butuh dua hal yang sama-sama bisa hilang: URL-nya dan alt
 * text-nya. `urlFor` melempar kalau sumbernya tidak punya asset, dan lemparan itu
 * terjadi saat render server, jadi yang gagal adalah seluruh halaman.
 *
 * `alt` yang kosong dikembalikan sebagai string kosong, bukan dibiarkan undefined:
 * alt kosong adalah penanda gambar dekoratif yang sah bagi pembaca layar,
 * sementara atribut alt yang hilang sama sekali membuat sebagian pembaca layar
 * membacakan URL berkasnya.
 */
export function coverSource(
  cover: SanityArticleCover | undefined,
  width: number,
  height: number
): { src: string; alt: string } | null {
  if (!cover?.asset) return null;

  return {
    src: urlFor(cover).width(width).height(height).url(),
    alt: cover.alt ?? "",
  };
}
