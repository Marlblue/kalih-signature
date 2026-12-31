import { isNotPastDate } from "@/lib/date";
import { PESAN_SCRIPT_URL } from "@/lib/forms/env";
import { handleParsedForm, jsonError, readFormSubmission } from "@/lib/forms/handler";
import type { ThankYouForm } from "@/lib/forms/thank-you";
import {
  EMAIL_PATTERN,
  NAME_PATTERN,
  PHONE_FREE_PATTERN,
  PHONE_ID_PATTERN,
  normalizeIdPhone,
  type FieldRules,
  type Rule,
} from "@/lib/forms/validate";

/**
 * Satu endpoint untuk form-form yang ujungnya tetap percakapan WhatsApp —
 * kontak (/contact-us), inquiry event (/event), reservasi buka bersama (/ramadhan, menumpang
 * "event"), pesan antar (/hubungi), kolaborasi di homepage — plus
 * pendaftaran newsletter di halaman artikel.
 *
 * Sebelumnya keempatnya tidak menyimpan apa pun: tiga yang pertama hanya
 * membuka WhatsApp lalu menampilkan "pesan terkirim", dan newsletter-nya cuma
 * mengganti tampilan. Pengunjung yang popup WhatsApp-nya diblokir browser (atau
 * yang tidak menekan kirim di sana) jadi hilang tanpa jejak. Sekarang isinya
 * masuk Sheet dulu, jadi timnya tetap bisa menghubungi balik.
 *
 * Semua form ini menumpang satu Apps Script (scripts/apps-script/pesan-form.gs)
 * yang memilih tab Sheet berdasarkan field formType.
 */

const NAME: Rule = { required: true, minLength: 3, maxLength: 60 };
// Dinormalkan ke "+62..." supaya nol di depannya tidak dibuang Google Sheets
// (lihat normalizeIdPhone).
const PHONE: Rule = { required: true, pattern: PHONE_FREE_PATTERN, normalize: normalizeIdPhone };
const MESSAGE: Rule = { required: true, minLength: 10, maxLength: 1000 };

const RULES_BY_FORM_TYPE: Record<string, FieldRules> = {
  kontak: {
    name: NAME,
    phone: PHONE,
    subject: { required: true, minLength: 3, maxLength: 100 },
    message: MESSAGE,
  },
  event: {
    name: NAME,
    phone: PHONE,
    eventType: { required: true, minLength: 3, maxLength: 60 },
    // Batas `min` di EventInquiryForm cuma kenyamanan, dan sempat membeku di
    // tanggal build karena halamannya di-prerender. Yang benar-benar menahan
    // tanggal yang sudah lewat adalah pemeriksaan ini.
    date: { required: true, maxLength: 10, pattern: /^\d{4}-\d{2}-\d{2}$/, check: isNotPastDate },
    details: MESSAGE,
  },
  // Form di /hubungi memakai NameField dan PhoneField, jadi aturannya ikut yang ketat.
  "pesan-antar": {
    name: { ...NAME, pattern: NAME_PATTERN },
    phone: { required: true, pattern: PHONE_ID_PATTERN },
    address: { required: true, minLength: 10, maxLength: 300 },
    order: { required: true, minLength: 5, maxLength: 1000 },
  },
  kolaborasi: {
    name: NAME,
    email: { required: true, maxLength: 120, pattern: EMAIL_PATTERN },
    interest: { required: true, minLength: 3, maxLength: 60 },
    message: MESSAGE,
  },
  newsletter: {
    email: { required: true, maxLength: 120, pattern: EMAIL_PATTERN },
  },
};

/**
 * Halaman terima kasih per formType. Ditulis sebagai daftar sendiri, bukan
 * diturunkan dari nama formType-nya: "kolaborasi" di sini adalah form homepage,
 * sementara slug "kolaborasi" untuk halaman terima kasih akan tertukar dengan
 * form KOL (lihat lib/forms/thank-you.ts).
 */
const THANK_YOU_BY_FORM_TYPE: Record<string, ThankYouForm> = {
  kontak: "kontak",
  event: "event",
  "pesan-antar": "pesan-antar",
  kolaborasi: "kolaborasi-homepage",
  newsletter: "newsletter",
};

/** formType ikut diteruskan supaya Apps Script tahu tab mana yang dipakai. */
const FORM_TYPE_RULE: Rule = { required: true, maxLength: 20 };

export async function POST(request: Request) {
  // Body-nya dibaca lewat readFormSubmission, bukan request.formData() langsung:
  // gerbang ukuran, asal permintaan, dan pagu per-IP ada di dalamnya dan harus
  // jalan sebelum satu byte body pun ditampung.
  const submission = await readFormSubmission(request, "pesan");
  if (!submission.ok) return submission.response;

  const form = submission.form;
  const formType = String(form.get("formType") ?? "");
  const rules = Object.hasOwn(RULES_BY_FORM_TYPE, formType)
    ? RULES_BY_FORM_TYPE[formType]
    : null;

  if (!rules) {
    return jsonError("Jenis form tidak dikenali.", 400);
  }

  return handleParsedForm(request, form, {
    // Jatah rate limit-nya per jenis form: satu pengunjung yang baru mengirim
    // inquiry event tidak ikut terkunci saat mau kirim pesan kontak. Pagu
    // gabungan lintas semua form ada di readFormSubmission, karena kalau cuma
    // ada yang per-jenis ini, tujuh kunci berbeda tinggal dijumlahkan.
    label: `pesan:${formType}`,
    scriptUrl: PESAN_SCRIPT_URL,
    rules: { formType: FORM_TYPE_RULE, ...rules },
    thankYou: THANK_YOU_BY_FORM_TYPE[formType],
  });
}
