import { coverSource } from "@/lib/sanity/image";
import type { SanityArticleCover } from "@/lib/sanity/types";
import SanityImage from "./SanityImage";

type Props = {
  cover: SanityArticleCover | undefined;
  /** Ukuran terbesar yang mungkin ditampilkan; srcset-nya dipotong CDN Sanity (SanityImage). */
  width: number;
  height: number;
  sizes: string;
  className?: string;
  priority?: boolean;
};

/**
 * Sampul artikel, dipasang memenuhi wadah ber-rasio milik pemanggilnya.
 *
 * Dikumpulkan jadi satu komponen karena sampulnya dirender di lima tempat dengan
 * ukuran dan `sizes` yang berbeda-beda tapi penanganan yang sama persis, dan
 * penanganan itulah yang gampang terlewat: dokumen tanpa sampul membuat
 * `urlFor()` melempar saat render server, sehingga yang gagal bukan gambarnya
 * melainkan seluruh halaman. Skema Studio menandai `coverImage` sebagai wajib,
 * tapi itu bukan gerbang — pemegang SANITY_API_TOKEN menulis langsung ke dataset
 * tanpa melewatinya.
 *
 * Mengembalikan null kalau sampulnya tidak ada. Wadah beserta rasio dan warna
 * latarnya milik pemanggil, jadi kartu yang artikelnya belum bergambar tetap
 * memegang bentuk yang sama dan tata letak grid-nya tidak bergeser.
 */
export default function ArticleCover({
  cover,
  width,
  height,
  sizes,
  className,
  priority,
}: Props) {
  const source = coverSource(cover, width, height);
  if (!source) return null;

  return (
    <SanityImage
      src={source.src}
      alt={source.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={className}
    />
  );
}
