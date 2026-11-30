import type { ImageLoaderProps } from "next/image";
import { VARIANT_LADDER, localImageVariants, localImageVersions } from "./localImageVariants";

/**
 * images.loaderFile (next.config.ts): gambar public/ disajikan dari varian buatan
 * scripts/generate-image-variants.mjs, bukan dari optimizer Next, supaya sharp tidak jalan di
 * hosting (tiap cache kosong memicu 508, batas proses akun cPanel). Sampul Sanity memakai
 * loader sendiri (lib/sanity/loader.ts), gambar `unoptimized` tidak lewat loader sama sekali.
 * `quality` diabaikan untuk berkas lokal: variannya dibuat dengan satu kualitas.
 */
export default function imageLoader({ src, width, quality }: ImageLoaderProps) {
  // Foto stok Unsplash (lib/stock-images.ts): CDN-nya sendiri yang memotong.
  if (/^https?:\/\//.test(src)) {
    const url = new URL(src);
    url.searchParams.set("w", String(width));
    if (quality) url.searchParams.set("q", String(quality));
    return url.toString();
  }
  const version = localImageVersions[src];
  const v = version ? `v=${version}` : "";
  const widest = localImageVariants[src];
  const step = widest ? VARIANT_LADDER.find((s) => s >= width && s <= widest) : undefined;
  // encodeURI wajib: nama berkas berspasi merusak srcset.
  if (step) return encodeURI(`/_img/w${step}${src.replace(/\.(webp|png|jpe?g)$/i, ".webp")}`) + (v && `?${v}`);
  // Tidak ada varian selebar ini (slot lebih lebar dari varian terbesar, atau berkasnya kecil):
  // berkas asli. `w` membuat URL ikut berubah dengan width, yang diperiksa Next.
  return `${encodeURI(src)}?w=${width}${v && `&${v}`}`;
}
