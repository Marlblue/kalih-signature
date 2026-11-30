/**
 * Pengiriman form dari sisi client ke route handler di app/api.
 *
 * Semua form memakai bentuk respons yang sama ({ ok, error }), jadi
 * penanganannya dikumpulkan di sini daripada diulang di tiap komponen —
 * termasuk dua kasus yang gampang terlewat: respons non-JSON (misalnya halaman
 * error dari reverse proxy) dan koneksi yang putus di tengah jalan.
 */

export type SubmitOutcome = { ok: true } | { ok: false; error: string };

export const FALLBACK_SUBMIT_ERROR = "Gagal mengirim. Silakan coba lagi.";

/**
 * `fallbackError` dipakai saat server tidak sempat menjelaskan apa yang salah
 * (koneksi putus, atau responsnya bukan JSON). Bisa diisi kalimat yang lebih
 * spesifik per form — mis. "Gagal mengirim pendaftaran" untuk Legal Clinic —
 * supaya menyatukan logikanya di sini tidak menyeragamkan pesan yang dibaca
 * pengunjung. Pesan yang datang dari server selalu menang atas nilai ini.
 */
export async function submitForm(
  endpoint: string,
  formData: FormData,
  fallbackError: string = FALLBACK_SUBMIT_ERROR
): Promise<SubmitOutcome> {
  try {
    const response = await fetch(endpoint, { method: "POST", body: formData });
    const result = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string }
      | null;

    if (!response.ok || !result?.ok) {
      return { ok: false, error: result?.error ?? fallbackError };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: fallbackError };
  }
}
