"use client";

import Image from "next/image";
import InlineScript from "@/components/ui/InlineScript";
import { sanityLoader } from "@/lib/sanity/loader";

/**
 * Gambar kepala halaman beserta animasi mengendapnya (.hero-image-settle di globals.css).
 * Satu komponen supaya kelas dan pemicunya tidak bisa terpisah: kelas tanpa pemicu membuat
 * gambarnya diam tanpa error apa pun.
 *
 * Animasinya mulai saat gambar selesai dimuat, supaya di jaringan lambat pengunjung tidak
 * cuma kebagian ekor gerakannya. Pemicunya dua, karena dua jalur masuk halaman berbeda:
 * - Buka langsung atau refresh: skrip inline, yang jalan saat HTML diurai, supaya gambar dari
 *   cache mengendap sejak frame pertama tanpa menunggu hidrasi.
 * - Navigasi <Link>: onLoad, karena skrip inline tidak dieksekusi lewat pembaruan DOM.
 * Keduanya aman jalan dua kali. Tanpa JavaScript gambarnya tampil tanpa animasi.
 */
const START_ON_LOAD = `(function(){var i=document.currentScript.previousElementSibling;if(!i)return;var s=function(){i.setAttribute("data-settled","")};i.complete?s():i.addEventListener("load",s,{once:true})})()`;

type HeroImageProps = {
  src: string;
  alt: string;
  sizes: string;
  /** Hanya untuk gambar yang jadi kandidat LCP di layar pertama. */
  fetchPriority?: "high";
  /** Gambar yang bukan LCP: tetap langsung diambil, tapi tanpa preload dan sesudah yang lain. */
  susulan?: boolean;
  /** Kelas animasi yang menunggu data-settled, kalau bukan gerakan mengendap yang biasa. */
  animasi?: string;
};

export default function HeroImage({
  src,
  alt,
  sizes,
  fetchPriority,
  susulan = false,
  animasi = "hero-image-settle",
}: HeroImageProps) {
  return (
    <>
      <Image
        src={src}
        alt={alt}
        fill
        priority={!susulan}
        loading={susulan ? "eager" : undefined}
        fetchPriority={susulan ? "low" : fetchPriority}
        sizes={sizes}
        // Sampul artikel dari Sanity dipotong CDN Sanity (lihat lib/sanity/loader.ts);
        // gambar lokal tetap lewat optimizer Next.
        loader={src.startsWith("https://cdn.sanity.io/") ? sanityLoader : undefined}
        className={`object-cover ${animasi}`}
        onLoad={(event) => event.currentTarget.setAttribute("data-settled", "")}
        // Skrip di bawah memasang data-settled sebelum hidrasi kalau gambarnya
        // datang dari cache, dan React menganggap atribut yang tidak ia render
        // sendiri sebagai selisih dengan HTML server.
        suppressHydrationWarning
      />
      <InlineScript html={START_ON_LOAD} />
    </>
  );
}
