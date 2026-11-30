/**
 * URL Apps Script dibaca sebagai env server-only (tanpa NEXT_PUBLIC_), supaya endpoint-nya
 * tidak ikut ter-inline ke bundle browser dan cuma bisa dipanggil lewat route handler.
 * Jangan tambahkan fallback ke nama NEXT_PUBLIC_: satu salah ketik di env cPanel akan
 * menghidupkan lagi jalur yang membocorkan URL /exec ke browser.
 */

export const COLLAB_SCRIPT_URL = process.env.COLLAB_SCRIPT_URL ?? "";

export const LEGAL_CLINIC_SCRIPT_URL = process.env.LEGAL_CLINIC_SCRIPT_URL ?? "";

/** Form kolaborasi komunitas — Sheet dan Apps Script-nya terpisah dari KOL. */
export const COMMUNITY_SCRIPT_URL = process.env.COMMUNITY_SCRIPT_URL ?? "";

/**
 * Form pendaftaran vendor partner di /vendor. Sheet-nya terpisah karena dipakai tim sebagai
 * daftar vendor (catering, wedding planner, dan sejenisnya), bukan pengajuan sekali jalan.
 */
export const VENDOR_SCRIPT_URL = process.env.VENDOR_SCRIPT_URL ?? "";

/**
 * Satu Apps Script untuk form kontak, inquiry event, kolaborasi di homepage, dan newsletter,
 * masing-masing ke tab berbeda (app/api/pesan/route.ts, scripts/apps-script/pesan-form.gs).
 * Selama kosong keempatnya tetap bisa lanjut ke WhatsApp; yang hilang salinan datanya di Sheet.
 */
export const PESAN_SCRIPT_URL = process.env.PESAN_SCRIPT_URL ?? "";

/**
 * Kata sandi bersama antara route handler dan Apps Script. Apps Script gagal-tertutup:
 * nilai kosong di sini berarti tidak ada token yang dikirim, jadi semua form berhenti
 * menyimpan.
 */
export const FORMS_SHARED_SECRET = process.env.FORMS_SHARED_SECRET ?? "";

// Sengaja berisik: tanpa ini kegagalannya muncul sebagai delapan form yang sama-sama
// membalas "gagal diproses" dengan sebab yang harus ditebak. Dicatat sekali saat modul
// dimuat, karena yang dilaporkan konfigurasi, bukan kejadian.
if (!FORMS_SHARED_SECRET && process.env.NODE_ENV === "production") {
  console.error(
    "[forms] FORMS_SHARED_SECRET kosong, jadi tidak ada token yang dikirim ke Apps Script " +
      "dan semua submit akan ditolak dengan \"unauthorized\". Isi nilainya di env " +
      "Setup Node.js App cPanel (lalu Restart), sama persis dengan Script Property " +
      "SHARED_SECRET di kelima project Apps Script."
  );
}

/**
 * Cookie penanda submit Legal Clinic berhasil, dipasang app/api/legal-clinic/route.ts dan
 * dibaca halaman terima kasihnya. Di sini karena route handler cuma boleh mengekspor
 * handler HTTP dan route segment config.
 */
export const LEGAL_CLINIC_SUBMITTED_COOKIE = "legal-clinic-submitted";
