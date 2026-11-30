/**
 * Kata kunci pencarian artikel, diubah jadi pola yang dimengerti `match` GROQ.
 *
 * Dipisah dari lib/sanity/queries.ts supaya bisa diuji. Berkas itu memuat
 * lib/sanity/client.ts, yang lewat lib/sanity/env.ts melempar saat modul dimuat
 * kalau NEXT_PUBLIC_SANITY_PROJECT_ID belum terisi. Tes berjalan tanpa
 * .env.local, jadi satu baris import saja sudah cukup untuk menjatuhkan berkas
 * tesnya sebelum satu assert pun sempat berjalan.
 *
 * Tiap kata dijadikan pola awalan supaya "kop" sudah menemukan "kopi":
 * pencariannya berjalan sambil pengunjung mengetik. Tanda baca dibuang lebih
 * dulu karena `match` GROQ memperlakukannya sebagai pemisah token, bukan
 * karakter yang ikut dicari.
 *
 * String kosong berarti tidak ada kata yang tersisa, dan pemanggilnya
 * memperlakukan itu sebagai "tidak sedang mencari". Itu bukan kerapian:
 * meneruskan kata kunci yang isinya cuma tanda baca akan menghasilkan pola "*"
 * telanjang, yang cocok dengan seluruh dataset.
 */
export function toSearchPattern(query: string): string {
  return query
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => `${token}*`)
    .join(" ");
}
