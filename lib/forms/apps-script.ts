import { FORMS_SHARED_SECRET } from "./env";

/**
 * Meneruskan satu submit form ke Google Apps Script dari sisi server.
 *
 * Sebelumnya form mem-POST langsung dari browser dengan `mode: "no-cors"`,
 * yang selalu resolve — Apps Script balas 500, URL deployment kedaluwarsa, atau
 * kuota email habis pun pengunjung tetap melihat "Terima kasih" sementara
 * datanya tidak pernah masuk ke Sheet. Dari server tidak ada CORS, jadi status
 * dan body respons bisa benar-benar diperiksa.
 */

/**
 * Batas tunggu jawaban Apps Script.
 *
 * Dulu 10 detik, dan angka itu yang membuat kiriman ganda. Apps Script yang
 * sedang cold start ditambah appendRow dan MailApp bisa melewati 10 detik,
 * tapi abort di sini tidak menghentikan eksekusinya: barisnya tetap masuk
 * Sheet, sementara pengunjung dijawab "gagal" dan menekan kirim lagi. 25 detik
 * masih jauh di bawah batas tunggu proxy di depan Passenger, dan kiriman ulang
 * yang tetap terjadi ditahan lewat submissionId (lib/forms/submission-id.ts).
 */
const TIMEOUT_MS = 25_000;

/**
 * Jawaban yang lebih lambat dari ini dicatat walau berhasil. Tanpa angka yang
 * terukur, TIMEOUT_MS di atas cuma tebakan yang tidak bisa dievaluasi.
 */
const SLOW_MS = 8_000;

/**
 * `mailFailed` dan `duplicate` hanya ada kalau bernilai true, dan hanya dikirim
 * versi .gs yang sudah ditempel ulang. Script lama menjawab `{ status: "ok" }`
 * saja, dan itu tetap terbaca sebagai berhasil.
 */
export type SubmitResult =
  | { ok: true; mailFailed?: true; duplicate?: true }
  | { ok: false; reason: string };

export async function postToAppsScript(
  scriptUrl: string,
  fields: Record<string, string>
): Promise<SubmitResult> {
  const body = new URLSearchParams(fields);
  if (FORMS_SHARED_SECRET) body.set("token", FORMS_SHARED_SECRET);

  const started = Date.now();
  let response: Response;
  try {
    response = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      // Apps Script /exec selalu redirect ke script.googleusercontent.com,
      // jadi redirect harus diikuti untuk mendapat respons yang sebenarnya.
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "network error";
    return { ok: false, reason: `request gagal setelah ${Date.now() - started} ms: ${reason}` };
  }

  const elapsed = Date.now() - started;
  if (elapsed > SLOW_MS) {
    console.warn(`[apps-script] jawaban lambat: ${elapsed} ms (batas ${TIMEOUT_MS} ms)`);
  }

  if (!response.ok) {
    return { ok: false, reason: `HTTP ${response.status}` };
  }

  // Script yang error mengembalikan halaman HTML, bukan JSON — jadi respons
  // yang tidak bisa di-parse diperlakukan sebagai gagal, bukan sukses.
  const text = await response.text();
  try {
    const payload = JSON.parse(text) as {
      status?: string;
      error?: string;
      mail?: string;
      duplicate?: boolean;
    };
    if (payload.status === "ok") {
      return {
        ok: true,
        ...(payload.mail === "failed" && { mailFailed: true }),
        ...(payload.duplicate === true && { duplicate: true }),
      };
    }
    return { ok: false, reason: payload.error ?? `respons tidak terduga: ${text.slice(0, 200)}` };
  } catch {
    return { ok: false, reason: `respons bukan JSON: ${text.slice(0, 200)}` };
  }
}
