/**
 * Penanda satu pengiriman form, supaya kiriman ulang tidak ditulis dua kali.
 *
 * Kiriman ulang itu bukan kasus pinggiran. Route handler menunggu Apps Script
 * paling lama TIMEOUT_MS (lib/forms/apps-script.ts), sementara Apps Script yang
 * sedang cold start tetap berjalan sampai selesai walaupun penunggunya sudah
 * pergi: barisnya masuk Sheet, pengunjung melihat "gagal", lalu menekan kirim
 * lagi. Tanpa penanda yang sama di kedua kiriman, Apps Script tidak punya cara
 * mengenali bahwa yang kedua adalah ulangan yang pertama.
 *
 * Tinggal di berkas sendiri, bukan di submit.ts, karena polanya juga dibaca
 * lib/forms/handler.ts di server.
 */

export const SUBMISSION_ID_FIELD = "submissionId";

/** UUID versi 4, bentuk yang dihasilkan newSubmissionId. */
export const SUBMISSION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * UUID v4 acak.
 *
 * crypto.randomUUID baru ada sejak Chrome 92 dan Safari 15.4, sementara
 * browserslist di package.json masih mencakup Chrome 90 dan Safari 14. Di sana
 * pemanggilannya melempar dan submit-nya ikut gagal, jadi bentuk yang sama
 * disusun sendiri dari getRandomValues, yang sudah ada jauh sebelumnya.
 */
export function newSubmissionId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
