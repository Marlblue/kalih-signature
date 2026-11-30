/**
 * Pembersih parameter URL halaman /artikel. Ada di lib/ supaya bisa dites: page.tsx cuma
 * boleh mengekspor hal yang dikenali Next. "?q=" dan "?page=" datang dari URL yang bisa
 * diketik siapa saja dan ikut menyusun query GROQ.
 */

/**
 * Batas panjang kata kunci, supaya URL biasa tidak bisa memaksa query GROQ sebesar apa pun.
 * Dipakai juga sebagai maxLength kolom pencarian di components/ArtikelSearch.tsx, jadi
 * kedua sisi selalu sama.
 */
export const MAX_QUERY_LENGTH = 80;

/**
 * Langit-langit nomor halaman (500 halaman = 4.000 artikel). Tiap nomor halaman adalah satu
 * kunci cache CDN Sanity yang bisa dipaksa meleset, jadi angka ini membatasi berapa banyak
 * nilai berbeda yang tersedia; seberapa sering dibatasi PER_ARTICLE_QUERY.
 */
export const MAX_PAGE = 500;

/**
 * Nomor halaman selalu bilangan bulat dalam rentang yang masuk akal. Tanpa
 * Number.isFinite, "?page=1e999" jadi Infinity, terkirim ke GROQ sebagai null, dan
 * halamannya membalas 500.
 */
export function clampPage(raw: string | undefined): number {
  const parsed = Math.trunc(Number(raw));
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, MAX_PAGE);
}

/** Kata kunci yang sudah dirapikan dan dipotong. String kosong berarti tidak sedang mencari. */
export function clampQuery(raw: string | undefined): string {
  return raw?.trim().slice(0, MAX_QUERY_LENGTH) ?? "";
}
