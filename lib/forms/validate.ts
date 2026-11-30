/**
 * Validasi field form di sisi server. Atribut `pattern`/`required` di HTML
 * hanya menahan pengunjung biasa — siapa pun bisa POST langsung ke endpoint
 * dengan curl, jadi aturan yang sama harus ditegakkan ulang di sini.
 */

export type Rule = {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  /** Pemeriksaan di luar pola (mis. tanggal belum lewat), dijalankan setelah pola lolos. */
  check?: (value: string) => boolean;
  /**
   * Merapikan nilai sebelum diteruskan ke Apps Script. Paling akhir, supaya batas panjang dan
   * pola berlaku untuk yang diketik pengunjung, sama seperti atribut di formnya.
   */
  normalize?: (value: string) => string;
};

export type FieldRules = Record<string, Rule>;

export type ValidationResult =
  | { ok: true; values: Record<string, string> }
  | { ok: false; field: string };

export function validateFields(form: FormData, rules: FieldRules): ValidationResult {
  const values: Record<string, string> = {};

  for (const [field, rule] of Object.entries(rules)) {
    const raw = form.get(field);
    // Entry non-string berarti file upload — form ini tidak pernah mengirim file.
    const value = typeof raw === "string" ? raw.trim() : "";

    if (!value) {
      if (rule.required) return { ok: false, field };
      values[field] = "";
      continue;
    }

    if (rule.minLength !== undefined && value.length < rule.minLength) {
      return { ok: false, field };
    }
    if (rule.maxLength !== undefined && value.length > rule.maxLength) {
      return { ok: false, field };
    }
    if (rule.pattern && !rule.pattern.test(value)) {
      return { ok: false, field };
    }
    if (rule.check && !rule.check(value)) {
      return { ok: false, field };
    }

    values[field] = rule.normalize ? rule.normalize(value) : value;
  }

  return { ok: true, values };
}

/** Nomor WhatsApp Indonesia setelah client menempelkan prefix "+62". */
export const PHONE_ID_PATTERN = /^\+628\d{7,12}$/;

/**
 * Nomor telepon yang diketik bebas ("0812...", "+62812...", bespasi), untuk form tanpa
 * prefix "+62" terpisah. Lebih longgar dari PHONE_ID_PATTERN karena form-form itu cuma
 * pengantar ke WhatsApp.
 */
export const PHONE_FREE_PATTERN = /^[0-9+][0-9+\-\s]{7,19}$/;

/**
 * Menyeragamkan nomor Indonesia ke "+62...", supaya nol di depan tidak hilang: appendRow di
 * Google Sheets mengubah "0812..." jadi angka, sedangkan awalan "+" membuat safeCell di .gs
 * menyimpannya sebagai teks. Dikerjakan di sini karena route ikut ter-deploy sendiri,
 * sedangkan .gs harus ditempel ulang ke lima project.
 *
 * Berlaku juga untuk telepon rumah ("0283..."). Bentuk yang tidak dikenali diteruskan apa
 * adanya: menebak maksudnya lebih berbahaya daripada menyimpan sesuai yang diketik.
 */
export function normalizeIdPhone(raw: string): string {
  const compact = raw.replace(/[\s-]/g, "");
  if (/^0\d{6,}$/.test(compact)) return `+62${compact.slice(1)}`;
  if (/^62\d{6,}$/.test(compact)) return `+${compact}`;
  // Seluler yang diketik tanpa nol, seperti isian PhoneField di form lain.
  if (/^8\d{7,12}$/.test(compact)) return `+62${compact}`;
  if (/^\+\d+$/.test(compact)) return compact;
  return raw;
}

/**
 * Email: cukup bentuknya, kebenarannya terbukti saat dihubungi. Domain ditulis sebagai
 * potongan tanpa titik yang dirangkai supaya regex-nya tidak bisa backtracking mahal pada
 * alamat panjang tanpa titik, dan "budi@kalih..com" ikut tertolak.
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

/**
 * Nama orang/instansi: huruf (termasuk beraksen), spasi, titik, koma, apostrof, dan tanda
 * hubung. Apostrof lengkung wajib diterima karena keyboard iPhone mengganti ' jadi ’
 * ("Ma’ruf"), dan koma untuk nama bergelar ("Budi Santoso, S.H."). \p{M} untuk diakritik
 * yang diketik terpisah.
 *
 * Juga dipakai sebagai atribut `pattern` di components/ui/NameField.tsx, yang dikompilasi
 * dengan flag `v` dan memahami \p{...} sama seperti flag `u` di sini.
 */
export const NAME_PATTERN = /^\p{L}[\p{L}\p{M}.,'’‘\-\s]{2,59}$/u;

/**
 * Field jebakan (honeypot): tersembunyi dari pengunjung, tapi terlihat oleh bot
 * yang mengisi semua input begitu saja. Kalau terisi, submit-nya bot.
 */
export const HONEYPOT_FIELD = "website";

export function isBotSubmission(form: FormData): boolean {
  const value = form.get(HONEYPOT_FIELD);
  return typeof value === "string" && value.trim() !== "";
}
