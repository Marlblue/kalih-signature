import type { ImageLoaderProps } from "next/image";

/**
 * Loader next/image untuk URL dari coverSource(): lebar srcset dipotong CDN Sanity, bukan
 * optimizer Next di server. Hosting cPanel membatasi jumlah proses serentak, dan satu
 * kunjungan ke /artikel (cache kosong) memicu belasan permintaan /_next/image yang
 * masing-masing mengunduh dari Sanity lalu menjalankan sharp; sebagian dibalas 508 sehingga
 * sampul bolong. Dipakai lewat components/ui/SanityImage.tsx.
 */
export function sanityLoader({ src, width, quality }: ImageLoaderProps) {
  const url = new URL(src);
  const w = Number(url.searchParams.get("w"));
  const h = Number(url.searchParams.get("h"));
  url.searchParams.set("w", String(width));
  // Tinggi ikut diskalakan supaya potongan (rasio) dari coverSource tidak berubah.
  if (w && h) url.searchParams.set("h", String(Math.round((h * width) / w)));
  url.searchParams.set("q", String(quality ?? 75));
  return url.toString();
}
