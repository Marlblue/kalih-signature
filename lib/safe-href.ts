/**
 * Skema URL yang boleh muncul di tautan yang isinya datang dari luar kode.
 *
 * Yang ditahan terutama "javascript:": React 19 memperingatkan tapi belum
 * memblokirnya, jadi <a href="javascript:..."> yang tersimpan di dataset Sanity
 * tetap dirender dan tetap berjalan saat diklik. "data:" ikut ditolak karena
 * data:text/html membuka halaman yang dikendalikan penulis tautannya di origin
 * baru, dan "vbscript:" karena alasan yang sama dengan javascript.
 */
const ALLOWED_SCHEMES = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * Mengembalikan href yang aman dipasang, atau undefined kalau tidak.
 *
 * Dipakai untuk anotasi link Portable Text di halaman artikel. Skema di Studio
 * mungkin sudah membatasi bentuknya saat editor mengetik, tapi itu bukan
 * gerbang: pemegang SANITY_API_TOKEN menulis dokumen langsung ke dataset tanpa
 * melewati Studio sama sekali. Yang menahan harus ada di sisi render.
 *
 * href kosong dijawab undefined, bukan string kosong: <a> tanpa href tidak bisa
 * diklik, sementara href="" justru memuat ulang halaman yang sedang dibuka.
 */
export function safeExternalHref(href: unknown): string | undefined {
  if (typeof href !== "string") return undefined;

  const trimmed = href.trim();
  if (!trimmed) return undefined;

  // "//host/..." harus ditolak sebelum pemeriksaan relatif di bawah. Bentuk itu
  // bukan tautan relatif melainkan URL absolut yang mewarisi skema halaman ini,
  // jadi ia lolos sebagai "diawali garis miring" lalu dirender sebagai tautan ke
  // host lain. Di dalam dokumen Sanity bentuk itu terbaca persis seperti tautan
  // internal bagi siapa pun yang meninjau isinya.
  if (trimmed.startsWith("//")) return undefined;

  // Tautan relatif ("/artikel", "#bagian") tidak punya skema sama sekali, jadi
  // tidak bisa membawa "javascript:" dan boleh lewat apa adanya. Diperiksa
  // lebih dulu karena new URL() menolaknya tanpa base.
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed;

  try {
    return ALLOWED_SCHEMES.has(new URL(trimmed).protocol) ? trimmed : undefined;
  } catch {
    // Bukan URL absolut yang bisa diurai. Menjatuhkannya lebih aman daripada
    // menebak maksudnya.
    return undefined;
  }
}
