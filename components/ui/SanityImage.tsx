"use client";

import Image, { type ImageProps } from "next/image";
import { sanityLoader } from "@/lib/sanity/loader";

/**
 * next/image untuk gambar Sanity: srcset dan `sizes` tetap berfungsi (alasan menolak
 * `unoptimized` di lib/sanity/image.ts tetap terpenuhi), tapi tiap lebar dipotong CDN
 * Sanity, bukan server kita. Berkas klien karena loader berupa fungsi, dan fungsi tidak
 * bisa dikirim dari komponen server ke next/image.
 */
export default function SanityImage({ alt, ...props }: Omit<ImageProps, "loader">) {
  return <Image {...props} alt={alt} loader={sanityLoader} />;
}
