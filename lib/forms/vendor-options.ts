import { OTHER_OPTION } from "./options";

/**
 * Daftar pilihan kedua kelompok checkbox di /vendor, beserta batas panjang yang
 * diturunkan darinya.
 *
 * Tinggal di sini, bukan di components/VendorForm.tsx tempatnya semula, karena
 * tiga tempat harus cocok dan tidak ada satu pun yang menjaganya: daftar yang
 * benar-benar dirender, batas panjang di app/api/vendor/route.ts, dan salinan
 * daftar yang ditulis ulang di app/api/vendor/route.test.ts. Tes itu
 * membandingkan batas di route dengan salinannya sendiri, jadi menambah satu
 * opsi panjang di komponen membuat pendaftar yang mencentang semuanya ditolak
 * 400 "Ada isian yang belum benar" tanpa tahu isian mana, sementara tesnya tetap
 * hijau. Sekarang ketiganya membaca berkas ini.
 */
export const VENDOR_TYPES = [
  "Catering",
  "Wedding Planner / Wedding Organizer",
  "Engagement / Lamaran Planner",
  "Event Organizer",
  "Decoration",
  "Dokumentasi Foto & Video",
  "Entertainment",
  "MC",
  "Sound System / Multimedia",
  "Event Equipment / Rental",
  OTHER_OPTION,
];

export const EVENT_TYPES = [
  "Wedding",
  "Engagement / Lamaran",
  "Family Gathering",
  "Corporate Meeting / Gathering",
  "Community Event",
  "Workshop / Seminar",
  "Private Event",
  OTHER_OPTION,
];

/** Batas isian bebas yang muncul saat "Lainnya" dicentang. */
export const OTHER_MIN_LENGTH = 3;
export const OTHER_MAX_LENGTH = 60;

/** Pemisah yang dipakai joinSelection di components/VendorForm.tsx. */
const SEPARATOR = ", ";

/**
 * Panjang terpanjang yang mungkin dari nilai gabungan satu kelompok: seluruh
 * opsi dicentang, dengan "Lainnya" sudah ditukar isian bebasnya yang terisi
 * penuh.
 *
 * Dihitung, bukan ditulis sebagai angka bulat berkelonggaran seperti
 * sebelumnya. Angka yang dikira-kira harus dinaikkan sendiri tiap kali ada opsi
 * baru, dan yang memberi tahu kalau lupa cuma pendaftar yang formulirnya
 * ditolak dengan pesan yang tidak menyebut isian mana.
 */
function joinedMaxLength(options: readonly string[]): number {
  const characters = options.reduce(
    (total, option) => total + (option === OTHER_OPTION ? OTHER_MAX_LENGTH : option.length),
    0
  );
  return characters + SEPARATOR.length * Math.max(0, options.length - 1);
}

export const VENDOR_TYPE_MAX = joinedMaxLength(VENDOR_TYPES);
export const EVENT_TYPE_MAX = joinedMaxLength(EVENT_TYPES);
