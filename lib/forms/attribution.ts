/**
 * Asal kunjungan (UTM, gclid, fbclid) yang ikut tersimpan bersama tiap lead, supaya tim bisa
 * melihat lead mana dari iklan mana, menghitung CPA per kampanye dari Sheet, dan melakukan
 * offline conversion import ke Google Ads (butuh gclid per lead).
 *
 * Parameternya hilang dari URL begitu pengunjung pindah halaman, jadi nilainya disimpan saat
 * mendarat (components/AttributionCapture.tsx) dan baru ditempelkan ke FormData saat submit.
 * Dipakai client dan server, jadi daftar field dan polanya cuma ditulis sekali.
 */

export const ATTRIBUTION_FIELDS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
  "fbclid",
] as const;

export type AttributionField = (typeof ATTRIBUTION_FIELDS)[number];

export type Attribution = Partial<Record<AttributionField, string>>;

/**
 * Nilai yang boleh diteruskan: 1-200 karakter tanpa karakter kendali. Ini satu-satunya
 * penahan, karena nilainya dari URL dan diteruskan di luar aturan validasi form. Baris baru
 * bisa mengacaukan email notifikasi. Formula injection ditahan safeCell di .gs.
 */
export const ATTRIBUTION_VALUE_PATTERN = /^[^\p{Cc}]{1,200}$/u;

/** 90 hari, jendela konversi klik terpanjang Google Ads; setelah itu gclid tidak bisa diimpor. */
export const ATTRIBUTION_TTL_MS = 90 * 24 * 60 * 60 * 1000;

const STORAGE_KEY = "kalih-attribution";

/** Mengambil parameter atribusi yang sah dari query string, atau null kalau tidak ada. */
export function attributionFromSearch(search: string): Attribution | null {
  const params = new URLSearchParams(search);
  const found: Attribution = {};
  for (const field of ATTRIBUTION_FIELDS) {
    const value = params.get(field)?.trim();
    if (value && ATTRIBUTION_VALUE_PATTERN.test(value)) found[field] = value;
  }
  return Object.keys(found).length > 0 ? found : null;
}

/**
 * Membaca isi penyimpanan yang masih berlaku. Isi yang rusak, kedaluwarsa, atau
 * bentuknya asing diperlakukan sama dengan tidak ada.
 */
export function parseStoredAttribution(raw: string | null, now: number): Attribution | null {
  if (!raw) return null;
  try {
    const stored = JSON.parse(raw) as { capturedAt?: unknown; values?: unknown };
    if (typeof stored.capturedAt !== "number" || now - stored.capturedAt >= ATTRIBUTION_TTL_MS) {
      return null;
    }
    const values = (stored.values ?? {}) as Record<string, unknown>;
    const clean: Attribution = {};
    for (const field of ATTRIBUTION_FIELDS) {
      const value = values[field];
      if (typeof value === "string" && ATTRIBUTION_VALUE_PATTERN.test(value)) clean[field] = value;
    }
    return Object.keys(clean).length > 0 ? clean : null;
  } catch {
    return null;
  }
}

/**
 * Dipanggil sekali per pemuatan halaman penuh, di client. Last touch: gclid yang berguna
 * untuk import adalah klik iklan terdekat dengan lead-nya. Kunjungan tanpa parameter tidak
 * menghapus yang tersimpan (kembali lewat bookmark bukan berarti asalnya hilang).
 *
 * localStorage bisa melempar (Safari privat lama, penyimpanan diblokir); akibatnya cuma lead
 * tanpa atribusi, jadi ditelan.
 */
export function captureAttribution(now: number = Date.now()): void {
  try {
    const found = attributionFromSearch(window.location.search);
    if (found) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ capturedAt: now, values: found }));
    } else if (window.localStorage.getItem(STORAGE_KEY) && !readAttribution(now)) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Lihat komentar fungsi.
  }
}

function readAttribution(now: number): Attribution | null {
  try {
    return parseStoredAttribution(window.localStorage.getItem(STORAGE_KEY), now);
  } catch {
    return null;
  }
}

/**
 * Menempelkan atribusi ke FormData sebelum dikirim. URL halaman form dicek lebih dulu, untuk
 * pengunjung yang mendarat langsung di form sebelum AttributionCapture sempat menyimpan.
 */
export function appendAttribution(formData: FormData, now: number = Date.now()): void {
  let attribution: Attribution | null = null;
  try {
    attribution = attributionFromSearch(window.location.search) ?? readAttribution(now);
  } catch {
    return;
  }
  if (!attribution) return;
  for (const [field, value] of Object.entries(attribution)) {
    formData.set(field, value);
  }
}
