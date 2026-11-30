/**
 * Project ID wajib ada. Sebelumnya nilainya jatuh ke string kosong, dan
 * kegagalannya baru muncul jauh dari sumbernya: client tetap terbentuk, lalu
 * tiap query membalas galat yang menyebut URL API tanpa menyebut env mana yang
 * belum diisi. Dilempar saat modul dimuat supaya yang terbaca adalah
 * penyebabnya, bukan akibatnya.
 */
function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `${name} belum diisi. Salin .env.example jadi .env.local, atau periksa repository Variables GitHub (dibaca saat build).`
    );
  }
  return value;
}

export const SANITY_PROJECT_ID = required(
  "NEXT_PUBLIC_SANITY_PROJECT_ID",
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
);

export const SANITY_DATASET = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";

/**
 * Cadangannya sengaja versi yang sama dengan yang dipakai produksi, bukan
 * tanggal lama yang kebetulan masih dilayani. Sebelumnya nilainya "2025-01-01",
 * yang berada sebelum v2025-02-19 — batas saat perspective bawaan client
 * berubah dari "raw" ke "published". Klon yang env-nya belum terisi jadi
 * berjalan dengan perspective "raw" dan ikut menarik dokumen draft.
 *
 * Perspective sekarang dinyatakan eksplisit di lib/sanity/client.ts, jadi
 * angka ini tidak lagi memegang keamanan apa pun. Tetap disamakan supaya klon
 * baru tidak diam-diam berjalan di versi API yang berbeda dari yang tayang.
 */
export const SANITY_API_VERSION = process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2026-07-24";
