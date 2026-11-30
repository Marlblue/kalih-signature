import { alertOps, notifyLead, type LeadSource } from "../ops-alert";
import { postToAppsScript } from "./apps-script";
import { ATTRIBUTION_FIELDS, ATTRIBUTION_VALUE_PATTERN } from "./attribution";
import {
  PER_FORM,
  PER_IP_BURST,
  PER_IP_DAILY,
  getClientIp,
  isRateLimited,
  warnOnGlobalFormSurge,
  warnPeriodically,
} from "./rate-limit";
import { SUBMISSION_ID_FIELD, SUBMISSION_ID_PATTERN } from "./submission-id";
import { thankYouCookie, type ThankYouForm } from "./thank-you";
import { isBotSubmission, validateFields, type FieldRules } from "./validate";

type HandlerOptions = {
  /** Dipakai sebagai prefix log server dan kunci rate limit per form. */
  label: string;
  scriptUrl: string;
  rules: FieldRules;
  /**
   * Halaman terima kasih yang boleh dibuka setelah kiriman ini tersimpan (lihat
   * lib/forms/thank-you.ts). Cookie-nya dipasang di sini karena jalur honeypot juga
   * membalas ok:true, dan dari luar keduanya tidak bisa dibedakan.
   */
  thankYou?: ThankYouForm;
};

/**
 * Batas ukuran body route form. Route Handler App Router tidak punya batas bawaan, dan
 * beberapa POST besar berbarengan cukup untuk membuat satu-satunya proses Node situs ini
 * kehabisan memori. 64 KB jauh di atas form terpanjang (di bawah 8 KB).
 */
const MAX_BODY_BYTES = 64 * 1024;

export type FormSubmission =
  | { ok: true; form: FormData }
  | { ok: false; response: Response };

/**
 * Menghitung byte body sambil mengalir dan membatalkannya begitu batasnya lewat.
 * Content-Length bisa dikarang dan tidak ada pada chunked, sedangkan rate limit baru jalan
 * setelah body dibaca; yang benar-benar menahan cuma penghitung di stream ini. Stream yang
 * di-error membuat formData() melempar, dan itu jadi 400/413 di readFormSubmission.
 */
export function withBodyLimit(
  request: Request,
  maxBytes: number
): { capped: Request; exceededLimit: () => boolean } {
  let seen = 0;
  let exceeded = false;

  const body = request.body?.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        seen += chunk.byteLength;
        if (seen > maxBytes) {
          // Penanda ini satu-satunya cara membedakan body kebesaran dari body rusak:
          // lemparan dari formData() bentuknya sama untuk semua sebab.
          exceeded = true;
          controller.error(new Error(`body melewati ${maxBytes} byte`));
          return;
        }
        controller.enqueue(chunk);
      },
    })
  );

  return {
    // `duplex` wajib untuk body stream tapi belum ada di tipe RequestInit bawaan.
    capped: new Request(request.url, {
      method: request.method,
      headers: request.headers,
      body,
      // Pengunjung yang menutup tab ikut menghentikan pembacaan body.
      signal: request.signal,
      duplex: "half",
    } as RequestInit & { duplex: "half" }),
    exceededLimit: () => exceeded,
  };
}

/**
 * IP pengirim, atau null (rate limit per IP dilewati, dengan peringatan berkala). Lebih
 * ringan daripada menjatuhkan semua yang tak dikenal ke satu kunci bersama, yang mematikan
 * form untuk semua orang. Kuncinya tanpa `label` karena penyebabnya ada di web server,
 * bukan di satu form.
 */
function clientIpOrWarn(request: Request, label: string): string | null {
  const ip = getClientIp(request);
  if (ip !== null) return ip;

  warnPeriodically(
    "ip-header-hilang",
    `[rate-limit] tidak ada X-Forwarded-For maupun X-Real-IP (terakhir terlihat di "${label}"), ` +
      `rate limit per-IP tidak aktif. Periksa header yang diteruskan web server di depan Passenger.`
  );
  return null;
}

/**
 * Gerbang pra-parse sekaligus pembacaan body. Pemeriksaan yang cuma membaca header jalan
 * sebelum satu byte body pun ditampung. Disatukan dengan pembacaan body supaya route baru
 * tidak bisa lupa memanggil gerbangnya: satu-satunya cara mendapat FormData lewat lib ini.
 */
export async function readFormSubmission(
  request: Request,
  label: string
): Promise<FormSubmission> {
  // Menahan pengirim jujur yang kebesaran; yang berbohong ditahan withBodyLimit.
  const declaredBytes = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) {
    console.warn(`[${label}] body ${declaredBytes} byte melewati batas, ditolak`);
    return rejectWith("Data yang dikirim terlalu besar.", 413);
  }

  // Sebelum cek konfigurasi, supaya situs asing tidak bisa memakai jawaban 500 "belum siap"
  // untuk mengintip apakah endpoint-nya sudah tersambung.
  if (isCrossSiteRequest(request)) {
    console.warn(`[${label}] submit dari origin lain, ditolak`);
    return rejectWith("Pengiriman ditolak.", 403);
  }

  // Pagu gabungan per IP dicek di sini karena ini titik terakhir sebelum body dibaca;
  // jatah per form baru bisa dihitung setelah jenis formnya diketahui dari isi body.
  const clientIp = clientIpOrWarn(request, label);
  if (clientIp !== null) {
    // Dipanggil terpisah, bukan lewat ||, supaya percobaan ini tetap tercatat di hitungan
    // harian walau jatah 10 menitnya penuh.
    const burst = isRateLimited(`ip:${clientIp}`, PER_IP_BURST);
    const daily = isRateLimited(`ip-harian:${clientIp}`, PER_IP_DAILY);
    if (burst || daily) {
      return rejectWith("Terlalu banyak pengiriman. Coba lagi beberapa saat lagi.", 429);
    }
  }

  // Penanda, bukan gerbang: memperingatkan kalau pagu per IP berhenti menahan sesuatu.
  warnOnGlobalFormSurge();

  const { capped, exceededLimit } = withBodyLimit(request, MAX_BODY_BYTES);
  try {
    return { ok: true, form: await capped.formData() };
  } catch {
    // Body chunked yang kebesaran sampai ke sini; jangan dijawab "tidak valid".
    if (exceededLimit()) {
      console.warn(`[${label}] body melewati ${MAX_BODY_BYTES} byte saat mengalir, ditolak`);
      return rejectWith("Data yang dikirim terlalu besar.", 413);
    }
    return rejectWith("Data yang dikirim tidak valid.", 400);
  }
}

/**
 * Alur yang sama untuk semua form: tolak bot dan pengirim yang terlalu sering,
 * validasi ulang di server, lalu teruskan hanya field yang dikenali ke Apps
 * Script dan laporkan hasil sebenarnya ke client.
 */
export async function handleFormSubmission(
  request: Request,
  options: HandlerOptions
): Promise<Response> {
  const submission = await readFormSubmission(request, options.label);
  if (!submission.ok) return submission.response;

  return handleParsedForm(request, submission.form, options);
}

/**
 * Untuk route yang perlu melihat isi form dulu sebelum tahu aturan mana yang berlaku
 * (app/api/pesan/route.ts): body cuma bisa dibaca sekali, jadi route itu memanggil
 * readFormSubmission sendiri lalu menyerahkan hasilnya ke sini.
 */
export async function handleParsedForm(
  request: Request,
  form: FormData,
  { label, scriptUrl, rules, thankYou }: HandlerOptions
): Promise<Response> {
  // Diulang di sini supaya route yang membaca body dengan caranya sendiri tetap tertutup
  // untuk situs lain. Rate limit tidak diulang: menghitung dua kali menghabiskan jatahnya
  // dua kali lebih cepat.
  if (isCrossSiteRequest(request)) {
    console.warn(`[${label}] submit dari origin lain, ditolak`);
    return jsonError("Pengiriman ditolak.", 403);
  }

  if (!scriptUrl) {
    console.error(`[${label}] URL Apps Script belum diset di environment`);
    return jsonError("Form belum siap menerima pengiriman.", 500);
  }

  // Sebelum honeypot, supaya bot yang terjaring jebakan tetap ikut dihitung. 429 tidak
  // membocorkan jebakannya: itu jawaban yang sama untuk siapa pun yang terlalu sering.
  const clientIp = clientIpOrWarn(request, label);
  if (clientIp !== null && isRateLimited(`${label}:${clientIp}`, PER_FORM)) {
    return jsonError("Terlalu banyak pengiriman. Coba lagi beberapa saat lagi.", 429);
  }

  // Balas seolah berhasil supaya bot tidak belajar bahwa jebakannya ketahuan,
  // tanpa meneruskan apa pun ke Sheet.
  if (isBotSubmission(form)) {
    console.warn(`[${label}] submit terjaring honeypot, diabaikan`);
    return Response.json({ ok: true });
  }

  const validation = validateFields(form, rules);
  if (!validation.ok) {
    // Nama field internal cuma ke log. Form sudah menegakkan aturan yang sama, jadi
    // penolakan di sini berarti submit tanpa form (bot, curl) atau aturan client dan
    // server yang melenceng, dan itu bug.
    console.warn(`[${label}] isian "${validation.field}" tidak lolos aturan server`);
    return jsonError("Ada isian yang belum benar. Periksa kembali formulir Anda.", 400);
  }

  // Di luar aturan validasi; yang bentuknya tidak cocok dibuang, bukan ditolak, supaya tab
  // yang dimuat sebelum deploy tetap bisa mengirim.
  const fields = { ...validation.values };
  const submissionId = form.get(SUBMISSION_ID_FIELD);
  if (typeof submissionId === "string" && SUBMISSION_ID_PATTERN.test(submissionId)) {
    fields[SUBMISSION_ID_FIELD] = submissionId;
  }

  // Atribusi diperlakukan sama: cuma nama di ATTRIBUTION_FIELDS yang diteruskan, yang tidak
  // sah dibuang. `source` disalin terpisah untuk notifikasi lead, sengaja bukan `fields`
  // yang memuat nama dan nomor WhatsApp pengunjung.
  const source: LeadSource = {};
  for (const field of ATTRIBUTION_FIELDS) {
    const value = form.get(field);
    const trimmed = typeof value === "string" ? value.trim() : "";
    if (ATTRIBUTION_VALUE_PATTERN.test(trimmed)) {
      fields[field] = trimmed;
      if (field === "utm_content" || field === "utm_term") continue;
      source[field] = trimmed;
    }
  }

  const result = await postToAppsScript(scriptUrl, fields);
  if (!result.ok) {
    // Detailnya ke log dan grup tim, bukan ke pengunjung; pengunjung cukup tahu gagal dan
    // bisa lanjut lewat WhatsApp. Gagal di sini berarti lead hilang kalau dia tidak beralih.
    console.error(`[${label}] gagal meneruskan ke Apps Script — ${result.reason}`);
    alertOps(
      `simpan-gagal:${label}`,
      `Form "${label}" GAGAL menyimpan ke Sheet: ${result.reason}. Pengunjung melihat pesan gagal. ` +
        `Kalau alasannya "unauthorized", FORMS_SHARED_SECRET dan Script Property SHARED_SECRET tidak sama.`
    );
    return jsonError("Pengiriman gagal diproses. Silakan coba lagi.", 502);
  }

  // Data aman di Sheet, jadi pengunjung tetap dijawab berhasil; yang gagal cuma email
  // notifikasinya, biasanya karena kuota MailApp habis.
  if (result.mailFailed) {
    console.error(
      `[${label}] tersimpan di Sheet, tapi email notifikasinya GAGAL terkirim ` +
        `(kuota MailApp habis?). Lead ini hanya bisa dilihat di Sheet.`
    );
    alertOps(
      `email-gagal:${label}`,
      `Form "${label}": lead tersimpan di Sheet, tapi email notifikasinya gagal (kuota MailApp habis?). ` +
        `Periksa Sheet-nya langsung sampai kuota pulih.`
    );
  }
  if (result.duplicate) {
    console.warn(`[${label}] kiriman ulang dengan submissionId yang sama, tidak ditulis dua kali`);
  } else {
    // Kiriman ulang tidak dikabarkan lagi, supaya jumlah pesan di grup sama dengan baris Sheet.
    notifyLead(label, source);
  }

  const response = Response.json({ ok: true });
  if (thankYou) response.headers.append("Set-Cookie", thankYouCookie(thankYou));
  return response;
}

/**
 * Menolak submit yang dipicu dari situs lain. POST FormData adalah "simple request", jadi
 * halaman mana pun bisa memasang form tersembunyi yang mem-POST ke sini lewat browser
 * pengunjung.
 *
 * Origin dibandingkan dengan host situs ini sendiri (X-Forwarded-Host di belakang proxy),
 * bukan NEXT_PUBLIC_SITE_URL, supaya tetap benar di localhost dan domain pratinjau. Origin
 * yang tidak ada dibiarkan lewat: itu curl atau skrip, tanpa sesi pengunjung untuk
 * ditumpangi; jalur itu diurus shared secret dan rate limit.
 */
export function isCrossSiteRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;

  try {
    return new URL(origin).host !== host;
  } catch {
    // Origin yang tidak bisa diurai bukan kiriman browser yang wajar.
    return true;
  }
}

function rejectWith(error: string, status: number): FormSubmission {
  return { ok: false, response: jsonError(error, status) };
}

export function jsonError(error: string, status: number): Response {
  return Response.json({ ok: false, error }, { status });
}
