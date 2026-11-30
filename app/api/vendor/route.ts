import { VENDOR_SCRIPT_URL } from "@/lib/forms/env";
import { handleFormSubmission } from "@/lib/forms/handler";
import { NAME_PATTERN, PHONE_ID_PATTERN, type FieldRules } from "@/lib/forms/validate";
import { EVENT_TYPE_MAX, VENDOR_TYPE_MAX } from "@/lib/forms/vendor-options";

/**
 * Pendaftaran vendor partner (/vendor): catering, wedding dan lamaran planner,
 * dekorasi, dan penyedia layanan acara lain yang ingin menggarap acara di Kalih
 * Signature.
 *
 * Terpisah dari /api/komunitas walaupun bentuk formnya mirip: isinya dibaca
 * sebagai daftar rekanan yang dipakai berulang, bukan sebagai pengajuan satu
 * acara.
 */

/**
 * Dua isian ini datang dari sekumpulan checkbox, bukan satu pilihan: client
 * menggabungkannya jadi satu teks berpemisah koma sebelum submit (lihat
 * joinSelection di components/VendorForm.tsx), karena FormData membawa satu
 * entri per checkbox sementara validateFields hanya membaca entri pertama.
 *
 * VENDOR_TYPE_MAX dan EVENT_TYPE_MAX dihitung di lib/forms/vendor-options.ts
 * dari daftar opsi yang benar-benar dirender. Sebelumnya keduanya angka bulat
 * berkelonggaran yang ditulis di sini, dan angka seperti itu harus dinaikkan
 * sendiri tiap kali ada opsi baru: yang memberi tahu kalau lupa cuma pendaftar
 * yang mencentang semuanya lalu ditolak tanpa tahu isian mana yang salah.
 */
const RULES: FieldRules = {
  picName: { required: true, minLength: 3, maxLength: 60, pattern: NAME_PATTERN },
  businessName: { required: true, minLength: 3, maxLength: 80 },
  phone: { required: true, pattern: PHONE_ID_PATTERN },
  social: { required: true, minLength: 3, maxLength: 100 },
  // Domisili, jenis vendor, dan jenis event bisa berisi teks bebas ketika
  // pendaftar memilih "Lainnya" (client menukarnya sebelum submit), jadi yang
  // dibatasi hanya panjangnya.
  domicile: { required: true, minLength: 3, maxLength: 60 },
  vendorType: { required: true, minLength: 3, maxLength: VENDOR_TYPE_MAX },
  eventTypes: { required: true, minLength: 3, maxLength: EVENT_TYPE_MAX },
  // Wajib, tapi tanpa pola URL: yang ditempel bisa berupa nama akun Instagram,
  // tautan Google Drive, katalog WhatsApp, atau alamat website.
  portfolio: { required: true, minLength: 3, maxLength: 200 },
  // Tiga isian terakhir opsional, sesuai formnya. Keduanya yang berupa pilihan
  // cukup dibatasi panjangnya karena nilainya selalu salah satu opsi tetap.
  experience: { maxLength: 20 },
  collabType: { maxLength: 60 },
  // Tanpa minLength walau isian panjang: pendaftar yang menulis sepatah dua
  // kata di kolom opsional tidak pantas ditolak seluruh formulirnya.
  offer: { maxLength: 1000 },
};

export async function POST(request: Request) {
  return handleFormSubmission(request, {
    label: "vendor",
    scriptUrl: VENDOR_SCRIPT_URL,
    thankYou: "vendor",
    rules: RULES,
  });
}
