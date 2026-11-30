import type { LeadForm } from "../analytics";
import { WHATSAPP_RESERVATION_URL } from "../constants";

/**
 * Legal Clinic dikecualikan karena sudah punya halaman terima kasih sendiri di
 * /hubungi/legal-clinic/terima-kasih, lengkap dengan cookie yang menolak
 * kunjungan langsung dan teks langkah berikutnya yang dirujuk
 * LegalClinicSteps. Memindahkannya ke sini berarti mengganti URL yang mungkin
 * sudah dipasang sebagai tujuan di iklan.
 */
export type ThankYouForm = Exclude<LeadForm, "legal-clinic">;

type ThankYouContent = {
  /**
   * Halaman tempat form-nya berada. Kunjungan tanpa cookie penanda dilempar
   * balik ke sini, jadi yang membuka URL terima kasih tanpa mengirim apa pun
   * langsung berhadapan dengan form yang harus diisi.
   */
  formHref: string;
  /** Kalimat utama di bawah judul "Terima Kasih". */
  message: string;
  /** Tautan lanjutan opsional di samping tombol kembali ke beranda. */
  action?: { href: string; label: string };
};

/**
 * Kuncinya sengaja sama dengan nilai `form_type` di lib/analytics.ts, bukan
 * dengan `formType` untuk pesan-form.gs: di sana form KOL dan kolaborasi
 * homepage sama-sama bernama "kolaborasi", dan URL keduanya harus berbeda
 * supaya laporan halaman di GA4 bisa memisahkannya.
 *
 * Kalimatnya diambil dari layar berhasil yang dulu tampil di dalam form
 * masing-masing, supaya pindah ke halaman sendiri tidak ikut mengubah janji
 * yang sudah dibaca pengunjung sebelumnya.
 */
export const THANK_YOU_CONTENT: Record<ThankYouForm, ThankYouContent> = {
  kontak: {
    formHref: "/contact-us",
    message: "Pesan Anda sudah kami terima. Tim Kalih Signature akan segera menghubungi Anda.",
  },
  event: {
    formHref: "/event",
    message:
      "Permintaan event Anda sudah kami terima. Tim Kalih Signature akan segera menghubungi Anda.",
  },
  "kolaborasi-homepage": {
    formHref: "/#collaboration",
    message:
      "Pengajuan kolaborasi Anda sudah kami terima. Tim Kalih Signature akan segera menghubungi Anda.",
  },
  newsletter: {
    formHref: "/artikel",
    message:
      "Email Anda sudah terdaftar. Update event eksklusif dan menu spesial akan kami kirim langsung ke inbox Anda.",
  },
  "kolaborasi-kol": {
    formHref: "/hubungi/kolaborasi",
    message: "Pesan Anda sudah kami catat. Tim Kalih Signature akan segera menghubungi Anda.",
  },
  komunitas: {
    formHref: "/hubungi/komunitas",
    message:
      "Pengajuan Anda sudah kami catat. Tim Kalih Signature akan meninjaunya dan menghubungi Anda lewat WhatsApp.",
  },
  vendor: {
    formHref: "/vendor",
    message:
      "Terima kasih sudah tertarik menjadi partner Kalih Signature. Tim kami akan mempelajari profil dan layanan yang dikirimkan. Jika terdapat peluang kolaborasi yang sesuai, tim Kalih Signature akan menghubungi melalui WhatsApp.",
    action: { href: WHATSAPP_RESERVATION_URL, label: "Hubungi Kalih Signature" },
  },
};

export function thankYouPath(form: ThankYouForm): string {
  return `/terima-kasih/${form}`;
}

export function isThankYouForm(value: string): value is ThankYouForm {
  return Object.hasOwn(THANK_YOU_CONTENT, value);
}

/**
 * Penanda bahwa kiriman sebuah form benar-benar tersimpan, dipasang route
 * handler-nya dan dibaca app/(site)/terima-kasih/[form]/page.tsx.
 *
 * Satu nama untuk semua form, dibedakan lewat Path: browser hanya mengirim
 * cookie ke halaman terima kasih form yang sama, jadi mengisi newsletter tidak
 * membuka halaman terima kasih vendor. Nama yang sama juga berarti kiriman
 * kedua dari form yang sama cuma memperpanjang cookie yang sudah ada.
 */
export const THANK_YOU_COOKIE = "form-submitted";

/**
 * Sepuluh menit, sama dengan Legal Clinic: cukup untuk navigasi yang lambat
 * di sinyal jelek, tapi tidak membuat halaman terima kasih bisa dibuka ulang
 * keesokan harinya seolah baru saja mengirim.
 */
const THANK_YOU_COOKIE_MAX_AGE_SECONDS = 600;

export function thankYouCookie(form: ThankYouForm): string {
  return `${THANK_YOU_COOKIE}=1; Path=${thankYouPath(form)}; Max-Age=${THANK_YOU_COOKIE_MAX_AGE_SECONDS}; HttpOnly; SameSite=Lax${
    process.env.NODE_ENV === "production" ? "; Secure" : ""
  }`;
}
