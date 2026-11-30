import { withBodyLimit } from "@/lib/forms/handler";
import {
  PER_CSP_GLOBAL,
  PER_CSP_REPORT,
  getClientIp,
  isRateLimited,
} from "@/lib/forms/rate-limit";

/**
 * Penampung laporan pelanggaran CSP dari kebijakan Report-Only di next.config.ts, ditulis ke
 * log aplikasi Passenger. Dari log inilah diputuskan kapan CSP aman ditegakkan.
 */

/** Laporan terbesar pun cuma beberapa URL dan sepotong sampel skrip. */
const MAX_BODY_BYTES = 16 * 1024;

/**
 * Bagian laporan yang dibaca. Dua format beredar: `report-uri` mengirim satu objek
 * "csp-report", `report-to` mengirim larik dengan isi di "body". next.config.ts memasang
 * keduanya karena dukungan browsernya masih terbelah.
 */
type Violation = {
  "document-uri"?: string;
  "blocked-uri"?: string;
  "violated-directive"?: string;
  "effective-directive"?: string;
};

type LegacyPayload = { "csp-report"?: Violation };
type ReportToPayload = { type?: string; body?: Violation }[];

/** Potongan laporan di log dibatasi, supaya kiriman panjang tidak mendorong catatan lain keluar layar. */
const MAX_FIELD_CHARS = 200;

/**
 * Membersihkan satu nilai laporan sebelum ikut ke log. Isinya sepenuhnya ditentukan
 * pengirim, dan "\r"/"\n" di dalamnya bisa menyisipkan baris log palsu yang terbaca seperti
 * catatan aplikasi sendiri. Karakter kendali dan format (termasuk penanda arah teks) diganti,
 * bukan dibuang, supaya kehadirannya tetap terlihat.
 */
function forLog(value: unknown): string {
  // unknown, bukan string: yang sampai ke sini hasil JSON.parse kiriman siapa pun, dan
  // .replace pada angka atau objek akan melempar jadi 500, padahal endpoint ini selalu 204.
  if (typeof value !== "string" || !value) return "?";
  return value.replace(/[\p{Cc}\p{Cf}]/gu, "�").slice(0, MAX_FIELD_CHARS);
}

function violationsFrom(payload: unknown): Violation[] {
  if (Array.isArray(payload)) {
    return (payload as ReportToPayload)
      .filter((report) => report?.type === "csp-violation" && report.body)
      .map((report) => report.body as Violation);
  }

  const legacy = (payload as LegacyPayload)?.["csp-report"];
  return legacy ? [legacy] : [];
}

export async function POST(request: Request) {
  // Selalu 204: tidak ada yang membaca jawabannya, dan galat cuma memberi tahu pengirim
  // iseng bahwa kirimannya berhasil membuat sesuatu meleset.
  const drop = () => new Response(null, { status: 204 });

  // Pagu per IP menahan banjir laporan berulang; yang terbuang cuma salinan yang sudah tercatat.
  const ip = getClientIp(request);
  if (ip !== null && isRateLimited(`csp:${ip}`, PER_CSP_REPORT)) return drop();

  // Langit-langit tanpa kunci IP, karena pagu di atas dilewati saat IP tidak diketahui.
  if (isRateLimited("csp:global", PER_CSP_GLOBAL)) return drop();

  const declaredBytes = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) return drop();

  const { capped } = withBodyLimit(request, MAX_BODY_BYTES);

  let payload: unknown;
  try {
    payload = JSON.parse(await capped.text());
  } catch {
    return drop();
  }

  for (const violation of violationsFrom(payload)) {
    const directive = violation["effective-directive"] ?? violation["violated-directive"];
    console.warn(
      `[csp] ${forLog(directive)} menahan ${forLog(violation["blocked-uri"])} ` +
        `di ${forLog(violation["document-uri"])}`
    );
  }

  return drop();
}
